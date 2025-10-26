import { NextRequest, NextResponse } from 'next/server'
import { createOrderWithValidation } from '@/lib/order-utils'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const {
      restaurant_id,
      customer_name,
      customer_phone,
      table_number,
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

    // Handling charge is already included in total_amount from frontend
    const handling_charge = 5 // ₹5 handling charge (for database record)

    // Create order using the existing utility function
    const orderResult = await createOrderWithValidation({
      restaurant_id,
      customer_name,
      customer_phone,
      table_number: order_type === 'dine_in' ? table_number : null,
      customer_address: order_type === 'online' ? customer_address : null,
      customer_note: customer_note || null,
      order_type,
      payment_method,
      items,
      total_amount, // Use the total from frontend (already includes handling charge)
      subtotal,
      handling_charge,
      discount_amount: discount_amount || 0,
      discount_code: discount_code || null,
      offer_id: offer_id || null,
      status: 'pending',
      payment_status: 'completed' // Cash orders are considered paid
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