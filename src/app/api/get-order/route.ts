import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { getDecryptedCredentials } from '@/lib/payment-utils'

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

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const orderId = searchParams.get('order_id')

    if (!orderId) {
      return NextResponse.json(
        { error: 'Order ID is required' },
        { status: 400 }
      )
    }

    // Get order details
    const { data: order, error: orderError } = await supabaseAdmin
      .from('orders')
      .select('*, restaurants(name)')
      .eq('id', orderId)
      .single()

    if (orderError || !order) {
      return NextResponse.json(
        { error: 'Order not found' },
        { status: 404 }
      )
    }

    // Get restaurant's payment credentials
    const credentials = await getDecryptedCredentials(order.restaurant_id)

    if (!credentials) {
      return NextResponse.json(
        { error: 'Payment credentials not configured' },
        { status: 400 }
      )
    }

    // Return order details with payment info
    return NextResponse.json({
      order_id: order.id,
      razorpay_order_id: order.payment_gateway_order_id,
      razorpay_key_id: credentials.key_id,
      amount: Math.round(order.total_amount * 100), // Convert to paise
      currency: 'INR',
      restaurant_name: order.restaurants?.name || 'Restaurant',
      customer_name: order.customer_name,
      customer_phone: order.customer_phone
    })

  } catch (error) {
    console.error('Error fetching order:', error)
    return NextResponse.json(
      { 
        error: 'Failed to fetch order details',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}
