// POST /api/orders/with-seats - Create order with seat reservation
import { NextRequest, NextResponse } from 'next/server'
import { supabaseServer } from '@/lib/supabase-server'
import { reserveSeats, validateSeatAvailability } from '@/lib/seat-management'
import type { CreateOrderWithSeatsRequest } from '@/types/seat.types'

export async function POST(request: NextRequest) {
  try {
    const body: CreateOrderWithSeatsRequest = await request.json()

    const {
      restaurant_id,
      table_id,
      seats_required,
      seat_ids,
      waiter_id,
      items,
      customer_name,
      customer_phone,
      special_instructions
    } = body

    // Validate required fields
    if (!restaurant_id || !table_id || !seats_required || !items || items.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Missing required fields' },
        { status: 400 }
      )
    }

    // Validate seat availability
    const validation = await validateSeatAvailability(table_id, seats_required, seat_ids)
    
    if (!validation.valid) {
      return NextResponse.json(
        { success: false, error: validation.error },
        { status: 400 }
      )
    }

    // Calculate total amount
    let totalAmount = 0
    const orderItems = []

    for (const item of items) {
      // Get menu item price
      const { data: menuItem, error: menuError } = await supabaseServer
        .from('menu_items')
        .select('id, name, price')
        .eq('id', item.menu_item_id)
        .single()

      if (menuError || !menuItem) {
        return NextResponse.json(
          { success: false, error: `Menu item ${item.menu_item_id} not found` },
          { status: 404 }
        )
      }

      let itemPrice = menuItem.price
      let quantityOptionLabel = null

      // Check for quantity option
      if (item.quantity_option_id) {
        const { data: quantityOption, error: optionError } = await supabaseServer
          .from('quantity_options')
          .select('price, label')
          .eq('id', item.quantity_option_id)
          .single()

        if (!optionError && quantityOption) {
          itemPrice = quantityOption.price
          quantityOptionLabel = quantityOption.label
        }
      }

      const itemTotal = itemPrice * item.quantity
      totalAmount += itemTotal

      orderItems.push({
        dish_id: item.menu_item_id,
        dish_name: menuItem.name,
        quantity: item.quantity,
        quantity_option_id: item.quantity_option_id || null,
        quantity_option_label: quantityOptionLabel,
        price: itemPrice,
        total: itemTotal
      })
    }

    // Generate unique order ID (6 characters)
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
    let uniqueOrderId = ''
    for (let i = 0; i < 6; i++) {
      uniqueOrderId += chars.charAt(Math.floor(Math.random() * chars.length))
    }

    // Get table number for the order
    const { data: tableData } = await supabaseServer
      .from('restaurant_tables')
      .select('table_number')
      .eq('id', table_id)
      .single()

    // Get waiter name if waiter_id is provided
    let waiterName = null
    if (waiter_id) {
      const { data: waiterData } = await supabaseServer
        .from('waiter_accounts')
        .select('waiter_name')
        .eq('id', waiter_id)
        .single()
      waiterName = waiterData?.waiter_name || null
    }

    // Create order
    const { data: order, error: orderError } = await supabaseServer
      .from('orders')
      .insert({
        restaurant_id,
        table_id,
        table_number: tableData?.table_number || null,
        waiter_id: waiter_id || null,
        waiter_name: waiterName,
        unique_order_id: uniqueOrderId,
        customer_name: customer_name || null,
        customer_phone: customer_phone ? String(customer_phone).slice(0, 15) : null,
        customer_address: special_instructions || null,
        order_type: 'dine_in',
        items: orderItems,
        total_amount: totalAmount,
        subtotal: totalAmount,
        status: 'pending',
        payment_status: 'pending',
        payment_method: null,
        is_locked: false,
        seats_reserved: seats_required,
        order_source: waiter_id ? 'waiter' : 'user'
      })
      .select()
      .single()

    if (orderError || !order) {
      console.error('Error creating order:', orderError)
      return NextResponse.json(
        { success: false, error: 'Failed to create order' },
        { status: 500 }
      )
    }

    // Reserve seats
    const seatReservation = await reserveSeats(
      order.id,
      table_id,
      seats_required,
      seat_ids
    )

    if (!seatReservation.success) {
      // Rollback order creation
      await supabaseServer
        .from('orders')
        .delete()
        .eq('id', order.id)

      return NextResponse.json(
        { success: false, error: seatReservation.error || 'Failed to reserve seats' },
        { status: 400 }
      )
    }

    // Create edit log for initial order creation
    try {
      const { error: logError } = await supabaseServer
        .from('order_edit_logs')
        .insert({
          order_id: order.id,
          restaurant_id: restaurant_id,
          editor_name: waiterName || customer_name || 'Customer',
          edit_type: 'order_created',
          description: `Order created with ${orderItems.length} item${orderItems.length !== 1 ? 's' : ''}`,
          old_value: null,
          new_value: {
            items: orderItems,
            customer_name: customer_name,
            total_amount: totalAmount,
            order_type: 'dine_in'
          },
          timestamp: new Date().toISOString()
        })
      
      if (logError) {
        console.error('Failed to create order creation log:', logError)
      }
    } catch (logError) {
      console.error('Exception creating order creation log:', logError)
    }

    return NextResponse.json({
      success: true,
      order: {
        ...order,
        reserved_seats: seatReservation.seats
      }
    })
  } catch (error) {
    console.error('Error creating order with seats:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to create order' },
      { status: 500 }
    )
  }
}
