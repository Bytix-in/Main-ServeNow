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
    // Session validation for customer orders
    const sessionType = request.cookies.get('session_type')?.value
    if (sessionType && sessionType !== 'customer') {
      console.warn('🚫 Invalid session type for customer order:', sessionType)
      
      // Clear incompatible session and allow order to proceed
      const response = NextResponse.json({
        success: false,
        error: 'Session conflict detected. Please refresh the page and try again.',
        code: 'SESSION_CONFLICT'
      }, { status: 409 })
      
      // Clear the incompatible session
      response.cookies.delete('session_type')
      response.cookies.delete('supabase-auth-token')
      response.cookies.delete('sb-access-token')
      response.cookies.delete('sb-refresh-token')
      
      return response
    }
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
      console.warn('Inventory availability check failed, proceeding with order:', e instanceof Error ? e.message : e)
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
      payment_status: 'pending', // Payment will be collected when order is completed
      seats_reserved: order_type === 'dine_in' && seat_number ? seat_number.toString().split(',').length : null
    })

    if (!orderResult.success) {
      return NextResponse.json(
        { error: orderResult.error || 'Failed to create order' },
        { status: 500 }
      )
    }

    const order = orderResult.order

    // Generate KOT automatically for customer orders
    try {
      const { KOTService } = await import('@/lib/kot-service')
      
      const kotRequest = {
        order_id: order.id,
        kot_type: 'NEW' as const,
        items: items.map((item: any) => ({
          dish_id: item.menu_item_id || item.menuItemId || item.id,
          dish_name: item.dish_name || item.name,
          quantity: item.quantity || 1,
          price: item.price || 0,
          quantity_option_id: item.selected_option?.id || item.quantity_option_id,
          quantity_option_label: item.selected_option?.label || item.quantity_option_label,
          notes: item.notes
        })),
        table_number: order.table_number || undefined,
        waiter_id: undefined,
        waiter_name: undefined,
        special_instructions: customer_note || undefined
      }

      const kot = await KOTService.generateKOT(kotRequest)

      // Create print log for auto-printing
      const { error: printLogError } = await supabaseAdmin
        .from('kot_print_logs')
        .insert([{
          kot_id: kot.id,
          printer_name: 'Thermal Printer (Auto-print)',
          print_status: 'QUEUED',
          attempt_number: 1
        }])

      if (printLogError) {
        console.error('Failed to create KOT print log:', printLogError)
      }

    } catch (kotError) {
      console.error('KOT generation failed (order still created):', kotError)
      // Don't fail the order creation if KOT fails
    }

    // Skip inventory deduction for ALL orders at creation time
    // Inventory will be deducted when order is accepted/locked/completed by restaurant

    // Reserve seats if seat_number is provided (for dine-in orders)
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
          // Table not found, skip seat reservation
        } else {
          const tableId = tableData.id
          
          // Parse seat numbers (could be comma-separated for multiple seats)
          const seatNumbers = seat_number.toString().split(',').map((s: string) => parseInt(s.trim())).filter((n: number) => !isNaN(n))

          for (const seatNum of seatNumbers) {
            // Check if seat already exists
            const { data: existingSeat, error: seatCheckError } = await supabaseAdmin
              .from('table_seats')
              .select('id, status')
              .eq('table_id', tableId)
              .eq('seat_number', seatNum)
              .maybeSingle()

            if (seatCheckError) {
              // Error checking seat
              continue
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
                // Error updating seat
              } else {
                // Seat reserved successfully
              }
            } else {
              // Create new seat reservation
              const { error: insertError } = await supabaseAdmin
                .from('table_seats')
                .insert({
                  table_id: tableId,
                  seat_number: seatNum,
                  status: 'RESERVED',
                  current_order_id: order.id,
                  reserved_at: new Date().toISOString()
                })

              if (insertError) {
                // Error creating seat reservation
              } else {
                // Seat reservation created successfully
              }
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

            // Table status updated
          }
        }
      } catch (e) {
        // Seat reservation exception - order was created successfully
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