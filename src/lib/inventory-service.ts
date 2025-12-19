import { createClient } from '@supabase/supabase-js'

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { autoRefreshToken: false, persistSession: false } }
)

export type InventoryItem = {
  item_id: string
  restaurant_id: string
  branch_id?: string | null
  item_name: string
  category: string
  unit: string
  quantity_available: number
  unit_price: number
  minimum_threshold: number
  supplier_id?: string | null
  status: 'active' | 'inactive'
  expiry_date?: string | null
  last_updated: string
}

export type StockLog = {
  log_id: string
  item_id: string
  restaurant_id: string
  branch_id?: string | null
  change_type: 'purchase' | 'used' | 'wastage' | 'adjustment'
  quantity_changed: number
  cost?: number
  reason?: string | null
  updated_by?: string | null
  timestamp: string
}

export type RecipeItem = {
  recipe_id: string
  restaurant_id: string
  dish_id: string
  ingredient_id: string
  quantity_required: number
  portion_multiplier?: number // Multiplier for different portion sizes (0.5 for half, 1.0 for full, 1.5 for large)
  portion_label?: string // Label for the portion (e.g., "Half", "Full", "Large")
}

export type Supplier = {
  supplier_id: string
  restaurant_id: string
  branch_id?: string | null
  name: string
  contact?: string | null
  address?: string | null
  payment_terms?: string | null
  status: 'active' | 'inactive'
  created_at: string
}

export async function listInventory(restaurantId: string, category?: string, search?: string) {
  let query = supabaseAdmin.from('inventory_items').select('*').eq('restaurant_id', restaurantId)
  if (category) query = query.eq('category', category)
  if (search) query = query.ilike('item_name', `%${search}%`)
  const { data, error } = await query.order('item_name', { ascending: true })
  if (error) throw new Error(error.message)
  return data as InventoryItem[]
}

export async function getInventoryItem(restaurantId: string, itemId: string) {
  const { data, error } = await supabaseAdmin
    .from('inventory_items')
    .select('*')
    .eq('restaurant_id', restaurantId)
    .eq('item_id', itemId)
    .single()
  if (error) throw new Error(error.message)
  return data as InventoryItem
}

export async function createInventoryItem(item: Omit<InventoryItem, 'item_id' | 'last_updated'>) {
  const payload = { ...item, status: (item as any).status || 'active', last_updated: new Date().toISOString() }
  const { data, error } = await supabaseAdmin.from('inventory_items').insert(payload as any).select().single()
  if (error) throw new Error(error.message)
  return data as InventoryItem
}

export async function updateInventoryItem(itemId: string, updates: Partial<InventoryItem>) {
  const payload = { ...updates, last_updated: new Date().toISOString() }
  const { data, error } = await supabaseAdmin
    .from('inventory_items')
    .update(payload)
    .eq('item_id', itemId)
    .select()
    .single()
  if (error) throw new Error(error.message)
  return data as InventoryItem
}

export async function deleteInventoryItem(itemId: string, restaurantId: string) {
  const { error } = await supabaseAdmin
    .from('inventory_items')
    .delete()
    .eq('item_id', itemId)
    .eq('restaurant_id', restaurantId)
  if (error) throw new Error(error.message)
  return true
}

export async function logStockChange(params: {
  item_id: string
  restaurant_id: string
  branch_id?: string | null
  change_type: 'purchase' | 'used' | 'wastage' | 'adjustment'
  quantity_changed: number
  cost?: number
  reason?: string | null
  updated_by?: string | null
}) {
  const { data, error } = await supabaseAdmin
    .from('stock_logs')
    .insert({ ...params, timestamp: new Date().toISOString() })
    .select()
    .single()
  if (error) throw new Error(error.message)
  return data as StockLog
}

export async function listStockLogs(restaurantId: string, itemId?: string) {
  let query = supabaseAdmin.from('stock_logs').select('*').eq('restaurant_id', restaurantId)
  if (itemId) query = query.eq('item_id', itemId)
  const { data, error } = await query.order('timestamp', { ascending: false })
  if (error) throw new Error(error.message)
  return data as StockLog[]
}

export async function upsertRecipeItem(recipe: Partial<RecipeItem> & { restaurant_id: string; dish_id: string; ingredient_id: string; quantity_required: number; base_portion_size?: string }) {
  if ((recipe as any).recipe_id) {
    const updateData: any = {
      ingredient_id: recipe.ingredient_id,
      quantity_required: recipe.quantity_required
    }
    // Update base_portion_size if provided
    if (recipe.base_portion_size) {
      updateData.base_portion_size = recipe.base_portion_size
    }
    const { data, error } = await supabaseAdmin
      .from('recipes')
      .update(updateData)
      .eq('recipe_id', (recipe as any).recipe_id)
      .select()
      .single()
    if (error) throw new Error(error.message)
    return data as RecipeItem
  }
  const { data, error } = await supabaseAdmin.from('recipes').insert({
    restaurant_id: recipe.restaurant_id,
    dish_id: recipe.dish_id,
    ingredient_id: recipe.ingredient_id,
    quantity_required: recipe.quantity_required,
    base_portion_size: recipe.base_portion_size || 'Medium' // Default to Medium if not specified
  }).select().single()
  if (error) throw new Error(error.message)
  return data as RecipeItem
}

export async function listRecipeForMenuItem(menuItemId: string) {
  // Validate menuItemId
  if (!menuItemId || menuItemId === 'undefined' || menuItemId === 'null') {
    return []
  }
  
  // Extract dish ID from composite ID (format: dish_id_variant_id)
  // Use the first part (dish_id = menu_items.id) if it's a composite ID
  const dishId = menuItemId.includes('_') ? menuItemId.split('_')[0] : menuItemId
  
  const { data, error } = await supabaseAdmin
    .from('recipes')
    .select('*')
    .eq('dish_id', dishId)
  if (error) throw new Error(error.message)
  return data as RecipeItem[]
}

export async function listAllRecipesForRestaurant(restaurantId: string) {
  const { data, error } = await supabaseAdmin
    .from('recipes')
    .select(`
      *,
      menu_items!inner(name),
      inventory_items!inner(item_name, unit)
    `)
    .eq('restaurant_id', restaurantId)
    .order('dish_id')
  if (error) throw new Error(error.message)
  return data as Array<RecipeItem & { 
    menu_items: { name: string }
    inventory_items: { item_name: string, unit: string }
  }>
}

export async function removeRecipeItem(id: string) {
  const { error } = await supabaseAdmin.from('recipes').delete().eq('recipe_id', id)
  if (error) throw new Error(error.message)
  return true
}

export async function checkMenuItemAvailability(
  menuItemId: string, 
  quantity: number, 
  selectedOption?: {
    label: string;
    multiplier?: number;
  }
) {
  const recipe = await listRecipeForMenuItem(menuItemId)
  if (!recipe || recipe.length === 0) return { available: true, shortages: [] as string[] }
  
  // Determine portion multiplier with improved detection
  let portionMultiplier = 1.0 // Default to full portion
  
  // Priority 1: Use explicit multiplier if provided
  if (selectedOption?.multiplier !== undefined && selectedOption?.multiplier !== null) {
    portionMultiplier = selectedOption.multiplier
  } else if (selectedOption?.label) {
    // Priority 2: Extract multiplier from label with better detection
    const label = selectedOption.label.toLowerCase()
    
    // Check for "extra large" or "xl" first (most specific)
    if (label.includes('extra large') || label.includes('xl') || label.includes('extra')) {
      portionMultiplier = 2.0
    }
    // Check for "large" or "big"
    else if (label.includes('large') || label.includes('big')) {
      portionMultiplier = 1.5
    }
    // Check for "small" or "half"
    else if (label.includes('small') || label.includes('half')) {
      portionMultiplier = 0.5
    }
    // Check for "medium", "regular", or "full"
    else if (label.includes('medium') || label.includes('regular') || label.includes('full')) {
      portionMultiplier = 1.0
    }
  }
  
  const shortages: string[] = []
  for (const r of recipe) {
    const { data: inv } = await supabaseAdmin
      .from('inventory_items')
      .select('item_name, quantity_available, unit')
      .eq('item_id', r.ingredient_id)
      .single()
    
    // Use portion multiplier if available, otherwise use the recipe's portion_multiplier or default to 1.0
    const recipeMultiplier = r.portion_multiplier || 1.0
    const finalMultiplier = portionMultiplier * recipeMultiplier
    const requiredQty = r.quantity_required * finalMultiplier * quantity
    
    if (!inv || typeof inv.quantity_available !== 'number' || inv.quantity_available < requiredQty) {
      shortages.push(inv?.item_name || r.ingredient_id)
    }
  }
  return { available: shortages.length === 0, shortages }
}

export async function deductInventoryForOrder(order: { 
  restaurant_id: string; 
  items: Array<{ 
    menu_item_id: string; 
    quantity: number;
    selected_option?: {
      label: string;
      multiplier?: number;
    }
  }> 
}) {
  let totalItemsProcessed = 0
  let totalItemsSkipped = 0
  let totalIngredientsDeducted = 0
  const skippedItems: string[] = []
  const errors: string[] = []

  for (const it of order.items) {
    // Validate required fields
    if (!it.menu_item_id || it.menu_item_id === 'undefined' || it.menu_item_id === 'null') {
      skippedItems.push(`Invalid menu_item_id: ${it.menu_item_id}`)
      totalItemsSkipped++
      continue
    }
    
    if (!it.quantity || it.quantity <= 0) {
      skippedItems.push(`Invalid quantity: ${it.quantity}`)
      totalItemsSkipped++
      continue
    }
    
    try {
      const recipe = await listRecipeForMenuItem(it.menu_item_id)
      
      if (!recipe || recipe.length === 0) {
        skippedItems.push(`No recipes for menu item: ${it.menu_item_id}`)
        totalItemsSkipped++
        continue
      }
      
      // Determine portion multiplier with improved detection
      let portionMultiplier = 1.0 // Default to full portion
      
      // Priority 1: Use explicit multiplier if provided
      if (it.selected_option?.multiplier !== undefined && it.selected_option?.multiplier !== null) {
        portionMultiplier = it.selected_option.multiplier
      } else if (it.selected_option?.label) {
        // Priority 2: Extract multiplier from label with better detection
        const label = it.selected_option.label.toLowerCase()
        
        // Check for "extra large" or "xl" first (most specific)
        if (label.includes('extra large') || label.includes('xl') || label.includes('extra')) {
          portionMultiplier = 2.0
        }
        // Check for "large" or "big"
        else if (label.includes('large') || label.includes('big')) {
          portionMultiplier = 1.5
        }
        // Check for "small" or "half"
        else if (label.includes('small') || label.includes('half')) {
          portionMultiplier = 0.5
        }
        // Check for "medium", "regular", or "full"
        else if (label.includes('medium') || label.includes('regular') || label.includes('full')) {
          portionMultiplier = 1.0
        }
      }
      
      for (const r of recipe) {
        // Use portion multiplier if available, otherwise use the recipe's portion_multiplier or default to 1.0
        const recipeMultiplier = r.portion_multiplier || 1.0
        const finalMultiplier = portionMultiplier * recipeMultiplier
        const requiredQty = r.quantity_required * finalMultiplier * it.quantity
        
        // Use direct SQL update since RPC might not be available
        const { data: currentItem, error: fetchError } = await supabaseAdmin
          .from('inventory_items')
          .select('quantity_available')
          .eq('item_id', r.ingredient_id)
          .eq('restaurant_id', order.restaurant_id)
          .eq('status', 'active')
          .single()

        if (fetchError || !currentItem) {
          errors.push(`Ingredient not found: ${r.ingredient_id}`)
          continue
        }

        const newQuantity = Number(currentItem.quantity_available) - requiredQty

        const { error: decError } = await supabaseAdmin
          .from('inventory_items')
          .update({
            quantity_available: newQuantity,
            last_updated: new Date().toISOString()
          })
          .eq('item_id', r.ingredient_id)
          .eq('restaurant_id', order.restaurant_id)
          .eq('status', 'active')
        
        if (decError) {
          errors.push(`Failed to deduct ${r.ingredient_id}: ${decError.message}`)
          continue
        }
        
        totalIngredientsDeducted++
        
        await logStockChange({
          item_id: r.ingredient_id,
          restaurant_id: order.restaurant_id,
          change_type: 'used',
          quantity_changed: requiredQty,
          reason: `Order deduction - ${it.selected_option?.label || 'Standard'} portion`
        })
      }
      
      totalItemsProcessed++
      
    } catch (error: any) {
      errors.push(`Error processing ${it.menu_item_id}: ${error.message}`)
      totalItemsSkipped++
    }
  }

  // Check for low stock after deduction and send email notification
  try {
    const { sendLowStockNotification } = await import('@/lib/email-service')
    
    // Get current low stock items - fetch all items first, then filter
    const { data: allItems } = await supabaseAdmin
      .from('inventory_items')
      .select('item_name, quantity_available, minimum_threshold, unit')
      .eq('restaurant_id', order.restaurant_id)
      .eq('status', 'active')

    // Filter for low stock items in JavaScript
    const lowStockItems = allItems?.filter(item => 
      Number(item.quantity_available) <= Number(item.minimum_threshold)
    ) || []

    if (lowStockItems && lowStockItems.length > 0) {
      // Get restaurant details
      const { data: restaurant } = await supabaseAdmin
        .from('restaurants')
        .select('name, email')
        .eq('id', order.restaurant_id)
        .single()

      if (restaurant?.email) {
        await sendLowStockNotification(restaurant.email, restaurant.name, lowStockItems)
      }
    }
  } catch (emailError) {
    // Don't throw error - email failure shouldn't break order processing
  }
}

export async function markMenuItemAvailability(menuItemId: string, isAvailable: boolean) {
  const { error } = await supabaseAdmin
    .from('menu_items')
    .update({ is_available: isAvailable })
    .eq('id', menuItemId)
  if (error) throw new Error(error.message)
}

// Suppliers
export async function listSuppliers(restaurantId: string) {
  const { data, error } = await supabaseAdmin.from('suppliers').select('*').eq('restaurant_id', restaurantId).order('name')
  if (error) throw new Error(error.message)
  return data as Supplier[]
}

export async function upsertSupplier(supplier: Partial<Supplier> & { restaurant_id: string; name: string }) {
  if (supplier.supplier_id) {
    const { data, error } = await supabaseAdmin
      .from('suppliers')
      .update({
        name: supplier.name,
        contact: supplier.contact,
        address: supplier.address,
        payment_terms: supplier.payment_terms,
        status: supplier.status || 'active'
      })
      .eq('supplier_id', supplier.supplier_id)
      .select()
      .single()
    if (error) throw new Error(error.message)
    return data as Supplier
  }
  const { data, error } = await supabaseAdmin.from('suppliers').insert({
    restaurant_id: supplier.restaurant_id,
    name: supplier.name,
    contact: supplier.contact || null,
    address: supplier.address || null,
    payment_terms: supplier.payment_terms || null,
    status: supplier.status || 'active'
  }).select().single()
  if (error) throw new Error(error.message)
  return data as Supplier
}

export async function deleteSupplier(supplierId: string, restaurantId: string) {
  const { error } = await supabaseAdmin.from('suppliers').delete().eq('supplier_id', supplierId).eq('restaurant_id', restaurantId)
  if (error) throw new Error(error.message)
  return true
}

// Reservations for kitchen workflow
export async function reserveStockForOrder(orderId: string, restaurantId: string, items: Array<{ menu_item_id: string; quantity: number }>) {
  for (const it of items) {
    const recipe = await listRecipeForMenuItem(it.menu_item_id)
    for (const r of recipe) {
      const qty = r.quantity_required * it.quantity
      const { error } = await supabaseAdmin.from('stock_reservations').insert({
        order_id: orderId,
        restaurant_id: restaurantId,
        item_id: r.ingredient_id,
        quantity_reserved: qty,
        status: 'reserved'
      })
      if (error) throw new Error(error.message)
    }
  }
}

export async function confirmReservation(orderId: string, restaurantId: string) {
  // Move reserved to confirmed by deducting inventory and marking logs
  const { data: reservations } = await supabaseAdmin
    .from('stock_reservations')
    .select('*')
    .eq('order_id', orderId)
    .eq('restaurant_id', restaurantId)
    .eq('status', 'reserved')
  for (const r of reservations || []) {
    // Get current quantity first
    const { data: currentItem } = await supabaseAdmin
      .from('inventory_items')
      .select('quantity_available')
      .eq('item_id', r.item_id)
      .eq('restaurant_id', restaurantId)
      .single()

    if (currentItem) {
      const newQuantity = Number(currentItem.quantity_available) - r.quantity_reserved
      await supabaseAdmin
        .from('inventory_items')
        .update({
          quantity_available: newQuantity,
          last_updated: new Date().toISOString()
        })
        .eq('item_id', r.item_id)
        .eq('restaurant_id', restaurantId)
    }
    
    await logStockChange({ item_id: r.item_id, restaurant_id: restaurantId, change_type: 'used', quantity_changed: r.quantity_reserved, reason: 'Order completed' })
  }
  await supabaseAdmin.from('stock_reservations').update({ status: 'confirmed', updated_at: new Date().toISOString() }).eq('order_id', orderId).eq('restaurant_id', restaurantId).eq('status', 'reserved')
}

export async function releaseReservation(orderId: string, restaurantId: string) {
  await supabaseAdmin.from('stock_reservations').update({ status: 'released', updated_at: new Date().toISOString() }).eq('order_id', orderId).eq('restaurant_id', restaurantId).eq('status', 'reserved')
}


