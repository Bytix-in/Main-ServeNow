import { NextRequest, NextResponse } from 'next/server'
import { createOrderWithValidation } from '@/lib/order-utils'
import { createClient } from '@supabase/supabase-js'

// Create Supabase client with service role for admin operations
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!

const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
})

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const {
      restaurant_id,
      customer_name,
      customer_phone,
      table_number,
      seat_number,
      customer_address,
      customer_note,
      order_type,
      payment_method,
      items,
      total_amount,
      subtotal,
      discount_amount,
      discount_code,
      offer_id
    } = body

    // Validate required fields
    if (!restaurant_id || !customer_name || !customer_phone || !items || items.length === 0) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    // Validate availability for each menu item before creating the order
    try {
      // Transform items for availability check
      const orderItems = (items || []).map((it: any) => ({
        menu_item_id: it.menu_item_id || it.menuItemId || it.id,
        quantity: it.quantity || 1,
        selected_option: it.selected_option || it.selectedOption
      }))
      
      // Check if any items have portion selections
      const hasPortions = orderItems.some((item: any) => item.selected_option?.label)
      
      if (hasPortions) {
        // Use enhanced inventory service with portion support
        const { enhancedInventoryService } = await import('@/lib/enhanced-inventory-service')
        const availability = await enhancedInventoryService.checkOrderAvailability(restaurant_id, orderItems)
        if (!availability.available) {
          const unavailableItems = availability.unavailableItems.map((item: any) => 
            `${item.portion || 'Item'}: ${item.missingIngredients.map((ing: any) => 
              `${ing.name} (need ${ing.required}, have ${ing.available} ${ing.unit})`
            ).join(', ')}`
          )
          return NextResponse.json(
            { error: `Items unavailable: ${unavailableItems.join('; ')}` },
            { status: 409 }
          )
        }
      } else {
        // Use legacy inventory service for backward compatibility
        const { improvedInventoryService } = await import('@/lib/improved-inventory-service')
        const availability = await improvedInventoryService.checkMenuItemsAvailability(restaurant_id, orderItems)
        if (!availability.available) {
          const shortageMessages = availability.shortages.map(s => `${s.ingredientName}: need ${s.required}, have ${s.available} ${s.unit}`)
          return NextResponse.json(
            { error: `Items unavailable due to insufficient inventory: ${shortageMessages.join(', ')}` },
            { status: 409 }
          )
        }
      }
    } catch (e) {
      console.warn('Availability check failed, proceeding:', e)
    }

    // No handling charge
    const handling_charge = 0

    // Create order using the existing utility function
    const orderResult = await createOrderWithValidation({
      restaurant_id,
      customer_name,
      customer_phone,
      table_number: order_type === 'dine_in' ? table_number : null,
      customer_address: order_type === 'online' ? customer_address : null,
      customer_note: customer_note || null,
      order_type,
      payment_method: payment_method || null,
      items,
      total_amount, // Use the total from frontend (already includes handling charge)
      subtotal,
      handling_charge,
      discount_amount: discount_amount || 0,
      discount_code: discount_code || null,
      offer_id: offer_id || null,
      status: 'pending',
      payment_status: 'pending' // Payment will be collected when order is completed
    })

    if (!orderResult.success) {
      return NextResponse.json(
        { error: orderResult.error || 'Failed to create order' },
        { status: 500 }
      )
    }

    const order = orderResult.order

    // Deduct inventory (best-effort)
    try {
      const mappedItems = (items || []).map((i: any) => ({
        menu_item_id: i.menu_item_id || i.menuItemId || i.id || i.dish_id, 
        quantity: i.quantity || 1,
        selected_option: i.selected_option || i.selectedOption
      }))
      
      // Use enhanced inventory service with portion support
      const { enhancedInventoryService } = await import('@/lib/enhanced-inventory-service')
      await enhancedInventoryService.deductInventoryForOrder(order.id, restaurant_id, mappedItems)
    } catch (e) {
      console.error('[INVENTORY] Deduction exception:', e)
      // Inventory deduction failed but order was created successfully
    }

    // Reserve seat if seat_number is provided (for dine-in orders)
    if (order_type === 'dine_in' && table_number && seat_number) {
      try {
        // First, get the table ID from table_number
        const { data: tableData, error: tableError } = await supabaseAdmin
          .from('restaurant_tables')
          .select('id')
          .eq('restaurant_id', restaurant_id)
          .eq('table_number', table_number)
          .single()

        if (tableError || !tableData) {
          console.error('[SEAT] Table not found:', tableError)
        } else {
          const tableId = tableData.id

          // Check if seat already exists
          const { data: existingSeat, error: seatCheckError } = await supabaseAdmin
            .from('table_seats')
            .select('id, status')
            .eq('table_id', tableId)
            .eq('seat_number', parseInt(seat_number))
            .maybeSingle()

          if (seatCheckError) {
            console.error('[SEAT] Error checking seat:', seatCheckError)
          } else if (existingSeat) {
            // Update existing seat
            const { error: updateError } = await supabaseAdmin
              .from('table_seats')
              .update({
                status: 'RESERVED',
                current_order_id: order.id,
                reserved_at: new Date().toISOString(),
                updated_at: new Date().toISOString()
              })
              .eq('id', existingSeat.id)

            if (updateError) {
              console.error('[SEAT] Error updating seat:', updateError)
            } else {
              console.log(`[SEAT] Reserved seat ${seat_number} for order ${order.id}`)
            }
          } else {
            // Create new seat reservation
            const { error: insertError } = await supabaseAdmin
              .from('table_seats')
              .insert({
                table_id: tableId,
                seat_number: parseInt(seat_number),
                status: 'RESERVED',
                current_order_id: order.id,
                reserved_at: new Date().toISOString()
              })

            if (insertError) {
              console.error('[SEAT] Error creating seat reservation:', insertError)
            } else {
              console.log(`[SEAT] Created seat reservation ${seat_number} for order ${order.id}`)
            }
          }

          // Update table status to PARTIALLY_OCCUPIED or RESERVED
          const { data: allSeats } = await supabaseAdmin
            .from('table_seats')
            .select('status')
            .eq('table_id', tableId)

          const { data: table } = await supabaseAdmin
            .from('restaurant_tables')
            .select('seating_capacity')
            .eq('id', tableId)
            .single()

          if (table && allSeats) {
            const reservedCount = allSeats.filter(s => s.status === 'RESERVED' || s.status === 'OCCUPIED').length
            const newStatus = reservedCount >= table.seating_capacity ? 'RESERVED' : 'PARTIALLY_OCCUPIED'

            await supabaseAdmin
              .from('restaurant_tables')
              .update({ status: newStatus })
              .eq('id', tableId)

            console.log(`[TABLE] Updated table status to ${newStatus}`)
          }
        }
      } catch (e) {
        console.error('[SEAT] Seat reservation exception:', e)
        // Seat reservation failed but order was created successfully
      }
    }

    return NextResponse.json({
      success: true,
      order_id: order.id,
      unique_order_id: order.unique_order_id,
      message: 'Cash order placed successfully!'
    })

  } catch (error) {
    console.error('Error in create-cash-order:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}