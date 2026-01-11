import { createClient } from '@supabase/supabase-js'
import { INVENTORY_CONFIG } from '@/config/inventory'
import { logInventoryDeduction, logInventoryUpdate, logLowStockAlert } from '@/lib/monitoring'
import { 
  consumeInventoryFIFO, 
  getCurrentBatchStock, 
  validateStockBeforeConsumption 
} from '@/lib/inventory-batch-fifo'

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { autoRefreshToken: false, persistSession: false } }
)

// Feature flag for FIFO system
const USE_FIFO_SYSTEM = process.env.NEXT_PUBLIC_USE_FIFO_INVENTORY === 'true'

export interface InventoryItem {
  item_id: string
  restaurant_id: string
  item_name: string
  category: string
  unit: string
  quantity_available: number
  minimum_threshold: number
  status: 'active' | 'inactive'
  last_updated: string
}

export interface Recipe {
  recipe_id: string
  restaurant_id: string
  dish_id: string
  ingredient_id: string
  quantity_required: number
}

export interface OrderItem {
  menu_item_id?: string
  dish_id?: string // Support both formats
  quantity: number
  selected_option?: {
    label: string
    multiplier?: number
  }
}

export interface DeductionResult {
  success: boolean
  itemsProcessed: number
  itemsSkipped: number
  ingredientsDeducted: number
  errors: string[]
  warnings: string[]
  lowStockItems: string[]
}

/**
 * Improved inventory service with robust automatic deduction
 */
export class ImprovedInventoryService {
  
  /**
   * Get all inventory items for a restaurant
   */
  async getInventoryItems(restaurantId: string, filters?: {
    category?: string
    search?: string
    status?: 'active' | 'inactive'
  }): Promise<InventoryItem[]> {
    let query = supabaseAdmin
      .from('inventory_items')
      .select('*')
      .eq('restaurant_id', restaurantId)

    if (filters?.category) {
      query = query.eq('category', filters.category)
    }

    if (filters?.search) {
      query = query.ilike('item_name', `%${filters.search}%`)
    }

    if (filters?.status) {
      query = query.eq('status', filters.status)
    }

    const { data, error } = await query.order('item_name', { ascending: true })
    
    if (error) {
      throw new Error(`Failed to fetch inventory: ${error.message}`)
    }

    return data || []
  }

  /**
   * Update inventory item quantity with logging
   */
  async updateItemQuantity(
    itemId: string, 
    restaurantId: string, 
    quantityChange: number, 
    reason: string,
    orderId?: string
  ): Promise<InventoryItem> {
    // Try to use the database function first, fallback to direct update
    try {
      const { data, error } = await supabaseAdmin.rpc('update_inventory_quantity', {
        p_item_id: itemId,
        p_restaurant_id: restaurantId,
        p_quantity_change: quantityChange
      })

      if (error) {
        // Database function failed, using fallback method
        throw error
      }

      // Log the change
      await this.logStockChange({
        item_id: itemId,
        restaurant_id: restaurantId,
        change_type: quantityChange > 0 ? 'purchase' : 'used',
        quantity_changed: Math.abs(quantityChange),
        reason,
        order_id: orderId
      })

      // Log for monitoring
      logInventoryUpdate(itemId, restaurantId, quantityChange, reason)

      return data[0] // RPC returns array
    } catch (error) {
      // Fallback to direct SQL update
      
      // First get the current item
      const { data: currentItem, error: fetchError } = await supabaseAdmin
        .from('inventory_items')
        .select('*')
        .eq('item_id', itemId)
        .eq('restaurant_id', restaurantId)
        .eq('status', 'active')
        .single()

      if (fetchError || !currentItem) {
        throw new Error(`Inventory item not found: ${fetchError?.message || 'Item not found'}`)
      }

      // Calculate new quantity
      const newQuantity = Number(currentItem.quantity_available) + quantityChange

      // Update with new quantity
      const { data, error: updateError } = await supabaseAdmin
        .from('inventory_items')
        .update({
          quantity_available: newQuantity,
          last_updated: new Date().toISOString()
        })
        .eq('item_id', itemId)
        .eq('restaurant_id', restaurantId)
        .eq('status', 'active')
        .select()
        .single()

      if (updateError) {
        throw new Error(`Failed to update inventory: ${updateError.message}`)
      }

      // Log the change
      await this.logStockChange({
        item_id: itemId,
        restaurant_id: restaurantId,
        change_type: quantityChange > 0 ? 'purchase' : 'used',
        quantity_changed: Math.abs(quantityChange),
        reason,
        order_id: orderId
      })

      // Log for monitoring
      logInventoryUpdate(itemId, restaurantId, quantityChange, reason)

      return data
    }
  }

  /**
   * Get recipes for a menu item
   */
  async getRecipesForMenuItem(menuItemId: string): Promise<Recipe[]> {
    // Validate input
    if (!menuItemId || typeof menuItemId !== 'string') {
      return []
    }
    
    try {
      // Extract base menu item ID if it contains composite ID (e.g., "uuid_uuid" -> "uuid")
      const baseMenuItemId = menuItemId.includes('_') ? menuItemId.split('_')[0] : menuItemId
      
      const { data, error } = await supabaseAdmin
        .from('recipes')
        .select(`
          recipe_id,
          restaurant_id,
          dish_id,
          ingredient_id,
          quantity_required,
          inventory_items!inner(item_name, unit, status)
        `)
        .eq('dish_id', baseMenuItemId)

      if (error) {
        console.error('Database error fetching recipes:', error)
        return []
      }

      return (data || []) as Recipe[]
    } catch (error) {
      console.error('Network/connection error fetching recipes:', error)
      // Return empty array to allow order to proceed without inventory check
      return []
    }
  }

  /**
   * Check if menu items are available based on current inventory
   */
  async checkMenuItemsAvailability(
    restaurantId: string,
    orderItems: OrderItem[]
  ): Promise<{
    available: boolean
    unavailableItems: string[]
    shortages: Array<{
      menuItemId: string
      ingredientName: string
      required: number
      available: number
      unit: string
    }>
  }> {
    try {
      const unavailableItems: string[] = []
      const shortages: Array<{
        menuItemId: string
        ingredientName: string
        required: number
        available: number
        unit: string
      }> = []

    for (const orderItem of orderItems) {
      // Support both menu_item_id and dish_id formats
      const menuItemId = orderItem.menu_item_id || orderItem.dish_id
      
      if (!menuItemId) continue
      
      const recipes = await this.getRecipesForMenuItem(menuItemId)
      
      if (recipes.length === 0) {
        // No recipe found - item is available but won't deduct inventory
        continue
      }

      for (const recipe of recipes) {
        const portionMultiplier = this.calculatePortionMultiplier(orderItem.selected_option)
        const requiredQuantity = recipe.quantity_required * portionMultiplier * orderItem.quantity

        // Get current inventory for this ingredient
        const { data: inventoryItem } = await supabaseAdmin
          .from('inventory_items')
          .select('item_name, quantity_available, unit')
          .eq('item_id', recipe.ingredient_id)
          .eq('restaurant_id', restaurantId)
          .eq('status', 'active')
          .single()

        if (!inventoryItem || inventoryItem.quantity_available < requiredQuantity) {
          unavailableItems.push(menuItemId)
          shortages.push({
            menuItemId: menuItemId,
            ingredientName: inventoryItem?.item_name || 'Unknown ingredient',
            required: requiredQuantity,
            available: inventoryItem?.quantity_available || 0,
            unit: inventoryItem?.unit || ''
          })
        }
      }
    }

    return {
      available: unavailableItems.length === 0,
      unavailableItems: [...new Set(unavailableItems)],
      shortages
    }
    } catch (error) {
      console.error('Error checking menu items availability:', error)
      // Return available=true to allow order to proceed when availability check fails
      return {
        available: true,
        unavailableItems: [],
        shortages: []
      }
    }
  }

  /**
   * Robust inventory deduction for completed orders
   */
  async deductInventoryForOrder(
    restaurantId: string,
    orderId: string,
    orderItems: OrderItem[]
  ): Promise<DeductionResult> {
    const result: DeductionResult = {
      success: false,
      itemsProcessed: 0,
      itemsSkipped: 0,
      ingredientsDeducted: 0,
      errors: [],
      warnings: [],
      lowStockItems: []
    }

    // Starting inventory deduction for order

    // Validate inputs
    if (!restaurantId || !orderId || !orderItems || orderItems.length === 0) {
      result.errors.push('Invalid input parameters')
      return result
    }

    // Get the unique order ID for better logging
    let uniqueOrderId = orderId
    try {
      const { data: orderData } = await supabaseAdmin
        .from('orders')
        .select('unique_order_id')
        .eq('id', orderId)
        .single()
      
      if (orderData?.unique_order_id) {
        uniqueOrderId = orderData.unique_order_id
      }
    } catch (error) {
      // If we can't get the unique ID, use the regular order ID
    }

    // Process each order item
    for (const orderItem of orderItems) {
      try {
        // Support both menu_item_id and dish_id formats
        const menuItemId = orderItem.menu_item_id || orderItem.dish_id
        
        // Validate order item
        if (!menuItemId || orderItem.quantity <= 0) {
          result.warnings.push(`Skipping invalid order item: ${JSON.stringify(orderItem)}`)
          result.itemsSkipped++
          continue
        }

        // Get recipes for this menu item
        const recipes = await this.getRecipesForMenuItem(menuItemId)
        
        if (recipes.length === 0) {
          result.warnings.push(`No recipes found for menu item: ${menuItemId}`)
          result.itemsSkipped++
          continue
        }

        // Calculate portion multiplier
        const portionMultiplier = this.calculatePortionMultiplier(orderItem.selected_option)

        // Deduct ingredients for this menu item
        for (const recipe of recipes) {
          try {
            const requiredQuantity = recipe.quantity_required * portionMultiplier * orderItem.quantity

            // Use FIFO system if enabled, otherwise use simple deduction
            if (USE_FIFO_SYSTEM) {
              // FIFO consumption with batch tracking
              const fifoResult = await consumeInventoryFIFO(
                recipe.ingredient_id,
                requiredQuantity,
                restaurantId,
                orderId,
                recipe.dish_id,
                'order'
              )

              if (!fifoResult.success) {
                throw new Error(fifoResult.error || 'FIFO consumption failed')
              }

              result.ingredientsDeducted++
              // Successfully deducted ingredient via FIFO
            } else {
              // Simple deduction (legacy method)
              await this.updateItemQuantity(
                recipe.ingredient_id,
                restaurantId,
                -requiredQuantity,
                `Order deduction - Order #${uniqueOrderId}`,
                orderId
              )

              result.ingredientsDeducted++
              // Successfully deducted ingredient
            }

          } catch (error) {
            const errorMsg = `Failed to deduct ingredient ${recipe.ingredient_id}: ${error instanceof Error ? error.message : 'Unknown error'}`
            result.errors.push(errorMsg)
            // Log error for monitoring
          }
        }

        result.itemsProcessed++

      } catch (error) {
        const errorMsg = `Failed to process menu item ${orderItem.menu_item_id}: ${error instanceof Error ? error.message : 'Unknown error'}`
        result.errors.push(errorMsg)
        result.itemsSkipped++
        // Log processing error
      }
    }

    // Check for low stock items after deduction
    try {
      const lowStockItems = await this.getLowStockItems(restaurantId)
      result.lowStockItems = lowStockItems.map(item => item.item_name)

      // Send low stock notification if needed
      if (lowStockItems.length > 0) {
        await this.sendLowStockNotification(restaurantId, lowStockItems)
        logLowStockAlert(restaurantId, lowStockItems)
      }
    } catch (error) {
      result.warnings.push(`Failed to check low stock: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }

    result.success = result.errors.length === 0

    // Log the deduction result for monitoring
    logInventoryDeduction(orderId, restaurantId, result)

    return result
  }

  /**
   * Calculate portion multiplier from selected option
   */
  private calculatePortionMultiplier(selectedOption?: { label: string; multiplier?: number }): number {
    if (!selectedOption) return INVENTORY_CONFIG.PORTION_MULTIPLIERS.REGULAR

    // If multiplier is explicitly provided, use it
    if (selectedOption.multiplier !== undefined && selectedOption.multiplier !== null) {
      return selectedOption.multiplier
    }

    // Extract multiplier from label using configuration
    const label = selectedOption.label.toLowerCase()
    
    // Check for specific portion sizes in order of specificity
    // Check for "extra large" or "xl" first (most specific)
    if (label.includes('extra large') || label.includes('xl') || label.includes('extra')) {
      return INVENTORY_CONFIG.PORTION_MULTIPLIERS.XL
    }
    
    // Check for "large" or "big"
    if (label.includes('large') || label.includes('big')) {
      return INVENTORY_CONFIG.PORTION_MULTIPLIERS.LARGE
    }
    
    // Check for "small" or "half"
    if (label.includes('small') || label.includes('half')) {
      return INVENTORY_CONFIG.PORTION_MULTIPLIERS.SMALL
    }
    
    // Check for "medium", "regular", or "full"
    if (label.includes('medium') || label.includes('regular') || label.includes('full')) {
      return INVENTORY_CONFIG.PORTION_MULTIPLIERS.REGULAR
    }
    
    // Default to regular portion if no match found
    return INVENTORY_CONFIG.PORTION_MULTIPLIERS.REGULAR
  }

  /**
   * Get items that are below minimum threshold
   */
  async getLowStockItems(restaurantId: string): Promise<InventoryItem[]> {
    // Get all items first, then filter in JavaScript (more reliable than raw SQL)
    const { data, error } = await supabaseAdmin
      .from('inventory_items')
      .select('*')
      .eq('restaurant_id', restaurantId)
      .eq('status', 'active')

    if (error) {
      throw new Error(`Failed to fetch low stock items: ${error.message}`)
    }

    // Filter for low stock items in JavaScript
    const lowStockItems = data?.filter(item => 
      Number(item.quantity_available) <= Number(item.minimum_threshold)
    ) || []

    return lowStockItems
  }

  /**
   * Log stock changes for audit trail
   */
  private async logStockChange(params: {
    item_id: string
    restaurant_id: string
    change_type: 'purchase' | 'used' | 'wastage' | 'adjustment'
    quantity_changed: number
    reason?: string
    order_id?: string
  }) {
    try {
      // Remove order_id as it's not in the stock_logs table schema
      const { order_id, ...logParams } = params
      const logData = {
        ...logParams,
        timestamp: new Date().toISOString()
      }
      
      const { data, error } = await supabaseAdmin
        .from('stock_logs')
        .insert(logData)
        .select()
        .single()
      
      if (error) {
        // Failed to create stock log
        throw error
      }
      
      return data
    } catch (error) {
      // Stock logging error - don't throw to prevent breaking inventory updates
    }
  }

  /**
   * Send low stock notification
   */
  private async sendLowStockNotification(restaurantId: string, lowStockItems: InventoryItem[]) {
    try {
      // Get restaurant email
      const { data: restaurant } = await supabaseAdmin
        .from('restaurants')
        .select('name, email')
        .eq('id', restaurantId)
        .single()

      if (restaurant?.email) {
        // Import email service dynamically to avoid circular dependencies
        const { sendLowStockNotification } = await import('@/lib/email-service')
        await sendLowStockNotification(restaurant.email, restaurant.name, lowStockItems)
        // Low stock notification sent
      }
    } catch (error) {
      // Failed to send low stock notification - monitor this in production
      if (process.env.NODE_ENV === 'production') {
        // Log to monitoring service in production
      }
    }
  }

  /**
   * Create or update inventory item
   */
  async upsertInventoryItem(
    restaurantId: string,
    itemData: Partial<InventoryItem> & {
      item_name: string
      category: string
      unit: string
    }
  ): Promise<InventoryItem> {
    const payload = {
      restaurant_id: restaurantId,
      ...itemData,
      status: itemData.status || 'active',
      last_updated: new Date().toISOString()
    }

    if (itemData.item_id) {
      // Update existing item
      const { data, error } = await supabaseAdmin
        .from('inventory_items')
        .update(payload)
        .eq('item_id', itemData.item_id)
        .eq('restaurant_id', restaurantId)
        .select()
        .single()

      if (error) {
        throw new Error(`Failed to update inventory item: ${error.message}`)
      }

      return data
    } else {
      // Create new item
      const { data, error } = await supabaseAdmin
        .from('inventory_items')
        .insert(payload)
        .select()
        .single()

      if (error) {
        throw new Error(`Failed to create inventory item: ${error.message}`)
      }

      return data
    }
  }

  /**
   * Delete inventory item
   */
  async deleteInventoryItem(itemId: string, restaurantId: string): Promise<void> {
    const { error } = await supabaseAdmin
      .from('inventory_items')
      .delete()
      .eq('item_id', itemId)
      .eq('restaurant_id', restaurantId)

    if (error) {
      throw new Error(`Failed to delete inventory item: ${error.message}`)
    }
  }
}

// Export singleton instance
export const improvedInventoryService = new ImprovedInventoryService()

// Convenience functions for API routes
export async function deductInventoryForCompletedOrder(
  restaurantId: string,
  orderId: string,
  orderItems: OrderItem[]
) {
  return await improvedInventoryService.deductInventoryForOrder(restaurantId, orderId, orderItems)
}

export async function checkOrderAvailability(
  restaurantId: string,
  orderItems: OrderItem[]
) {
  return await improvedInventoryService.checkMenuItemsAvailability(restaurantId, orderItems)
}