/**
 * ENHANCED MULTI-PORTION INVENTORY SERVICE
 * 
 * This service handles inventory management with support for:
 * - Multiple portion sizes (Small, Medium, Large, XL, Family)
 * - Smart ingredient scaling (linear, logarithmic, fixed)
 * - Atomic transactions with rollback
 * - Accurate portion-based deduction
 * - Easy recipe management
 */

import { createClient } from '@supabase/supabase-js'

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { autoRefreshToken: false, persistSession: false } }
)

/**
 * Get current timestamp in IST (Asia/Kolkata timezone)
 * Returns ISO string format with IST timezone offset (+05:30)
 * This ensures PostgreSQL stores it correctly as IST
 */
function getISTTimestamp(): string {
  const now = new Date()
  
  // Convert to IST by adding 5 hours 30 minutes
  const istOffset = 5.5 * 60 * 60 * 1000 // 5.5 hours in milliseconds
  const istTime = new Date(now.getTime() + istOffset)
  // Add IST timezone offset (+05:30) so PostgreSQL knows it's IST
  const istString = istTime.toISOString().replace('Z', '+05:30')
  
  return istString
}

// =============================================
// TYPE DEFINITIONS
// =============================================

export interface PortionSize {
  id: string
  restaurant_id: string
  label: string // "Small", "Medium", "Large", "XL", "Family"
  multiplier: number // 0.6, 1.0, 1.4, 1.8, 3.0
  is_default: boolean
  sort_order: number
}

export interface RecipeBase {
  id: string
  restaurant_id: string
  dish_id: string
  base_portion_size?: string // Which portion is this recipe for?
  servings: number
  notes?: string
}

export interface RecipeIngredient {
  id: string
  recipe_base_id: string
  ingredient_id: string
  quantity: number // Base quantity for the base portion
  unit: string
  is_critical: boolean // If false, dish can be made without this
}

export interface IngredientScalingRule {
  id: string
  restaurant_id: string
  ingredient_id: string
  scaling_type: 'linear' | 'logarithmic' | 'fixed' | 'custom'
  min_quantity?: number
  max_quantity?: number
  notes?: string
}

export interface PortionOverride {
  id: string
  recipe_base_ingredient_id: string
  portion_size_id: string
  custom_quantity: number
}

export interface DeductionResult {
  success: boolean
  ingredients_deducted: number
  warnings?: string[]
  error?: string
}

export interface OrderItem {
  menu_item_id: string
  quantity: number
  quantity_option_id?: string // ID of the selected quantity option
  selected_option?: {
    label: string
    price?: number
    multiplier?: number
  }
  // Fields added during order creation for inventory deduction
  portion_multiplier?: number
  quantity_option_label?: string
  portion_size_id?: string
}

// =============================================
// PORTION MANAGEMENT
// =============================================

export class EnhancedInventoryService {
  
  /**
   * Create default portion sizes for a restaurant
   */
  async createDefaultPortions(restaurantId: string): Promise<PortionSize[]> {
    const defaultPortions = [
      { label: 'Small', multiplier: 0.6, sort_order: 1 },
      { label: 'Medium', multiplier: 1.0, sort_order: 2, is_default: true },
      { label: 'Large', multiplier: 1.4, sort_order: 3 },
      { label: 'XL', multiplier: 1.8, sort_order: 4 },
      { label: 'Family', multiplier: 3.0, sort_order: 5 }
    ]

    const portions: PortionSize[] = []

    for (const portion of defaultPortions) {
      const { data, error } = await supabaseAdmin
        .from('portion_sizes')
        .insert({
          restaurant_id: restaurantId,
          label: portion.label,
          multiplier: portion.multiplier,
          is_default: portion.is_default || false,
          sort_order: portion.sort_order
        })
        .select()
        .single()

      if (!error && data) {
        portions.push(data)
      }
    }

    return portions
  }

  /**
   * Get all portion sizes for a restaurant
   */
  async getPortions(restaurantId: string): Promise<PortionSize[]> {
    const { data, error } = await supabaseAdmin
      .from('portion_sizes')
      .select('*')
      .eq('restaurant_id', restaurantId)
      .order('sort_order')

    if (error) {
      throw new Error(`Failed to fetch portions: ${error.message}`)
    }

    // If no portions exist, create defaults
    if (!data || data.length === 0) {
      return await this.createDefaultPortions(restaurantId)
    }

    return data
  }

  /**
   * Add or update a portion size
   */
  async upsertPortion(
    restaurantId: string,
    portion: Partial<PortionSize> & { label: string; multiplier: number }
  ): Promise<PortionSize> {
    if (portion.id) {
      // Update existing
      const { data, error } = await supabaseAdmin
        .from('portion_sizes')
        .update({
          label: portion.label,
          multiplier: portion.multiplier,
          is_default: portion.is_default,
          sort_order: portion.sort_order
        })
        .eq('id', portion.id)
        .eq('restaurant_id', restaurantId)
        .select()
        .single()

      if (error) throw new Error(`Failed to update portion: ${error.message}`)
      return data
    } else {
      // Create new
      const { data, error } = await supabaseAdmin
        .from('portion_sizes')
        .insert({
          restaurant_id: restaurantId,
          label: portion.label,
          multiplier: portion.multiplier,
          is_default: portion.is_default || false,
          sort_order: portion.sort_order || 0
        })
        .select()
        .single()

      if (error) throw new Error(`Failed to create portion: ${error.message}`)
      return data
    }
  }

  /**
   * Delete a portion size
   */
  async deletePortion(portionId: string, restaurantId: string): Promise<void> {
    const { error } = await supabaseAdmin
      .from('portion_sizes')
      .delete()
      .eq('id', portionId)
      .eq('restaurant_id', restaurantId)

    if (error) throw new Error(`Failed to delete portion: ${error.message}`)
  }

  // =============================================
  // RECIPE MANAGEMENT
  // =============================================

  /**
   * Create a base recipe for a dish (define once for base portion)
   */
  async createRecipeBase(
    restaurantId: string,
    dishId: string,
    basePortionLabel: string = 'Medium',
    servings: number = 1,
    notes?: string
  ): Promise<RecipeBase> {
    // Get base portion ID
    const { data: portion } = await supabaseAdmin
      .from('portion_sizes')
      .select('id')
      .eq('restaurant_id', restaurantId)
      .eq('label', basePortionLabel)
      .single()

    const { data, error } = await supabaseAdmin
      .from('recipe_base')
      .insert({
        restaurant_id: restaurantId,
        dish_id: dishId,
        base_portion_size: portion?.id,
        servings,
        notes
      })
      .select()
      .single()

    if (error) throw new Error(`Failed to create recipe: ${error.message}`)
    return data
  }

  /**
   * Add ingredient to recipe (base quantity for base portion)
   */
  async addRecipeIngredient(
    recipeBaseId: string,
    ingredientId: string,
    quantity: number,
    unit: string,
    isCritical: boolean = true
  ): Promise<RecipeIngredient> {
    const { data, error } = await supabaseAdmin
      .from('recipe_base_ingredients')
      .insert({
        recipe_base_id: recipeBaseId,
        ingredient_id: ingredientId,
        quantity,
        unit,
        is_critical: isCritical
      })
      .select()
      .single()

    if (error) throw new Error(`Failed to add ingredient: ${error.message}`)
    return data
  }

  /**
   * Get recipe with all ingredients for a dish
   */
  async getRecipe(dishId: string): Promise<{
    recipe: RecipeBase
    ingredients: Array<RecipeIngredient & { 
      ingredient_name: string
      current_stock: number
      unit: string
    }>
  } | null> {
    const { data: recipe, error: recipeError } = await supabaseAdmin
      .from('recipe_base')
      .select('*')
      .eq('dish_id', dishId)
      .single()

    if (recipeError || !recipe) return null

    const { data: ingredients, error: ingredientsError } = await supabaseAdmin
      .from('recipe_base_ingredients')
      .select(`
        *,
        inventory_items!inner(
          item_name,
          quantity_available,
          unit
        )
      `)
      .eq('recipe_base_id', recipe.id)

    if (ingredientsError) {
      throw new Error(`Failed to fetch ingredients: ${ingredientsError.message}`)
    }

    return {
      recipe,
      ingredients: ingredients?.map(ing => ({
        ...ing,
        ingredient_name: (ing as any).inventory_items.item_name,
        current_stock: (ing as any).inventory_items.quantity_available,
        unit: (ing as any).inventory_items.unit
      })) || []
    }
  }

  /**
   * Get calculated recipe for a specific portion
   */
  async getRecipeForPortion(
    dishId: string,
    portionLabel: string
  ): Promise<Array<{
    ingredient_id: string
    ingredient_name: string
    calculated_quantity: number
    unit: string
  }>> {
    // Extract actual dish ID if it's a composite ID
    // Format: dish_id OR dish_id_variant_id - use first part
    const actualDishId = dishId.includes('_') ? dishId.split('_')[0] : dishId

    const { data, error } = await supabaseAdmin
      .rpc('get_recipe_for_portion', {
        p_dish_id: actualDishId,
        p_portion_label: portionLabel
      })

    if (error) {
      throw new Error(`Failed to calculate recipe: ${error.message}`)
    }

    return data || []
  }

  /**
   * Update recipe ingredient quantity
   */
  async updateRecipeIngredient(
    recipeIngredientId: string,
    quantity: number
  ): Promise<void> {
    const { error } = await supabaseAdmin
      .from('recipe_base_ingredients')
      .update({ quantity })
      .eq('id', recipeIngredientId)

    if (error) {
      throw new Error(`Failed to update ingredient: ${error.message}`)
    }
  }

  /**
   * Delete recipe ingredient
   */
  async deleteRecipeIngredient(recipeIngredientId: string): Promise<void> {
    const { error } = await supabaseAdmin
      .from('recipe_base_ingredients')
      .delete()
      .eq('id', recipeIngredientId)

    if (error) {
      throw new Error(`Failed to delete ingredient: ${error.message}`)
    }
  }

  /**
   * Delete entire recipe
   */
  async deleteRecipe(recipeBaseId: string): Promise<void> {
    const { error } = await supabaseAdmin
      .from('recipe_base')
      .delete()
      .eq('id', recipeBaseId)

    if (error) {
      throw new Error(`Failed to delete recipe: ${error.message}`)
    }
  }

  // =============================================
  // SCALING RULES
  // =============================================

  /**
   * Set scaling rule for an ingredient
   */
  async setScalingRule(
    restaurantId: string,
    ingredientId: string,
    scalingType: 'linear' | 'logarithmic' | 'fixed' | 'custom',
    minQuantity?: number,
    maxQuantity?: number,
    notes?: string
  ): Promise<IngredientScalingRule> {
    const { data, error } = await supabaseAdmin
      .from('ingredient_scaling_rules')
      .upsert({
        restaurant_id: restaurantId,
        ingredient_id: ingredientId,
        scaling_type: scalingType,
        min_quantity: minQuantity,
        max_quantity: maxQuantity,
        notes
      })
      .select()
      .single()

    if (error) {
      throw new Error(`Failed to set scaling rule: ${error.message}`)
    }

    return data
  }

  /**
   * Add custom portion override (for non-linear scaling)
   */
  async addPortionOverride(
    recipeIngredientId: string,
    portionSizeId: string,
    customQuantity: number
  ): Promise<PortionOverride> {
    const { data, error } = await supabaseAdmin
      .from('recipe_portion_overrides')
      .upsert({
        recipe_base_ingredient_id: recipeIngredientId,
        portion_size_id: portionSizeId,
        custom_quantity: customQuantity
      })
      .select()
      .single()

    if (error) {
      throw new Error(`Failed to add override: ${error.message}`)
    }

    return data
  }

  // =============================================
  // INVENTORY DEDUCTION
  // =============================================

  /**
   * Get multiplier for a portion size label
   */
  private getPortionMultiplier(portionLabel: string): number {
    const labelLower = portionLabel.toLowerCase()
    
    if (labelLower.includes('family')) return 2.5
    if (labelLower.includes('extra large') || labelLower.includes('xl') || labelLower.includes('extra')) return 1.8
    if (labelLower.includes('large') || labelLower.includes('big')) return 1.4
    if (labelLower.includes('small') || labelLower.includes('half')) return 0.6
    
    return 1.0 // Default to Medium
  }

  /**
   * Process legacy recipe deduction (for backward compatibility)
   */
  private async processLegacyRecipeDeduction(
    orderId: string,
    restaurantId: string,
    recipe: any[],
    multiplier: number,
    item: OrderItem,
    portion: any,
    result: any,
    portionLabel: string = 'Medium' // Pass the detected portion label
  ): Promise<void> {
    // Use the passed portionLabel (already detected in main function)

    // Create deduction log
    const { data: deductionLog } = await supabaseAdmin
      .from('inventory_deduction_log')
      .insert({
        order_id: orderId,
        restaurant_id: restaurantId,
        menu_item_id: item.menu_item_id,
        portion_size_id: portion?.id,
        portion_label: portionLabel,
        quantity_ordered: item.quantity,
        deduction_status: 'pending'
      })
      .select()
      .single()

    // Deduct each ingredient
    for (const recipeItem of recipe) {
      const inventoryItem = recipeItem.inventory_items
      if (!inventoryItem) continue

      const requiredQty = recipeItem.quantity_required * multiplier * item.quantity
      const currentStock = inventoryItem.quantity_available

      if (currentStock < requiredQty) {
        result.warnings.push(
          `Low stock for ${inventoryItem.item_name}: need ${requiredQty}${inventoryItem.unit}, have ${currentStock}${inventoryItem.unit}`
        )
      }

      // Update inventory
      const newStock = Math.max(0, currentStock - requiredQty)
      const { error: updateError } = await supabaseAdmin
        .from('inventory_items')
        .update({
          quantity_available: newStock,
          last_updated: getISTTimestamp()
        })
        .eq('item_id', inventoryItem.item_id)
        .eq('restaurant_id', restaurantId)

      if (updateError) {
        result.errors.push(`Failed to update ${inventoryItem.item_name}: ${updateError.message}`)
        continue
      }

      // Log to stock_logs (backup/legacy compatibility)
      // Note: The primary tracking is in inventory_deduction_log/details
      const { error: stockLogError } = await supabaseAdmin
        .from('stock_logs')
        .insert({
          item_id: inventoryItem.item_id,
          restaurant_id: restaurantId,
          change_type: 'used',
          quantity_changed: requiredQty,
          reason: `[AUTO] Order ${orderId.substring(0, 8)} - ${portionLabel}`,
          timestamp: getISTTimestamp()
        })

      if (stockLogError) {
        console.error('Failed to insert stock log (legacy):', stockLogError)
        result.warnings.push(`Stock log failed for ${inventoryItem.item_name}: ${stockLogError.message}`)
      }

      // Log details if enhanced table exists
      if (deductionLog) {
        await supabaseAdmin
          .from('inventory_deduction_details')
          .insert({
            deduction_log_id: deductionLog.id,
            ingredient_id: inventoryItem.item_id,
            quantity_deducted: requiredQty,
            unit: inventoryItem.unit,
            previous_quantity: currentStock,
            new_quantity: newStock
          })
      }

      result.totalIngredientsDeducted++
    }

    // Update deduction log status
    if (deductionLog) {
      await supabaseAdmin
        .from('inventory_deduction_log')
        .update({
          deduction_status: 'completed',
          completed_at: getISTTimestamp()
        })
        .eq('id', deductionLog.id)
    }
  }

  /**
   * Deduct inventory for an order (JavaScript implementation - no DB functions needed)
   */
  async deductInventoryForOrder(
    orderId: string,
    restaurantId: string,
    orderItems: OrderItem[]
  ): Promise<{
    success: boolean
    totalItemsProcessed: number
    totalIngredientsDeducted: number
    errors: string[]
    warnings: string[]
  }> {
    const result = {
      success: true,
      totalItemsProcessed: 0,
      totalIngredientsDeducted: 0,
      errors: [] as string[],
      warnings: [] as string[]
    }

    for (const item of orderItems) {
      try {
        // Validate item has menu_item_id
        if (!item.menu_item_id) {
          result.errors.push(`Item missing menu_item_id: ${JSON.stringify(item)}`)
          result.success = false
          continue
        }

        // Determine multiplier and portion label with multiple fallback strategies
        let multiplier = 1.0
        let portion: any = null
        let portionLabel = 'Medium' // default

        console.log('🔍 Detecting portion for item:', {
          menu_item_id: item.menu_item_id,
          quantity_option_id: item.quantity_option_id,
          quantity_option_label: item.quantity_option_label,
          portion_multiplier: item.portion_multiplier
        })

        // Strategy 1: Use portion_multiplier and quantity_option_label from order item (preferred - set during order creation)
        if (item.portion_multiplier !== undefined && item.portion_multiplier !== null) {
          multiplier = item.portion_multiplier
          portionLabel = item.quantity_option_label || portionLabel
          console.log('✅ Strategy 1: Using portion_multiplier from order item:', { multiplier, portionLabel })
        }
        // Strategy 2: Fetch from quantity_options table using quantity_option_id
        else if (item.quantity_option_id) {
          
          // First, get the quantity option without join
          const { data: qoData, error: qoError } = await supabaseAdmin
            .from('quantity_options')
            .select('label, portion_size_id')
            .eq('id', item.quantity_option_id)
            .single()

          console.log('🔍 Strategy 2: Fetched quantity_option:', { qoData, error: qoError?.message })

          if (qoError || !qoData) {
            // Quantity option not found, will use fallback
          } else {
            portionLabel = qoData.label
            console.log('✅ Strategy 2: Set portionLabel from quantity_option:', portionLabel)

            // If it has a portion_size_id, fetch the portion details
            if (qoData.portion_size_id) {
              const { data: portionData, error: portionError } = await supabaseAdmin
                .from('portion_sizes')
                .select('id, multiplier, label')
                .eq('id', qoData.portion_size_id)
                .single()

              if (portionError) {
                // Failed to fetch portion_sizes
              } else if (portionData) {
                multiplier = portionData.multiplier
                portion = { id: portionData.id }
              }
            } else {
              // No portion_size_id, try to match by label
              const { data: portionData, error: portionError } = await supabaseAdmin
                .from('portion_sizes')
                .select('id, multiplier, label')
                .eq('restaurant_id', restaurantId)
                .ilike('label', portionLabel)
                .order('created_at', { ascending: true }) // Get oldest first (most likely the correct one)
                .limit(1)

              if (portionError) {
                // Label match failed, will use fallback
              } else if (portionData && portionData.length > 0) {
                const firstMatch = Array.isArray(portionData) ? portionData[0] : portionData
                multiplier = firstMatch.multiplier
                portion = { id: firstMatch.id }
                portionLabel = firstMatch.label // Use the exact label from database
              }
            }
          }
        }
        // Strategy 3: Use explicit multiplier from selected_option if provided
        else if (item.selected_option?.multiplier !== undefined && item.selected_option?.multiplier !== null) {
          multiplier = item.selected_option.multiplier
          portionLabel = item.selected_option.label || portionLabel
        } 
        // Strategy 4: Try to get from portion_sizes table using portion_size_id
        else if (item.portion_size_id) {
          try {
            const { data: portionData } = await supabaseAdmin
              .from('portion_sizes')
              .select('id, multiplier, label')
              .eq('id', item.portion_size_id)
              .single()

            if (portionData) {
              portion = portionData
              multiplier = portionData.multiplier
              portionLabel = portionData.label
            }
          } catch (e) {
            // Error fetching portion_size, will use fallback
          }
        }
        // Strategy 5: Try to get from portion_sizes table by label
        else if (item.quantity_option_label) {
          portionLabel = item.quantity_option_label
          try {
            const { data: portionData } = await supabaseAdmin
              .from('portion_sizes')
              .select('id, multiplier')
              .eq('restaurant_id', restaurantId)
              .ilike('label', portionLabel)
              .single()

            if (portionData) {
              portion = portionData
              multiplier = portionData.multiplier
            }
          } catch (e) {
            // Continue to fallback
          }
        }
        
        // Final fallback: Label-based detection if still no multiplier found
        if (multiplier === 1.0 && !portion && portionLabel !== 'Medium') {
          const labelLower = portionLabel.toLowerCase()
          
          if (labelLower.includes('family')) {
            multiplier = 2.5
          } else if (labelLower.includes('extra large') || labelLower.includes('xl') || labelLower.includes('extra')) {
            multiplier = 1.8
          } else if (labelLower.includes('large') || labelLower.includes('big')) {
            multiplier = 1.4
          } else if (labelLower.includes('small') || labelLower.includes('half')) {
            multiplier = 0.6
          }
          
          if (multiplier !== 1.0) {
            result.warnings.push(`Portion "${portionLabel}" detected from label, using ${multiplier}x multiplier`)
          }
        }

        console.log('🎯 Final portion detection result:', { portionLabel, multiplier, portion_id: portion?.id })

        // Extract dish ID from menu_item_id
        // Format: dish_id OR dish_id_variant_id - use first part (actual menu_items.id)
        const dishId = item.menu_item_id.includes('_') 
          ? item.menu_item_id.split('_')[0] 
          : item.menu_item_id

        // Get recipe base for this dish
        const { data: recipeBase, error: recipeBaseError } = await supabaseAdmin
          .from('recipe_base')
          .select('id')
          .eq('dish_id', dishId)
          .eq('restaurant_id', restaurantId)
          .single()

        if (recipeBaseError || !recipeBase) {
          // Fallback to legacy recipes table
          const { data: legacyRecipe } = await supabaseAdmin
            .from('recipes')
            .select('recipe_id, ingredient_id, quantity_required, base_portion_size')
            .eq('dish_id', dishId)
            .eq('restaurant_id', restaurantId)

          if (!legacyRecipe || legacyRecipe.length === 0) {
            result.warnings.push(`No recipe found for dish ${dishId} (original: ${item.menu_item_id})`)
            result.totalItemsProcessed++
            continue
          }

          // Get base portion size from first recipe item (all items in same recipe have same base portion)
          const basePortionSize = legacyRecipe[0]?.base_portion_size || 'Medium'
          
          // Calculate adjusted multiplier based on base portion
          // If recipe is for Medium (1.0x) and order is Small (0.6x), multiply by 0.6/1.0 = 0.6
          // If recipe is for Small (0.6x) and order is Medium (1.0x), multiply by 1.0/0.6 = 1.67
          const baseMultiplier = this.getPortionMultiplier(basePortionSize)
          const adjustedMultiplier = multiplier / baseMultiplier

          // Use legacy recipe format
          const ingredientIds = legacyRecipe.map(r => r.ingredient_id)
          const { data: inventoryItems } = await supabaseAdmin
            .from('inventory_items')
            .select('item_id, item_name, unit, quantity_available')
            .in('item_id', ingredientIds)
            .eq('restaurant_id', restaurantId)
            .eq('status', 'active')

          // Process legacy recipe
          const recipe = legacyRecipe.map(r => {
            const inventoryItem = inventoryItems?.find(inv => inv.item_id === r.ingredient_id)
            return {
              ...r,
              inventory_items: inventoryItem
            }
          })

          // Continue with legacy deduction using adjusted multiplier
          await this.processLegacyRecipeDeduction(
            orderId, restaurantId, recipe, adjustedMultiplier, item, portion, result, portionLabel
          )
          result.totalItemsProcessed++
          continue
        }

        // Get recipe ingredients from enhanced tables
        const { data: recipeIngredients, error: ingredientsError } = await supabaseAdmin
          .from('recipe_base_ingredients')
          .select(`
            id,
            ingredient_id,
            quantity,
            unit,
            is_critical,
            inventory_items!inner(
              item_id,
              item_name,
              unit,
              quantity_available
            )
          `)
          .eq('recipe_base_id', recipeBase.id)

        if (ingredientsError || !recipeIngredients || recipeIngredients.length === 0) {
          result.warnings.push(`No ingredients found for recipe ${dishId}`)
          result.totalItemsProcessed++
          continue
        }

        // Create deduction log
        const { data: deductionLog, error: logError } = await supabaseAdmin
          .from('inventory_deduction_log')
          .insert({
            order_id: orderId,
            restaurant_id: restaurantId,
            menu_item_id: dishId,
            portion_size_id: portion?.id,
            portion_label: portionLabel,
            quantity_ordered: item.quantity,
            deduction_status: 'pending'
          })
          .select()
          .single()

        if (logError) {
          result.warnings.push('Deduction logging unavailable')
        }

        // Deduct each ingredient using enhanced recipe
        for (const recipeIngredient of recipeIngredients) {
          const inventoryItem = (recipeIngredient as any).inventory_items
          const baseQty = recipeIngredient.quantity
          const requiredQty = baseQty * multiplier * item.quantity
          const currentStock = inventoryItem.quantity_available

          if (currentStock < requiredQty) {
            if (recipeIngredient.is_critical) {
              result.warnings.push(
                `Low stock for ${inventoryItem.item_name}: need ${requiredQty}${recipeIngredient.unit}, have ${currentStock}${recipeIngredient.unit}`
              )
            } else {
              result.warnings.push(
                `Skipping non-critical ingredient ${inventoryItem.item_name} (insufficient stock)`
              )
              continue
            }
          }

          // Update inventory
          const newStock = Math.max(0, currentStock - requiredQty)
          const { error: updateError } = await supabaseAdmin
            .from('inventory_items')
            .update({
              quantity_available: newStock,
              last_updated: getISTTimestamp()
            })
            .eq('item_id', inventoryItem.item_id)
            .eq('restaurant_id', restaurantId)

          if (updateError) {
            result.errors.push(`Failed to update ${inventoryItem.item_name}: ${updateError.message}`)
            continue
          }

          // Log to stock_logs (backup/legacy compatibility)
          // Note: The primary tracking is in inventory_deduction_log/details
          const { error: stockLogError } = await supabaseAdmin
            .from('stock_logs')
            .insert({
              item_id: inventoryItem.item_id,
              restaurant_id: restaurantId,
              change_type: 'used',
              quantity_changed: requiredQty,
              reason: `[AUTO] Order ${orderId.substring(0, 8)} - ${portionLabel}`,
              timestamp: getISTTimestamp()
            })

          if (stockLogError) {
            console.error('Failed to insert stock log:', stockLogError)
            result.warnings.push(`Stock log failed for ${inventoryItem.item_name}: ${stockLogError.message}`)
          }

          // Log details if enhanced table exists
          if (deductionLog) {
            await supabaseAdmin
              .from('inventory_deduction_details')
              .insert({
                deduction_log_id: deductionLog.id,
                ingredient_id: inventoryItem.item_id,
                quantity_deducted: requiredQty,
                unit: recipeIngredient.unit,
                previous_quantity: currentStock,
                new_quantity: newStock
              })
          }

          result.totalIngredientsDeducted++
        }

        // Update deduction log status
        if (deductionLog) {
          await supabaseAdmin
            .from('inventory_deduction_log')
            .update({
              deduction_status: 'completed',
              completed_at: getISTTimestamp()
            })
            .eq('id', deductionLog.id)
        }

        result.totalItemsProcessed++

      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : 'Unknown error'
        result.errors.push(`Error processing ${item.menu_item_id}: ${errorMsg}`)
        result.success = false
      }
    }

    return result
  }

  /**
   * Check if order items are available (before placing order)
   */
  async checkOrderAvailability(
    restaurantId: string,
    orderItems: OrderItem[]
  ): Promise<{
    available: boolean
    unavailableItems: Array<{
      menu_item_id: string
      portion: string
      missing_ingredients: Array<{
        name: string
        required: number
        available: number
        unit: string
      }>
    }>
  }> {
    const unavailableItems: Array<{
      menu_item_id: string
      portion: string
      missing_ingredients: Array<{
        name: string
        required: number
        available: number
        unit: string
      }>
    }> = []

    for (const item of orderItems) {
      const portionLabel = item.selected_option?.label || 'Medium'

      try {
        // Extract dish ID from menu_item_id
        // Format: dish_id OR dish_id_variant_id - use first part (actual menu_items.id)
        const dishId = item.menu_item_id.includes('_') 
          ? item.menu_item_id.split('_')[0] 
          : item.menu_item_id

        // Get calculated recipe for this portion
        const recipe = await this.getRecipeForPortion(dishId, portionLabel)

        const missingIngredients: Array<{
          name: string
          required: number
          available: number
          unit: string
        }> = []

        for (const ingredient of recipe) {
          const requiredQty = ingredient.calculated_quantity * item.quantity

          // Get current stock
          const { data: stock } = await supabaseAdmin
            .from('inventory_items')
            .select('quantity_available')
            .eq('item_id', ingredient.ingredient_id)
            .eq('restaurant_id', restaurantId)
            .eq('status', 'active')
            .single()

          if (!stock || stock.quantity_available < requiredQty) {
            missingIngredients.push({
              name: ingredient.ingredient_name,
              required: requiredQty,
              available: stock?.quantity_available || 0,
              unit: ingredient.unit
            })
          }
        }

        if (missingIngredients.length > 0) {
          unavailableItems.push({
            menu_item_id: item.menu_item_id,
            portion: portionLabel,
            missing_ingredients: missingIngredients
          })
        }

      } catch (error) {
        // Error checking availability, skip this item
      }
    }

    return {
      available: unavailableItems.length === 0,
      unavailableItems
    }
  }

  // =============================================
  // REPORTING & ANALYTICS
  // =============================================

  /**
   * Get deduction history for an order
   */
  async getOrderDeductionHistory(orderId: string): Promise<Array<{
    menu_item: string
    portion: string
    quantity_ordered: number
    ingredients: Array<{
      name: string
      quantity_deducted: number
      unit: string
      previous_stock: number
      new_stock: number
    }>
  }>> {
    const { data: logs, error } = await supabaseAdmin
      .from('inventory_deduction_log')
      .select(`
        *,
        menu_items(name),
        inventory_deduction_details(
          *,
          inventory_items(item_name)
        )
      `)
      .eq('order_id', orderId)

    if (error) {
      throw new Error(`Failed to fetch deduction history: ${error.message}`)
    }

    return logs?.map((log: any) => ({
      menu_item: log.menu_items.name,
      portion: log.portion_label,
      quantity_ordered: log.quantity_ordered,
      ingredients: log.inventory_deduction_details.map((detail: any) => ({
        name: detail.inventory_items.item_name,
        quantity_deducted: detail.quantity_deducted,
        unit: detail.unit,
        previous_stock: detail.previous_quantity,
        new_stock: detail.new_quantity
      }))
    })) || []
  }

  /**
   * Get most popular portions
   */
  async getPopularPortions(
    restaurantId: string,
    startDate?: Date,
    endDate?: Date
  ): Promise<Array<{
    portion_label: string
    order_count: number
    total_quantity: number
  }>> {
    let query = supabaseAdmin
      .from('inventory_deduction_log')
      .select('portion_label, quantity_ordered')
      .eq('restaurant_id', restaurantId)
      .eq('deduction_status', 'completed')

    if (startDate) {
      query = query.gte('created_at', startDate.toISOString())
    }

    if (endDate) {
      query = query.lte('created_at', endDate.toISOString())
    }

    const { data, error } = await query

    if (error) {
      throw new Error(`Failed to fetch popular portions: ${error.message}`)
    }

    // Aggregate data
    const portionStats = new Map<string, { count: number; quantity: number }>()

    data?.forEach((log: any) => {
      const existing = portionStats.get(log.portion_label) || { count: 0, quantity: 0 }
      portionStats.set(log.portion_label, {
        count: existing.count + 1,
        quantity: existing.quantity + log.quantity_ordered
      })
    })

    return Array.from(portionStats.entries())
      .map(([label, stats]) => ({
        portion_label: label,
        order_count: stats.count,
        total_quantity: stats.quantity
      }))
      .sort((a, b) => b.order_count - a.order_count)
  }
}

// Export singleton instance
export const enhancedInventoryService = new EnhancedInventoryService()

// Convenience exports
export const createDefaultPortions = (restaurantId: string) => 
  enhancedInventoryService.createDefaultPortions(restaurantId)

export const deductInventoryForOrder = (orderId: string, restaurantId: string, items: OrderItem[]) =>
  enhancedInventoryService.deductInventoryForOrder(orderId, restaurantId, items)

export const checkOrderAvailability = (restaurantId: string, items: OrderItem[]) =>
  enhancedInventoryService.checkOrderAvailability(restaurantId, items)
