import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  }
)

export async function POST(request: NextRequest) {
  try {
    // Get raw body for signature verification
    const rawBody = await request.text()
    const body = JSON.parse(rawBody)
    
    // Verify webhook signature (optional but recommended)
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET
    if (webhookSecret) {
      const signature = request.headers.get('x-razorpay-signature')
      
      if (signature) {
        const crypto = require('crypto')
        const expectedSignature = crypto
          .createHmac('sha256', webhookSecret)
          .update(rawBody)
          .digest('hex')
        
        if (signature !== expectedSignature) {
          console.error('Invalid webhook signature')
          return NextResponse.json({ error: 'Invalid signature' }, { status: 400 })
        }
        console.log('Webhook signature verified successfully')
      }
    }
    
    // Razorpay webhook payload structure
    const event = body.event
    const payload = body.payload?.payment?.entity || body.payload?.order?.entity
    
    if (!payload) {
      return NextResponse.json({ error: 'Invalid webhook payload' }, { status: 400 })
    }

    const {
      order_id,
      id: payment_id,
      amount,
      currency,
      status,
      method
    } = payload

    if (!order_id) {
      return NextResponse.json({ error: 'Missing order_id' }, { status: 400 })
    }

    // Find the order by gateway order ID
    const { data: order, error: orderError } = await supabaseAdmin
      .from('orders')
      .select('*')
      .eq('payment_gateway_order_id', order_id)
      .single()

    if (orderError || !order) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 })
    }

    // Update order based on payment status
    let updateData: any = {
      updated_at: new Date().toISOString()
    }

    // Handle different Razorpay events
    if (event === 'payment.captured' || status === 'captured' || status === 'paid') {
      updateData.payment_status = 'completed'
      updateData.status = 'confirmed'
    } else if (event === 'payment.failed' || status === 'failed') {
      updateData.payment_status = 'failed'
      updateData.payment_error = JSON.stringify(body)
    } else if (status === 'authorized') {
      updateData.payment_status = 'verifying'
    } else {
      // For any other status, keep as pending
      updateData.payment_status = 'pending'
    }

    // Update the order
    const { error: updateError } = await supabaseAdmin
      .from('orders')
      .update(updateData)
      .eq('id', order.id)

    if (updateError) {
      return NextResponse.json({ error: 'Failed to update order' }, { status: 500 })
    }

    // Update or create transaction record
    const transactionData = {
      restaurant_id: order.restaurant_id,
      order_id: order.id,
      payment_gateway: 'razorpay',
      gateway_transaction_id: payment_id,
      gateway_order_id: order_id,
      amount: amount ? amount / 100 : order.total_amount, // Convert from paise to rupees
      currency: currency || 'INR',
      status: status || 'pending',
      gateway_response: body,
      updated_at: new Date().toISOString()
    }

    // Try to update existing transaction, if not found, create new one
    const { data: existingTransaction } = await supabaseAdmin
      .from('transactions')
      .select('id')
      .eq('gateway_order_id', order_id)
      .single()

    if (existingTransaction) {
      await supabaseAdmin
        .from('transactions')
        .update(transactionData)
        .eq('id', existingTransaction.id)
    } else {
      await supabaseAdmin
        .from('transactions')
        .insert([transactionData])
    }

    return NextResponse.json({ success: true, message: 'Webhook processed successfully' })

  } catch (error) {
    return NextResponse.json(
      { error: 'Webhook processing failed', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    )
  }
}