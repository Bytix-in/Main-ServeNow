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
      const { checkMenuItemAvailability } = await import('@/lib/inventory-service')
      for (const it of items || []) {
        const menuItemId = it.menu_item_id || it.menuItemId || it.id
        const quantity = it.quantity || 1
        const selectedOption = it.selected_option || it.selectedOption
        const availability = await checkMenuItemAvailability(menuItemId, quantity, selectedOption)
        if (!availability.available) {
          return NextResponse.json(
            { error: `Item unavailable due to low stock: ${availability.shortages.join(', ')}` },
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
      console.log('🔍 Cash order - Original items structure:', JSON.stringify(items, null, 2))
      
      const mappedItems = (items || []).map((i: any) => {
        const mappedItem = { 
          menu_item_id: i.menu_item_id || i.menuItemId || i.id || i.dish_id, 
          quantity: i.quantity || 1,
          selected_option: i.selected_option || i.selectedOption
        }
        console.log('🔍 Cash order - Mapped item:', mappedItem)
        return mappedItem
      })
      
      const { deductInventoryForOrder } = await import('@/lib/inventory-service')
      await deductInventoryForOrder({
        restaurant_id,
        items: mappedItems
      })
    } catch (e) {
      console.error('Inventory deduction failed (cash):', e)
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