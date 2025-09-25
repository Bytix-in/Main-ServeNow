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

    // First, try to get stock logs without joins to see if they exist
    const { data: basicLogs, error: basicError } = await supabaseAdmin
      .from('stock_logs')
      .select('*')
      .eq('restaurant_id', restaurantId)
      .order('timestamp', { ascending: false })
      .limit(10)

    // Basic stock logs check completed

    // Build the query for stock logs with joins
    let query = supabaseAdmin
      .from('stock_logs')
      .select(`
        log_id,
        item_id,
        quantity_changed,
        change_type,
        reason,
        timestamp,
        inventory_items(
          item_name,
          unit
        )
      `)
      .eq('restaurant_id', restaurantId)
      .order('timestamp', { ascending: false })

    // Add date filters
    if (fromDate) {
      query = query.gte('timestamp', `${fromDate}T00:00:00.000Z`)
    }
    if (toDate) {
      query = query.lte('timestamp', `${toDate}T23:59:59.999Z`)
    }

    // Add item filter
    if (itemFilter) {
      query = query.ilike('inventory_items.item_name', `%${itemFilter}%`)
    }

    const { data: stockLogs, error: logsError } = await query

    // Inventory history query completed

    if (logsError) {
      // Stock logs query error
      
      // Fallback: try without joins if the join failed
      const { data: fallbackLogs, error: fallbackError } = await supabaseAdmin
        .from('stock_logs')
        .select('*')
        .eq('restaurant_id', restaurantId)
        .order('timestamp', { ascending: false })
        .limit(100)

      if (fallbackError) {
        throw new Error(fallbackError.message)
      }

      // Manually get inventory item names
      const itemIds = [...new Set(fallbackLogs?.map(log => log.item_id) || [])]
      const { data: inventoryItems } = await supabaseAdmin
        .from('inventory_items')
        .select('item_id, item_name, unit')
        .in('item_id', itemIds)

      const itemMap = (inventoryItems || []).reduce((acc, item) => {
        acc[item.item_id] = { item_name: item.item_name, unit: item.unit }
        return acc
      }, {} as any)

      // Map the fallback logs
      const mappedLogs = fallbackLogs?.map(log => ({
        ...log,
        inventory_items: itemMap[log.item_id] || { item_name: 'Unknown Item', unit: '' }
      })) || []

      return NextResponse.json({ 
        success: true, 
        history: mappedLogs.map(log => ({
          log_id: log.log_id,
          item_id: log.item_id,
          item_name: log.inventory_items.item_name,
          unit: log.inventory_items.unit,
          quantity_changed: log.quantity_changed,
          change_type: log.change_type,
          reason: log.reason,
          timestamp: log.timestamp
        }))
      })
    }

    // Get order information for used items
    const usedLogs = stockLogs?.filter(log => log.change_type === 'used') || []
    const orderIds = [...new Set(usedLogs.map(log => {
      // Extract order ID from reason if it contains order information
      const orderMatch = log.reason?.match(/Order #(\w+)/i)
      return orderMatch ? orderMatch[1] : null
    }).filter(Boolean))]

    let orderDetails: any = {}
    if (orderIds.length > 0) {
      const { data: orders, error: ordersError } = await supabaseAdmin
        .from('orders')
        .select(`
          id,
          unique_order_id,
          customer_name,
          items
        `)
        .in('unique_order_id', orderIds)

      if (!ordersError && orders) {
        orderDetails = orders.reduce((acc, order) => {
          acc[order.unique_order_id] = {
            order_id: order.id,
            unique_order_id: order.unique_order_id,
            customer_name: order.customer_name,
            items: order.items
          }
          return acc
        }, {} as any)
      }
    }

    // Enhance the logs with order information and dish details
    const enhancedLogs = stockLogs?.map(log => {
      const enhanced: any = {
        log_id: log.log_id,
        item_id: log.item_id,
        item_name: log.inventory_items.item_name,
        unit: log.inventory_items.unit,
        quantity_changed: log.quantity_changed,
        change_type: log.change_type,
        reason: log.reason,
        timestamp: log.timestamp
      }

      // Add order details for used items
      if (log.change_type === 'used') {
        const orderMatch = log.reason?.match(/Order #(\w+)/i)
        if (orderMatch) {
          const orderId = orderMatch[1]
          const order = orderDetails[orderId]
          if (order) {
            enhanced.order_id = order.order_id
            enhanced.order_unique_id = order.unique_order_id
            enhanced.customer_name = order.customer_name

            // Try to find the dish name from the order items
            if (order.items && Array.isArray(order.items)) {
              const item = order.items.find((item: any) => 
                item.menu_item_id === log.item_id || 
                item.name?.toLowerCase().includes(log.inventory_items.item_name.toLowerCase())
              )
              if (item) {
                enhanced.dish_name = item.name || item.dish_name
                if (item.selected_option?.label) {
                  enhanced.portion_info = item.selected_option.label
                }
              }
            }
          }
        }
      }

      return enhanced
    }) || []

    return NextResponse.json({ 
      success: true, 
      history: enhancedLogs 
    })

  } catch (error: any) {
    // Error fetching inventory history
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to fetch inventory history' },
      { status: 500 }
    )
  }
}
