/**
 * Batch-Based Inventory System with FIFO Logic
 * Integrates with existing inventory system
 */

import { supabaseServer } from './supabase-server'

// ============================================================================
// TYPES
// ============================================================================

export interface BatchInfo {
  id: string
  item_id: string
  quantity_purchased: number
  quantity_remaining: number
  purchase_price_per_unit: number
  purchase_date: Date
  batch_number?: string
  notes?: string
  status?: string
  is_exhausted?: boolean
}

export interface ConsumptionRecord {
  batch_id: string
  quantity_consumed: number
  cost_per_unit: number
  total_cost: number
}

export interface FIFOConsumptionResult {
  success: boolean
  consumptions: ConsumptionRecord[]
  total_cost: number
  total_quantity_consumed: number
  error?: string
}

export interface BatchPurchase {
  item_id: string
  restaurant_id: string
  quantity_purchased: number
  purchase_price_per_unit: number
  purchase_date: Date
  supplier_id?: string
  supplier_name?: string
  invoice_number?: string
  batch_number?: string
  notes?: string
}

export interface MonthlyReport {
  item_name: string
  unit: string
  opening_stock: number
  closing_stock: number
  total_purchased: number
  total_purchase_value: number
  average_purchase_price: number
  total_consumed: number
  total_consumption_cost: number
  number_of_purchases: number
  batches: Array<{
    date: Date
    quantity: number
    price: number
    value: number
    supplier?: string
  }>
}

// ============================================================================
// FIFO CONSUMPTION LOGIC
// ============================================================================

/**
 * Consume inventory using FIFO (First-In, First-Out) logic
 * Automatically deducts from oldest batches first
 */
export async function consumeInventoryFIFO(
  itemId: string,
  quantityToConsume: number,
  restaurantId: string,
  orderId?: string,
  dishId?: string,
  consumptionType: 'order' | 'wastage' | 'adjustment' | 'sample' = 'order'
): Promise<FIFOConsumptionResult> {
  
  if (quantityToConsume <= 0) {
    return {
      success: false,
      consumptions: [],
      total_cost: 0,
      total_quantity_consumed: 0,
      error: 'Quantity must be greater than 0'
    }
  }

  // Step 1: Get all available batches ordered by purchase date (FIFO)
  const { data: batches, error: batchError } = await supabaseServer
    .from('inventory_batches')
    .select('id, item_id, quantity_remaining, purchase_price_per_unit, purchase_date, batch_number')
    .eq('item_id', itemId)
    .eq('restaurant_id', restaurantId)
    .eq('is_exhausted', false)
    .gt('quantity_remaining', 0)
    .order('purchase_date', { ascending: true }) // FIFO: oldest first
    .order('created_at', { ascending: true }) // Tie-breaker

  if (batchError || !batches || batches.length === 0) {
    return {
      success: false,
      consumptions: [],
      total_cost: 0,
      total_quantity_consumed: 0,
      error: 'No stock available in batches'
    }
  }

  // Step 2: Calculate total available stock
  const totalAvailable = batches.reduce((sum, b) => sum + Number(b.quantity_remaining), 0)
  
  if (totalAvailable < quantityToConsume) {
    return {
      success: false,
      consumptions: [],
      total_cost: 0,
      total_quantity_consumed: 0,
      error: `Insufficient stock. Available: ${totalAvailable}, Required: ${quantityToConsume}`
    }
  }

  // Step 3: Consume from batches using FIFO
  let remainingToConsume = quantityToConsume
  const consumptions: ConsumptionRecord[] = []
  let totalCost = 0

  for (const batch of batches) {
    if (remainingToConsume <= 0) break

    // Determine how much to consume from this batch
    const consumeFromBatch = Math.min(remainingToConsume, Number(batch.quantity_remaining))
    const batchCost = consumeFromBatch * Number(batch.purchase_price_per_unit)

    consumptions.push({
      batch_id: batch.id,
      quantity_consumed: consumeFromBatch,
      cost_per_unit: Number(batch.purchase_price_per_unit),
      total_cost: batchCost
    })

    totalCost += batchCost
    remainingToConsume -= consumeFromBatch
  }

  // Step 4: Record consumptions in database (transaction-like approach)
  try {
    for (const consumption of consumptions) {
      // Insert consumption record
      const { error: insertError } = await supabaseServer
        .from('inventory_consumption')
        .insert({
          batch_id: consumption.batch_id,
          item_id: itemId,
          restaurant_id: restaurantId,
          order_id: orderId,
          dish_id: dishId,
          quantity_consumed: consumption.quantity_consumed,
          cost_per_unit: consumption.cost_per_unit,
          total_cost: consumption.total_cost,
          consumption_type: consumptionType
        })

      if (insertError) {
        throw new Error(`Failed to record consumption: ${insertError.message}`)
      }

      // Get current batch quantity
      const { data: batch, error: fetchError } = await supabaseServer
        .from('inventory_batches')
        .select('quantity_remaining')
        .eq('id', consumption.batch_id)
        .single()

      if (fetchError || !batch) {
        throw new Error(`Failed to fetch batch: ${fetchError?.message}`)
      }

      // Calculate new remaining quantity
      const newRemaining = Number(batch.quantity_remaining) - consumption.quantity_consumed

      // Update batch remaining quantity
      const { error: updateError } = await supabaseServer
        .from('inventory_batches')
        .update({
          quantity_remaining: newRemaining,
          is_exhausted: newRemaining <= 0,
          updated_at: new Date().toISOString()
        })
        .eq('id', consumption.batch_id)

      if (updateError) {
        throw new Error(`Failed to update batch: ${updateError.message}`)
      }
    }

    // Step 5: Sync inventory_items quantity with batch totals
    await syncInventoryQuantity(itemId)

    return {
      success: true,
      consumptions,
      total_cost: totalCost,
      total_quantity_consumed: quantityToConsume
    }
  } catch (error) {
    console.error('FIFO consumption error:', error)
    return {
      success: false,
      consumptions: [],
      total_cost: 0,
      total_quantity_consumed: 0,
      error: error instanceof Error ? error.message : 'Failed to record consumption'
    }
  }
}

// ============================================================================
// BATCH MANAGEMENT
// ============================================================================

/**
 * Add new stock batch (Purchase)
 */
export async function addStockBatch(
  purchase: BatchPurchase
): Promise<{ success: boolean; batchId?: string; error?: string }> {
  
  if (purchase.quantity_purchased <= 0) {
    return { success: false, error: 'Quantity must be greater than 0' }
  }

  if (purchase.purchase_price_per_unit < 0) {
    return { success: false, error: 'Price cannot be negative' }
  }

  const totalValue = purchase.quantity_purchased * purchase.purchase_price_per_unit
  
  const { data, error } = await supabaseServer
    .from('inventory_batches')
    .insert({
      item_id: purchase.item_id,
      restaurant_id: purchase.restaurant_id,
      quantity_purchased: purchase.quantity_purchased,
      quantity_remaining: purchase.quantity_purchased,
      purchase_price_per_unit: purchase.purchase_price_per_unit,
      total_purchase_value: totalValue,
      purchase_date: purchase.purchase_date.toISOString(),
      supplier_id: purchase.supplier_id,
      supplier_name: purchase.supplier_name,
      invoice_number: purchase.invoice_number,
      batch_number: purchase.batch_number,
      notes: purchase.notes,
      is_exhausted: false
    })
    .select('id')
    .single()

  if (error) {
    return { success: false, error: error.message }
  }

  // Sync inventory_items quantity
  await syncInventoryQuantity(purchase.item_id)

  return { success: true, batchId: data.id }
}

/**
 * Get current stock level (sum of all active batches)
 */
export async function getCurrentBatchStock(itemId: string): Promise<number> {
  const { data } = await supabaseServer
    .from('inventory_batches')
    .select('quantity_remaining')
    .eq('item_id', itemId)
    .eq('is_exhausted', false)

  if (!data) return 0
  
  return data.reduce((sum, batch) => sum + Number(batch.quantity_remaining), 0)
}

/**
 * Get weighted average cost of current stock
 */
export async function getWeightedAverageCost(itemId: string): Promise<number> {
  const { data } = await supabaseServer
    .from('inventory_batches')
    .select('quantity_remaining, purchase_price_per_unit')
    .eq('item_id', itemId)
    .eq('is_exhausted', false)
    .gt('quantity_remaining', 0)

  if (!data || data.length === 0) return 0

  const totalValue = data.reduce(
    (sum, b) => sum + (Number(b.quantity_remaining) * Number(b.purchase_price_per_unit)), 
    0
  )
  const totalQuantity = data.reduce((sum, b) => sum + Number(b.quantity_remaining), 0)

  return totalQuantity > 0 ? totalValue / totalQuantity : 0
}

/**
 * Get all batches for an item (both active and exhausted)
 */
export async function getActiveBatches(itemId: string): Promise<BatchInfo[]> {
  const { data, error } = await supabaseServer
    .from('inventory_batches')
    .select('*')
    .eq('item_id', itemId)
    // Removed filters to show all batches including exhausted ones
    .order('purchase_date', { ascending: true })
    .order('created_at', { ascending: true }) // Tie-breaker for same purchase date

  if (error || !data) return []

  return data.map(b => ({
    id: b.id,
    item_id: b.item_id,
    quantity_purchased: Number(b.quantity_purchased),
    quantity_remaining: Number(b.quantity_remaining),
    purchase_price_per_unit: Number(b.purchase_price_per_unit),
    purchase_date: new Date(b.purchase_date),
    batch_number: b.batch_number,
    notes: b.notes,
    status: b.status || (Number(b.quantity_remaining) > 0 ? 'active' : 'exhausted'),
    is_exhausted: b.is_exhausted || Number(b.quantity_remaining) === 0
  }))
}

/**
 * Sync inventory_items quantity with batch totals
 */
export async function syncInventoryQuantity(itemId: string): Promise<void> {
  const batchTotal = await getCurrentBatchStock(itemId)
  
  await supabaseServer
    .from('inventory_items')
    .update({
      quantity_available: batchTotal,
      last_updated: new Date().toISOString()
    })
    .eq('item_id', itemId)
}

// ============================================================================
// MONTHLY REPORTING
// ============================================================================

/**
 * Calculate monthly average purchase price
 */
export async function calculateMonthlyAverage(
  restaurantId: string,
  itemId: string,
  month: number,
  year: number
): Promise<number> {
  
  const startDate = new Date(year, month - 1, 1)
  const endDate = new Date(year, month, 0, 23, 59, 59)

  const { data: purchases } = await supabaseServer
    .from('inventory_batches')
    .select('quantity_purchased, purchase_price_per_unit, total_purchase_value')
    .eq('restaurant_id', restaurantId)
    .eq('item_id', itemId)
    .gte('purchase_date', startDate.toISOString())
    .lte('purchase_date', endDate.toISOString())

  if (!purchases || purchases.length === 0) return 0

  const totalQuantity = purchases.reduce((sum, p) => sum + Number(p.quantity_purchased), 0)
  const totalValue = purchases.reduce((sum, p) => sum + Number(p.total_purchase_value), 0)

  return totalQuantity > 0 ? totalValue / totalQuantity : 0
}

/**
 * Generate comprehensive monthly report
 */
export async function generateMonthlyReport(
  restaurantId: string,
  itemId: string,
  month: number,
  year: number
): Promise<MonthlyReport> {
  
  const startDate = new Date(year, month - 1, 1)
  const endDate = new Date(year, month, 0, 23, 59, 59)
  const prevMonthEnd = new Date(year, month - 1, 0, 23, 59, 59)

  // Get item details
  const { data: item } = await supabaseServer
    .from('inventory_items')
    .select('item_name, unit')
    .eq('item_id', itemId)
    .single()

  // Opening stock (stock at end of previous month)
  const { data: openingBatches } = await supabaseServer
    .from('inventory_batches')
    .select('quantity_remaining')
    .eq('restaurant_id', restaurantId)
    .eq('item_id', itemId)
    .lte('purchase_date', prevMonthEnd.toISOString())
    .eq('is_exhausted', false)

  const openingStock = openingBatches?.reduce((sum, b) => sum + Number(b.quantity_remaining), 0) || 0

  // Purchases in month
  const { data: purchases } = await supabaseServer
    .from('inventory_batches')
    .select('*')
    .eq('restaurant_id', restaurantId)
    .eq('item_id', itemId)
    .gte('purchase_date', startDate.toISOString())
    .lte('purchase_date', endDate.toISOString())
    .order('purchase_date', { ascending: true })

  const totalPurchased = purchases?.reduce((sum, p) => sum + Number(p.quantity_purchased), 0) || 0
  const totalPurchaseValue = purchases?.reduce((sum, p) => sum + Number(p.total_purchase_value), 0) || 0
  const averagePurchasePrice = totalPurchased > 0 ? totalPurchaseValue / totalPurchased : 0

  // Consumption in month
  const { data: consumptions } = await supabaseServer
    .from('inventory_consumption')
    .select('quantity_consumed, total_cost')
    .eq('restaurant_id', restaurantId)
    .eq('item_id', itemId)
    .gte('consumption_date', startDate.toISOString())
    .lte('consumption_date', endDate.toISOString())

  const totalConsumed = consumptions?.reduce((sum, c) => sum + Number(c.quantity_consumed), 0) || 0
  const totalConsumptionCost = consumptions?.reduce((sum, c) => sum + Number(c.total_cost), 0) || 0

  // Closing stock
  const closingStock = openingStock + totalPurchased - totalConsumed

  return {
    item_name: item?.item_name || '',
    unit: item?.unit || '',
    opening_stock: openingStock,
    closing_stock: closingStock,
    total_purchased: totalPurchased,
    total_purchase_value: totalPurchaseValue,
    average_purchase_price: averagePurchasePrice,
    total_consumed: totalConsumed,
    total_consumption_cost: totalConsumptionCost,
    number_of_purchases: purchases?.length || 0,
    batches: purchases?.map(p => ({
      date: new Date(p.purchase_date),
      quantity: Number(p.quantity_purchased),
      price: Number(p.purchase_price_per_unit),
      value: Number(p.total_purchase_value),
      supplier: p.supplier_name
    })) || []
  }
}

/**
 * Update monthly summary (run at month end or on-demand)
 */
export async function updateMonthlySummary(
  restaurantId: string,
  itemId: string,
  month: number,
  year: number
): Promise<void> {
  
  const report = await generateMonthlyReport(restaurantId, itemId, month, year)

  await supabaseServer
    .from('inventory_monthly_summary')
    .upsert({
      restaurant_id: restaurantId,
      item_id: itemId,
      month,
      year,
      opening_stock: report.opening_stock,
      closing_stock: report.closing_stock,
      total_quantity_purchased: report.total_purchased,
      total_purchase_value: report.total_purchase_value,
      average_purchase_price: report.average_purchase_price,
      total_quantity_consumed: report.total_consumed,
      total_consumption_cost: report.total_consumption_cost,
      number_of_purchases: report.number_of_purchases,
      updated_at: new Date().toISOString()
    })
}

// ============================================================================
// VALIDATION & HELPERS
// ============================================================================

/**
 * Validate stock before consumption
 */
export async function validateStockBeforeConsumption(
  itemId: string,
  requiredQuantity: number
): Promise<{ valid: boolean; available: number; error?: string }> {
  const available = await getCurrentBatchStock(itemId)
  
  return {
    valid: available >= requiredQuantity,
    available,
    error: available < requiredQuantity 
      ? `Insufficient stock. Available: ${available}, Required: ${requiredQuantity}`
      : undefined
  }
}

/**
 * Get consumption history for an item
 */
export async function getConsumptionHistory(
  itemId: string,
  startDate?: Date,
  endDate?: Date,
  limit: number = 100
): Promise<any[]> {
  let query = supabaseServer
    .from('inventory_consumption')
    .select('*')
    .eq('item_id', itemId)
    .order('consumption_date', { ascending: false })
    .limit(limit)

  if (startDate) {
    query = query.gte('consumption_date', startDate.toISOString())
  }

  if (endDate) {
    query = query.lte('consumption_date', endDate.toISOString())
  }

  const { data } = await query
  return data || []
}
