import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { autoRefreshToken: false, persistSession: false } }
)

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const restaurantId = searchParams.get('restaurant_id')
    const fromDate = searchParams.get('from_date')
    const toDate = searchParams.get('to_date')
    const itemFilter = searchParams.get('item_filter')

    if (!restaurantId) {
      return NextResponse.json({ error: 'restaurant_id is required' }, { status: 400 })
    }

    const history: any[] = []
    const errors: string[] = []

    // Try to get stock logs (legacy system)
    try {
      let stockQuery = supabaseAdmin
        .from('stock_logs')
        .select('*')
        .eq('restaurant_id', restaurantId)
        .order('timestamp', { ascending: false })
        .limit(500)

      if (fromDate) {
        stockQuery = stockQuery.gte('timestamp', `${fromDate}T00:00:00.000Z`)
      }
      if (toDate) {
        stockQuery = stockQuery.lte('timestamp', `${toDate}T23:59:59.999Z`)
      }

      const { data: stockLogs, error: stockError } = await stockQuery

      if (stockError) {
        errors.push(`Stock logs error: ${stockError.message}`)
      } else if (stockLogs && stockLogs.length > 0) {
        // Get inventory item names and prices
        const itemIds = [...new Set(stockLogs.map(log => log.item_id))]
        const { data: items } = await supabaseAdmin
          .from('inventory_items')
          .select('item_id, item_name, unit, unit_price')
          .in('item_id', itemIds)

        const itemMap = (items || []).reduce((acc, item) => {
          acc[item.item_id] = { 
            name: item.item_name, 
            unit: item.unit,
            unit_price: item.unit_price || 0
          }
          return acc
        }, {} as any)

        // Get order information
        const orderIds = [...new Set(stockLogs
          .filter(log => log.order_id)
          .map(log => log.order_id))]
        
        let orderMap: any = {}
        if (orderIds.length > 0) {
          const { data: orders } = await supabaseAdmin
            .from('orders')
            .select('id, unique_order_id, customer_name')
            .in('id', orderIds)

          orderMap = (orders || []).reduce((acc, order) => {
            acc[order.id] = order
            return acc
          }, {} as any)
        }

        for (const log of stockLogs) {
          const item = itemMap[log.item_id]
          const order = log.order_id ? orderMap[log.order_id] : null
          const quantityChanged = Math.abs(log.quantity_changed || 0)
          const unitPrice = item?.unit_price || 0
          const valueDeducted = quantityChanged * unitPrice

          history.push({
            log_id: log.log_id,
            item_id: log.item_id,
            item_name: item?.name || 'Unknown Item',
            unit: item?.unit || '',
            quantity_changed: quantityChanged,
            unit_price: unitPrice,
            value_deducted: valueDeducted,
            change_type: log.change_type || 'adjustment',
            reason: log.reason || 'Manual adjustment',
            timestamp: log.timestamp,
            order_id: order?.id,
            order_unique_id: order?.unique_order_id,
            customer_name: order?.customer_name
          })
        }
      }
    } catch (e: any) {
      errors.push(`Stock logs exception: ${e.message}`)
    }

    // Try to get enhanced deduction logs
    try {
      // First check if table exists
      const { data: deductionLogs, error: deductionError } = await supabaseAdmin
        .from('inventory_deduction_log')
        .select('*')
        .eq('restaurant_id', restaurantId)
        .order('created_at', { ascending: false })
        .limit(500)

      if (!deductionError && deductionLogs && deductionLogs.length > 0) {
        // Get details for each log
        const logIds = deductionLogs.map(log => log.id)
        const { data: details } = await supabaseAdmin
          .from('inventory_deduction_details')
          .select('*')
          .in('deduction_log_id', logIds)

        // Get ingredient names and prices
        const ingredientIds = [...new Set((details || []).map(d => d.ingredient_id))]
        const { data: ingredients } = await supabaseAdmin
          .from('inventory_items')
          .select('item_id, item_name, unit_price')
          .in('item_id', ingredientIds)

        const ingredientMap = (ingredients || []).reduce((acc, ing) => {
          acc[ing.item_id] = {
            name: ing.item_name,
            unit_price: ing.unit_price || 0
          }
          return acc
        }, {} as any)

        // Get order and menu item info
        const orderIds = [...new Set(deductionLogs.map(log => log.order_id))]
        const menuItemIds = [...new Set(deductionLogs.map(log => log.menu_item_id))]

        const { data: orders } = await supabaseAdmin
          .from('orders')
          .select('id, unique_order_id, customer_name')
          .in('id', orderIds)

        const { data: menuItems } = await supabaseAdmin
          .from('menu_items')
          .select('id, name')
          .in('id', menuItemIds)

        const orderMap = (orders || []).reduce((acc, o) => {
          acc[o.id] = o
          return acc
        }, {} as any)

        const menuItemMap = (menuItems || []).reduce((acc, m) => {
          acc[m.id] = m.name
          return acc
        }, {} as any)

        // Process each detail
        for (const detail of details || []) {
          const log = deductionLogs.find(l => l.id === detail.deduction_log_id)
          if (!log) continue

          const order = orderMap[log.order_id]
          const dishName = menuItemMap[log.menu_item_id]
          const ingredientInfo = ingredientMap[detail.ingredient_id]
          const unitPrice = ingredientInfo?.unit_price || 0
          const valueDeducted = detail.quantity_deducted * unitPrice

          history.push({
            log_id: detail.id,
            item_id: detail.ingredient_id,
            item_name: ingredientInfo?.name || 'Unknown Item',
            unit: detail.unit,
            quantity_changed: detail.quantity_deducted,
            unit_price: unitPrice,
            value_deducted: valueDeducted,
            change_type: 'used',
            reason: `Order deduction - Order #${order?.unique_order_id || 'N/A'}`,
            timestamp: detail.created_at,
            order_id: log.order_id,
            order_unique_id: order?.unique_order_id,
            customer_name: order?.customer_name,
            dish_name: dishName,
            portion_info: log.portion_label
          })
        }
      }
    } catch (e: any) {
      // Enhanced tables might not exist yet, that's okay
      errors.push(`Enhanced logs: ${e.message}`)
    }

    // Sort by timestamp descending
    history.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())

    // Apply item filter if specified
    let filteredHistory = history
    if (itemFilter) {
      const filterLower = itemFilter.toLowerCase()
      filteredHistory = history.filter(h => 
        h.item_name?.toLowerCase().includes(filterLower) ||
        h.dish_name?.toLowerCase().includes(filterLower)
      )
    }

    return NextResponse.json({ 
      success: true, 
      history: filteredHistory
    })

  } catch (error: any) {
    // Error fetching inventory history
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to fetch inventory history' },
      { status: 500 }
    )
  }
}
