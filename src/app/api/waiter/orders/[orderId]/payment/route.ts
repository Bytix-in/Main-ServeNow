// Waiter Payment Update API
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { Database } from '@/types/database.types'
import { verifySession } from '@/lib/waiter-auth'
import { WaiterUpdatePaymentRequest } from '@/types/waiter.types'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!

const supabaseAdmin = createClient<Database>(supabaseUrl, supabaseServiceKey)

/**
 * PATCH /api/waiter/orders/[orderId]/payment
 * Update payment status for order
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: { orderId: string } }
) {
  try {
    const sessionToken = request.headers.get('authorization')?.replace('Bearer ', '')
    const { orderId } = params
    const body: WaiterUpdatePaymentRequest = await request.json()

    // Verify session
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

    // Validate required fields
    if (!body.payment_method || !body.amount) {
      return NextResponse.json(
        {
          success: false,
          error: 'Payment method and amount are required'
        },
        { status: 400 }
      )
    }

    // Get order
    const { data: order, error: orderError } = await supabaseAdmin
      .from('orders')
      .select('*')
      .eq('id', orderId)
      .single()

    if (orderError || !order) {
      return NextResponse.json(
        {
          success: false,
          error: 'Order not found'
        },
        { status: 404 }
      )
    }

    // Verify waiter owns this order
    if (order.waiter_id !== waiter.id) {
      return NextResponse.json(
        {
          success: false,
          error: 'Unauthorized access to this order'
        },
        { status: 403 }
      )
    }

    // Check if payment already completed
    if (order.payment_status === 'completed') {
      return NextResponse.json(
        {
          success: false,
          error: 'Payment already marked as completed'
        },
        { status: 400 }
      )
    }

    // Verify amount matches order total
    if (Math.abs(body.amount - order.total_amount) > 0.01) {
      return NextResponse.json(
        {
          success: false,
          error: 'Payment amount does not match order total'
        },
        { status: 400 }
      )
    }

    // Update order payment status
    const { error: updateError } = await supabaseAdmin
      .from('orders')
      .update({
        payment_status: 'completed',
        updated_at: new Date().toISOString()
      })
      .eq('id', orderId)

    if (updateError) {
      console.error('Payment update error:', updateError)
      return NextResponse.json(
        {
          success: false,
          error: 'Failed to update payment status'
        },
        { status: 500 }
      )
    }

    // Create payment log
    const { data: paymentLog, error: logError } = await supabaseAdmin
      .from('waiter_payment_logs')
      .insert({
        restaurant_id: order.restaurant_id,
        waiter_id: waiter.id,
        order_id: orderId,
        payment_method: body.payment_method,
        amount: body.amount,
        payment_status: 'completed',
        notes: body.notes || null
      })
      .select()
      .single()

    if (logError) {
      console.error('Payment log error:', logError)
      // Don't fail the request if logging fails
    }

    return NextResponse.json({
      success: true,
      message: 'Payment marked as completed',
      payment_log: paymentLog
    })
  } catch (error) {
    console.error('Payment update API error:', error)
    return NextResponse.json(
      {
        success: false,
        error: 'Internal server error'
      },
      { status: 500 }
    )
  }
}
