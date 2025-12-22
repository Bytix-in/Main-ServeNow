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

    // Get enhanced deduction logs (primary source for order deductions)
    try {
      let deductionQuery = supabaseAdmin
        .from('inventory_deduction_log')
        .select('*')
        .eq('restaurant_id', restaurantId)
        .order('created_at', { ascending: false })
        .limit(1000)

      if (fromDate) {
        deductionQuery = deductionQuery.gte('created_at', `${fromDate}T00:00:00.000Z`)
      }
      if (toDate) {
        deductionQuery = deductionQuery.lte('created_at', `${toDate}T23:59:59.999Z`)
      }

      const { data: deductionLogs, error: deductionError } = await deductionQuery

      console.log('📊 Enhanced deduction logs query result:', {
        count: deductionLogs?.length || 0,
        error: deductionError?.message,
        sample: deductionLogs?.[0]
      })

      if (deductionLogs && deductionLogs.length > 0) {
        // Get deduction details
        const logIds = deductionLogs.map(log => log.id)
        const { data: details, error: detailsError } = await supabaseAdmin
          .from('inventory_deduction_details')
          .select('*')
          .in('deduction_log_id', logIds)

        console.log('📊 Deduction details query result:', {
          logIds: logIds.length,
          detailsCount: details?.length || 0,
          error: detailsError?.message,
          sample: details?.[0]
        })

        // Get ingredient info
        const ingredientIds = [...new Set((details || []).map(d => d.ingredient_id))]
        const { data: ingredients } = await supabaseAdmin
          .from('inventory_items')
          .select('item_id, item_name, unit, unit_price')
          .in('item_id', ingredientIds)

        const ingredientMap = (ingredients || []).reduce((acc, ing) => {
          acc[ing.item_id] = ing
          return acc
        }, {} as any)

        // Get order info
        const orderIds = [...new Set(deductionLogs.map(log => log.order_id).filter(Boolean))]
        const { data: orders } = await supabaseAdmin
          .from('orders')
          .select('id, unique_order_id, customer_name')
          .in('id', orderIds)

        const orderMap = (orders || []).reduce((acc, o) => {
          acc[o.id] = o
          return acc
        }, {} as any)

        // Get menu item info
        const menuItemIds = [...new Set(deductionLogs.map(log => log.menu_item_id).filter(Boolean))]
        const { data: menuItems } = menuItemIds.length > 0 ? await supabaseAdmin
          .from('menu_items')
          .select('id, name')
          .in('id', menuItemIds) : { data: [] }

        const menuItemMap = (menuItems || []).reduce((acc, m) => {
          acc[m.id] = m.name
          return acc
        }, {} as any)

        // Process each detail
        for (const detail of details || []) {
          const log = deductionLogs.find(l => l.id === detail.deduction_log_id)
          if (!log) {
            continue
          }

          const order = orderMap[log.order_id]
          const dishName = menuItemMap[log.menu_item_id]
          const ingredient = ingredientMap[detail.ingredient_id]
          const unitPrice = ingredient?.unit_price || 0
          const valueDeducted = detail.quantity_deducted * unitPrice

          history.push({
            id: detail.id,
            timestamp: detail.created_at,
            item_id: detail.ingredient_id,
            item_name: ingredient?.item_name || 'Unknown Item',
            unit: detail.unit,
            change_type: 'used',
            quantity_changed: detail.quantity_deducted,
            unit_price: unitPrice,
            value_changed: valueDeducted,
            order_id: log.order_id,
            order_unique_id: order?.unique_order_id,
            customer_name: order?.customer_name,
            dish_name: dishName,
            portion_size: log.portion_label,
            quantity_ordered: log.quantity_ordered,
            reason: `Order #${order?.unique_order_id || 'N/A'}`,
            source: 'enhanced'
          })
        }

        console.log('📊 Enhanced history entries added:', history.filter(h => h.source === 'enhanced').length)
      }
    } catch (e: any) {
      console.error('❌ Enhanced logs error:', e.message)
      // Enhanced logs error, continue with other sources
    }

    // Get stock logs (for manual adjustments, purchases, wastage)
    try {
      let stockQuery = supabaseAdmin
        .from('stock_logs')
        .select('*')
        .eq('restaurant_id', restaurantId)
        .order('timestamp', { ascending: false })
        .limit(1000)

      if (fromDate) {
        stockQuery = stockQuery.gte('timestamp', `${fromDate}T00:00:00.000Z`)
      }
      if (toDate) {
        stockQuery = stockQuery.lte('timestamp', `${toDate}T23:59:59.999Z`)
      }

      const { data: stockLogs, error: stockLogsError } = await stockQuery

      console.log('📊 Stock logs query result:', {
        count: stockLogs?.length || 0,
        error: stockLogsError?.message,
        sample: stockLogs?.[0]
      })

      if (stockLogs && stockLogs.length > 0) {
        // Get inventory item info
        const itemIds = [...new Set(stockLogs.map(log => log.item_id))]
        const { data: items } = await supabaseAdmin
          .from('inventory_items')
          .select('item_id, item_name, unit, unit_price')
          .in('item_id', itemIds)

        const itemMap = (items || []).reduce((acc, item) => {
          acc[item.item_id] = item
          return acc
        }, {} as any)

        // Get order info for stock logs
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
          const valueChanged = quantityChanged * unitPrice

          // Skip if this is an auto-generated order deduction (already handled by enhanced logs)
          // Check for various patterns:
          // 1. [AUTO] prefix (new format)
          // 2. "Order" followed by UUID pattern (old format)
          // 3. "Order deduction" text (legacy format)
          const isAutoGenerated = log.reason && (
            log.reason.startsWith('[AUTO]') || 
            log.reason.includes('Order deduction') ||
            (log.reason.includes('Order') && /[0-9a-f]{8}/.test(log.reason))
          )
          
          if (log.change_type === 'used' && isAutoGenerated) {
            console.log('⏭️ Skipping auto-generated stock log:', log.reason?.substring(0, 50))
            continue
          }

          history.push({
            id: log.log_id,
            timestamp: log.timestamp,
            item_id: log.item_id,
            item_name: item?.item_name || 'Unknown Item',
            unit: item?.unit || '',
            change_type: log.change_type || 'adjustment',
            quantity_changed: quantityChanged,
            unit_price: unitPrice,
            value_changed: valueChanged,
            order_id: order?.id,
            order_unique_id: order?.unique_order_id,
            customer_name: order?.customer_name,
            dish_name: null,
            portion_size: null,
            quantity_ordered: null,
            reason: log.reason || 'Manual adjustment',
            source: 'stock_log'
          })
        }

        console.log('📊 Stock log entries added:', history.filter(h => h.source === 'stock_log').length)
      }
    } catch (e: any) {
      console.error('❌ Stock logs error:', e.message)
      // Stock logs error, continue
    }

    // Get FIFO consumption logs (if enabled)
    const useFIFO = process.env.NEXT_PUBLIC_USE_FIFO_INVENTORY === 'true'
    if (useFIFO) {
      try {
        let consumptionQuery = supabaseAdmin
          .from('inventory_consumption')
          .select('*')
          .eq('restaurant_id', restaurantId)
          .order('consumption_date', { ascending: false })
          .limit(1000)

        if (fromDate) {
          consumptionQuery = consumptionQuery.gte('consumption_date', `${fromDate}T00:00:00.000Z`)
        }
        if (toDate) {
          consumptionQuery = consumptionQuery.lte('consumption_date', `${toDate}T23:59:59.999Z`)
        }

        const { data: consumptionLogs } = await consumptionQuery

        if (consumptionLogs && consumptionLogs.length > 0) {
          // Get inventory item info
          const itemIds = [...new Set(consumptionLogs.map(log => log.item_id))]
          const { data: items } = await supabaseAdmin
            .from('inventory_items')
            .select('item_id, item_name, unit')
            .in('item_id', itemIds)

          const itemMap = (items || []).reduce((acc, item) => {
            acc[item.item_id] = item
            return acc
          }, {} as any)

          // Get order info
          const orderIds = [...new Set(consumptionLogs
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

          // Get dish info
          const dishIds = [...new Set(consumptionLogs
            .filter(log => log.dish_id)
            .map(log => log.dish_id))]
          
          let dishMap: any = {}
          if (dishIds.length > 0) {
            const { data: dishes } = await supabaseAdmin
              .from('menu_items')
              .select('id, name')
              .in('id', dishIds)

            dishMap = (dishes || []).reduce((acc, dish) => {
              acc[dish.id] = dish.name
              return acc
            }, {} as any)
          }

          for (const log of consumptionLogs) {
            const item = itemMap[log.item_id]
            const order = log.order_id ? orderMap[log.order_id] : null
            const dish = log.dish_id ? dishMap[log.dish_id] : null

            // Skip if already handled by enhanced logs
            if (log.consumption_type === 'order' && log.order_id) {
              continue
            }

            history.push({
              id: log.id,
              timestamp: log.consumption_date,
              item_id: log.item_id,
              item_name: item?.item_name || 'Unknown Item',
              unit: item?.unit || '',
              change_type: log.consumption_type === 'order' ? 'used' : log.consumption_type || 'used',
              quantity_changed: Number(log.quantity_consumed),
              unit_price: Number(log.cost_per_unit),
              value_changed: Number(log.total_cost),
              order_id: order?.id,
              order_unique_id: order?.unique_order_id,
              customer_name: order?.customer_name,
              dish_name: dish,
              portion_size: null,
              quantity_ordered: null,
              reason: order ? `Order #${order.unique_order_id}` : 'FIFO consumption',
              source: 'fifo'
            })
          }
        }
      } catch (e: any) {
        // FIFO logs error, continue
      }
    }

    // Sort by timestamp descending
    history.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())

    console.log('📊 Final history summary:', {
      total: history.length,
      enhanced: history.filter(h => h.source === 'enhanced').length,
      stock_log: history.filter(h => h.source === 'stock_log').length,
      fifo: history.filter(h => h.source === 'fifo').length
    })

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
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to fetch inventory history' },
      { status: 500 }
    )
  }
}
