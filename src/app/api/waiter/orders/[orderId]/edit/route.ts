// Waiter Edit Order API
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { Database } from '@/types/database.types'
import { verifySession } from '@/lib/waiter-auth'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!

const supabaseAdmin = createClient<Database>(supabaseUrl, supabaseServiceKey)

const EDITABLE_STATUSES = ['pending', 'in_progress', 'completed', 'served']

interface EditOrderRequest {
  items?: any[]
  total_amount?: number
  status?: string
  customer_note?: string
  version?: number
}

/**
 * PUT /api/waiter/orders/:orderId/edit
 * Edit an existing order (add/remove items, change quantities)
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: { orderId: string } }
) {
  try {
    const sessionToken = request.headers.get('authorization')?.replace('Bearer ', '')
    const body: EditOrderRequest = await request.json()
    const orderId = params.orderId

    // Step 1: Verify waiter session
    if (!sessionToken) {
      return NextResponse.json(
        {
          success: false,
          error: 'Authentication required'
        },
        { status: 401 }
      )
    }

    const sessionResult = await verifySession(sessionToken)
    if (!sessionResult.success) {
      return NextResponse.json(
        {
          success: false,
          error: 'Invalid session'
        },
        { status: 401 }
      )
    }

    const waiter = sessionResult.waiter!

    // Step 2: Fetch current order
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

    // Step 3: Check if order belongs to this waiter
    if (order.waiter_id !== waiter.id) {
      return NextResponse.json(
        {
          success: false,
          error: 'You can only edit your own orders'
        },
        { status: 403 }
      )
    }

    // Step 4: Check if order is locked
    if (order.is_locked === true) {
      return NextResponse.json(
        {
          success: false,
          error: 'Order is locked and cannot be edited',
          locked_at: order.locked_at,
          locked_by: order.locked_by
        },
        { status: 403 }
      )
    }

    // Step 5: Check if status allows editing
    if (!EDITABLE_STATUSES.includes(order.status)) {
      return NextResponse.json(
        {
          success: false,
          error: `Order status '${order.status}' does not allow editing`,
          allowed_statuses: EDITABLE_STATUSES
        },
        { status: 403 }
      )
    }

    // Step 6: Optimistic locking check
    if (body.version && body.version !== order.version) {
      return NextResponse.json(
        {
          success: false,
          error: 'Order was modified by another user. Please refresh and try again.',
          current_version: order.version,
          your_version: body.version
        },
        { status: 409 }
      )
    }

    // Step 7: Prepare update data
    const updateData: any = {
      updated_at: new Date().toISOString()
    }

    if (body.items !== undefined) {
      updateData.items = body.items
    }

    if (body.total_amount !== undefined) {
      updateData.total_amount = body.total_amount
      updateData.subtotal = body.total_amount
    }

    if (body.status !== undefined && EDITABLE_STATUSES.includes(body.status)) {
      updateData.status = body.status
    }

    if (body.customer_note !== undefined) {
      updateData.customer_address = body.customer_note
    }

    // Step 8: Update order
    const { data: updatedOrder, error: updateError } = await supabaseAdmin
      .from('orders')
      .update(updateData)
      .eq('id', orderId)
      .select()
      .single()

    if (updateError) {
      console.error('Order update error:', updateError)
      return NextResponse.json(
        {
          success: false,
          error: 'Failed to update order',
          details: updateError.message
        },
        { status: 500 }
      )
    }

    // Step 9: Generate KOT for item changes
    if (body.items !== undefined) {
      try {
        // Import KOT service
        const { KOTService } = await import('@/lib/kot-service')
        
        const oldItems = order.items || []
        const newItems = updatedOrder.items || []
        
        // Check for added items
        const addedItems = KOTService.identifyAddedItems(oldItems, newItems)
        if (addedItems.length > 0) {
          console.log('📋 Generating ADDON KOT for', addedItems.length, 'items')
          
          const kot = await KOTService.generateKOT({
            order_id: orderId,
            kot_type: 'ADDON',
            items: addedItems,
            waiter_id: waiter.id,
            waiter_name: waiter.waiter_name,
            table_number: order.table_number
          })

          console.log('✅ ADDON KOT generated:', kot.kot_number)

          // Create print log
          const { error: printLogError } = await supabaseAdmin
            .from('kot_print_logs')
            .insert([{
              kot_id: kot.id,
              printer_name: 'Thermal Printer (Auto-print)',
              print_status: 'QUEUED',
              attempt_number: 1
            }])

          if (printLogError) {
            console.error('❌ Failed to create print log for ADDON KOT:', printLogError)
          } else {
            console.log('✅ Print log created for ADDON KOT:', kot.kot_number)
          }
        }
        
        // Check for removed items
        const removedItems = KOTService.identifyRemovedItems(oldItems, newItems)
        if (removedItems.length > 0) {
          console.log('📋 Generating CANCEL KOT for', removedItems.length, 'items')
          
          const kot = await KOTService.generateKOT({
            order_id: orderId,
            kot_type: 'CANCEL',
            items: removedItems,
            waiter_id: waiter.id,
            waiter_name: waiter.waiter_name,
            table_number: order.table_number
          })

          console.log('✅ CANCEL KOT generated:', kot.kot_number)

          // Create print log
          const { error: printLogError } = await supabaseAdmin
            .from('kot_print_logs')
            .insert([{
              kot_id: kot.id,
              printer_name: 'Thermal Printer (Auto-print)',
              print_status: 'QUEUED',
              attempt_number: 1
            }])

          if (printLogError) {
            console.error('❌ Failed to create print log for CANCEL KOT:', printLogError)
          } else {
            console.log('✅ Print log created for CANCEL KOT:', kot.kot_number)
          }
        }
      } catch (kotError) {
        console.error('❌ KOT generation error during edit:', kotError)
        // Don't fail the order edit if KOT fails
      }
    }

    // Step 10: Create audit log
    const editType = determineEditType(order, updatedOrder)
    
    await supabaseAdmin
      .from('order_edit_logs')
      .insert({
        order_id: orderId,
        edited_by: waiter.id,
        editor_name: waiter.waiter_name,
        edit_type: editType,
        old_value: {
          items: order.items,
          total_amount: order.total_amount,
          status: order.status
        },
        new_value: {
          items: updatedOrder.items,
          total_amount: updatedOrder.total_amount,
          status: updatedOrder.status
        },
        description: generateEditDescription(order, updatedOrder),
        timestamp: new Date().toISOString()
      })

    return NextResponse.json({
      success: true,
      order: updatedOrder,
      message: 'Order updated successfully'
    })
  } catch (error) {
    console.error('Edit order API error:', error)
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
 * Determine the type of edit made
 */
function determineEditType(oldOrder: any, newOrder: any): string {
  if (oldOrder.status !== newOrder.status) {
    return 'status_change'
  }

  const oldItems = oldOrder.items || []
  const newItems = newOrder.items || []

  if (newItems.length > oldItems.length) {
    return 'add_item'
  }

  if (newItems.length < oldItems.length) {
    return 'remove_item'
  }

  // Check for quantity changes
  for (let i = 0; i < oldItems.length; i++) {
    if (oldItems[i].quantity !== newItems[i]?.quantity) {
      return 'quantity_change'
    }
  }

  return 'quantity_change'
}

/**
 * Generate human-readable edit description
 */
function generateEditDescription(oldOrder: any, newOrder: any): string {
  if (oldOrder.status !== newOrder.status) {
    return `Status changed from ${oldOrder.status} to ${newOrder.status}`
  }

  const oldItems = oldOrder.items || []
  const newItems = newOrder.items || []

  if (newItems.length > oldItems.length) {
    const addedItem = newItems[newItems.length - 1]
    return `Added ${addedItem.dish_name} x${addedItem.quantity}`
  }

  if (newItems.length < oldItems.length) {
    const removedItem = oldItems.find((item: any) => 
      !newItems.find((ni: any) => ni.dish_id === item.dish_id)
    )
    return `Removed ${removedItem?.dish_name || 'item'}`
  }

  // Check for quantity changes
  for (let i = 0; i < oldItems.length; i++) {
    if (oldItems[i].quantity !== newItems[i]?.quantity) {
      return `Changed ${newItems[i].dish_name} quantity from ${oldItems[i].quantity} to ${newItems[i].quantity}`
    }
  }

  return 'Order updated'
}

/**
 * GET /api/waiter/orders/:orderId/edit
 * Get edit history for an order
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { orderId: string } }
) {
  try {
    const sessionToken = request.headers.get('authorization')?.replace('Bearer ', '')
    const orderId = params.orderId

    // Verify session
    if (!sessionToken) {
      return NextResponse.json(
        { success: false, error: 'Authentication required' },
        { status: 401 }
      )
    }

    const sessionResult = await verifySession(sessionToken)
    if (!sessionResult.success) {
      return NextResponse.json(
        { success: false, error: 'Invalid session' },
        { status: 401 }
      )
    }

    // Get edit logs
    const { data: logs, error } = await supabaseAdmin
      .from('order_edit_logs')
      .select('*')
      .eq('order_id', orderId)
      .order('timestamp', { ascending: false })

    if (error) {
      return NextResponse.json(
        { success: false, error: 'Failed to fetch edit history' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      edit_history: logs || []
    })
  } catch (error) {
    console.error('Get edit history error:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}
