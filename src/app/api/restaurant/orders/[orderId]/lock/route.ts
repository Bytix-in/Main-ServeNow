// Restaurant Owner Lock Order API
import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { createClient } from '@supabase/supabase-js'
import { Database } from '@/types/database.types'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!

const supabaseAdmin = createClient<Database>(supabaseUrl, supabaseServiceKey)

/**
 * POST /api/restaurant/orders/:orderId/lock
 * Lock an order (owner only)
 */
export async function POST(
  request: NextRequest,
  { params }: { params: { orderId: string } }
) {
  try {
    const orderId = params.orderId
    const body = await request.json()
    const { user_id, restaurant_id, payment_method } = body

    // Step 1: Verify user (in production, use proper auth)
    if (!user_id || !restaurant_id) {
      return NextResponse.json(
        {
          success: false,
          error: 'User ID and Restaurant ID are required'
        },
        { status: 400 }
      )
    }

    // Step 2: Fetch order
    const { data: order, error: fetchError } = await supabaseAdmin
      .from('orders')
      .select('*')
      .eq('id', orderId)
      .single()

    if (fetchError || !order) {
      return NextResponse.json(
        {
          success: false,
          error: 'Order not found'
        },
        { status: 404 }
      )
    }

    // Step 3: Verify order belongs to restaurant
    if (order.restaurant_id !== restaurant_id) {
      return NextResponse.json(
        {
          success: false,
          error: 'Order does not belong to your restaurant'
        },
        { status: 403 }
      )
    }

    // Step 4: Check if already locked
    if (order.is_locked === true) {
      return NextResponse.json(
        {
          success: false,
          error: 'Order is already locked',
          locked_at: order.locked_at,
          locked_by: order.locked_by
        },
        { status: 400 }
      )
    }

    // Step 5: Lock the order and set payment method
    // Note: Not setting locked_by to avoid foreign key constraint issues
    const { data: lockedOrder, error: lockError } = await supabaseAdmin
      .from('orders')
      .update({
        is_locked: true,
        locked_at: new Date().toISOString(),
        final_amount: order.total_amount,
        status: 'completed', // Use 'completed' instead of 'locked'
        payment_method: payment_method || 'cash', // Set payment method
        payment_status: 'completed', // Mark payment as completed
        updated_at: new Date().toISOString()
      })
      .eq('id', orderId)
      .select()
      .single()

    if (lockError) {
      console.error('Lock order error:', lockError)
      return NextResponse.json(
        {
          success: false,
          error: 'Failed to lock order',
          details: lockError.message
        },
        { status: 500 }
      )
    }

    // Step 6: Deduct inventory for completed order using enhanced service
    // Only deduct if this is a dine-in order and inventory hasn't been deducted yet
    try {
      // Check if inventory has already been deducted for this order
      const { data: existingDeductions, error: checkError } = await supabaseAdmin
        .from('inventory_deduction_log')
        .select('id')
        .eq('order_id', orderId)
        .limit(1)

      if (checkError) {
        console.error('Error checking existing deductions:', checkError)
      }

      const alreadyDeducted = existingDeductions && existingDeductions.length > 0

      if (alreadyDeducted) {
        console.log('Inventory already deducted for order:', orderId)
      } else {
        // Inventory not yet deducted, proceed with deduction
        const { EnhancedInventoryService } = await import('@/lib/enhanced-inventory-service')
        const inventoryService = new EnhancedInventoryService()
        
        // Parse order items
        let orderItems = []
        if (typeof order.items === 'string') {
          try {
            orderItems = JSON.parse(order.items)
          } catch (parseError) {
            console.error('Failed to parse order items:', parseError)
            orderItems = []
          }
        } else if (Array.isArray(order.items)) {
          orderItems = order.items
        }

        if (orderItems.length > 0) {
          // Map order items to the format expected by inventory service
          const mappedItems = orderItems.map((item: any) => {
            // Extract menu_item_id with all possible field names
            let menuItemId = item.menu_item_id || 
                              item.menuItemId || 
                              item.id || 
                              item.dish_id || 
                              item.dishId ||
                              item.item_id ||
                              item.itemId
            
            // Extract quantity_option_id from composite dish_id if present
            // Format: dish_id_quantity_option_id
            let quantityOptionId = item.quantity_option_id || item.quantityOptionId || null
            let quantityOptionLabel = item.quantity_option_label || item.quantityOptionLabel || null
            
            if (menuItemId && menuItemId.includes('_') && !quantityOptionId) {
              const parts = menuItemId.split('_')
              if (parts.length === 2) {
                menuItemId = parts[0] // Actual dish ID
                quantityOptionId = parts[1] // Quantity option ID
                console.log('🔍 Extracted from composite ID:', { menuItemId, quantityOptionId })
              }
            }
            
            if (!menuItemId) {
              console.error('Item has no menu_item_id:', Object.keys(item))
            }

            console.log('🔍 Mapping order item:', {
              original_dish_id: item.dish_id,
              extracted_menu_item_id: menuItemId,
              quantity_option_id: quantityOptionId,
              quantity_option_label: quantityOptionLabel,
              portion_multiplier: item.portion_multiplier
            })
            
            return {
              menu_item_id: menuItemId,
              quantity: item.quantity || 1,
              selected_option: item.selected_option || item.selectedOption || null,
              quantity_option_id: quantityOptionId,
              quantity_option_label: quantityOptionLabel,
              portion_multiplier: item.portion_multiplier || item.portionMultiplier || null
            }
          })

          const deductionResult = await inventoryService.deductInventoryForOrder(
            orderId,
            restaurant_id,
            mappedItems
          )
          
          if (!deductionResult.success) {
            console.warn('Inventory deduction had errors:', deductionResult.errors)
          }
        } else {
          console.warn('No order items found to deduct inventory')
        }
      }
    } catch (inventoryError: any) {
      console.error('Inventory deduction error:', inventoryError)
      // Don't fail the order lock if inventory deduction fails
    }

    // Step 7: Create audit log
    if (order.waiter_id) {
      await supabaseAdmin
        .from('order_edit_logs')
        .insert({
          order_id: orderId,
          restaurant_id: order.restaurant_id, // Add restaurant_id
          edited_by: order.waiter_id,
          editor_name: 'Restaurant Owner',
          edit_type: 'status_change',
          old_value: { status: order.status, is_locked: false },
          new_value: { status: 'completed', is_locked: true },
          description: `Order completed and locked by restaurant owner`,
          timestamp: new Date().toISOString()
        })
    }

    return NextResponse.json({
      success: true,
      order: lockedOrder,
      message: 'Order locked successfully'
    })
  } catch (error) {
    console.error('Lock order API error:', error)
    return NextResponse.json(
      {
        success: false,
        error: 'Internal server error'
      },
      { status: 500 }
    )
  }
}

/**
 * DELETE /api/restaurant/orders/:orderId/lock
 * Unlock an order (for refunds/corrections)
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: { orderId: string } }
) {
  try {
    const orderId = params.orderId
    const body = await request.json()
    const { user_id, restaurant_id, reason } = body

    // Step 1: Verify user
    if (!user_id || !restaurant_id || !reason) {
      return NextResponse.json(
        {
          success: false,
          error: 'User ID, Restaurant ID, and reason are required'
        },
        { status: 400 }
      )
    }

    // Step 2: Fetch order
    const { data: order, error: fetchError } = await supabaseAdmin
      .from('orders')
      .select('*')
      .eq('id', orderId)
      .single()

    if (fetchError || !order) {
      return NextResponse.json(
        {
          success: false,
          error: 'Order not found'
        },
        { status: 404 }
      )
    }

    // Step 3: Verify order belongs to restaurant
    if (order.restaurant_id !== restaurant_id) {
      return NextResponse.json(
        {
          success: false,
          error: 'Order does not belong to your restaurant'
        },
        { status: 403 }
      )
    }

    // Step 4: Check if locked
    if (order.is_locked !== true) {
      return NextResponse.json(
        {
          success: false,
          error: 'Order is not locked'
        },
        { status: 400 }
      )
    }

    // Step 5: Unlock the order
    const { data: unlockedOrder, error: unlockError } = await supabaseAdmin
      .from('orders')
      .update({
        is_locked: false,
        locked_by: null,
        locked_at: null,
        status: 'served', // Return to served status
        updated_at: new Date().toISOString()
      })
      .eq('id', orderId)
      .select()
      .single()

    if (unlockError) {
      console.error('Unlock order error:', unlockError)
      return NextResponse.json(
        {
          success: false,
          error: 'Failed to unlock order'
        },
        { status: 500 }
      )
    }

    // Step 6: Create audit log
    if (order.waiter_id) {
      await supabaseAdmin
        .from('order_edit_logs')
        .insert({
          order_id: orderId,
          restaurant_id: order.restaurant_id, // Add restaurant_id
          edited_by: order.waiter_id,
          editor_name: 'Restaurant Owner',
          edit_type: 'status_change',
          old_value: { status: 'completed', is_locked: true },
          new_value: { status: 'served', is_locked: false },
          description: `Order unlocked by restaurant owner. Reason: ${reason}`,
          timestamp: new Date().toISOString()
        })
    }

    return NextResponse.json({
      success: true,
      order: unlockedOrder,
      message: 'Order unlocked successfully'
    })
  } catch (error) {
    console.error('Unlock order API error:', error)
    return NextResponse.json(
      {
        success: false,
        error: 'Internal server error'
      },
      { status: 500 }
    )
  }
}
