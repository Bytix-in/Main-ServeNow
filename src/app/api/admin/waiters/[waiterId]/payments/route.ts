// Admin Waiter Payments Report API
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { Database } from '@/types/database.types'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!

const supabaseAdmin = createClient<Database>(supabaseUrl, supabaseServiceKey)

/**
 * GET /api/admin/waiters/[waiterId]/payments
 * Get payment collection history for waiter
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { waiterId: string } }
) {
  try {
    const { waiterId } = params
    const searchParams = request.nextUrl.searchParams
    
    const startDate = searchParams.get('start_date')
    const endDate = searchParams.get('end_date')
    const paymentMethod = searchParams.get('payment_method')

    // Verify waiter exists
    const { data: waiter, error: waiterError } = await supabaseAdmin
      .from('waiter_accounts')
      .select('id, waiter_name, waiter_id')
      .eq('id', waiterId)
      .single()

    if (waiterError || !waiter) {
      return NextResponse.json(
        {
          success: false,
          error: 'Waiter not found'
        },
        { status: 404 }
      )
    }

    // Build query for payment logs
    let query = supabaseAdmin
      .from('waiter_payment_logs')
      .select(`
        *,
        orders!inner(unique_order_id, customer_name, table_number)
      `)
      .eq('waiter_id', waiterId)
      .order('created_at', { ascending: false })

    // Apply date filters
    if (startDate) {
      query = query.gte('created_at', new Date(startDate).toISOString())
    }

    if (endDate) {
      const end = new Date(endDate)
      end.setHours(23, 59, 59, 999)
      query = query.lte('created_at', end.toISOString())
    }

    // Apply payment method filter
    if (paymentMethod) {
      query = query.eq('payment_method', paymentMethod)
    }

    const { data: payments, error: paymentsError } = await query

    if (paymentsError) {
      console.error('Fetch payments error:', paymentsError)
      return NextResponse.json(
        {
          success: false,
          error: 'Failed to fetch payments'
        },
        { status: 500 }
      )
    }

    // Calculate summary statistics
    const summary = {
      total_orders: payments?.length || 0,
      total_collected: payments?.reduce((sum, p) => sum + p.amount, 0) || 0,
      cash_collected: payments?.filter(p => p.payment_method === 'cash')
        .reduce((sum, p) => sum + p.amount, 0) || 0,
      upi_collected: payments?.filter(p => p.payment_method === 'upi')
        .reduce((sum, p) => sum + p.amount, 0) || 0,
      card_collected: payments?.filter(p => p.payment_method === 'card')
        .reduce((sum, p) => sum + p.amount, 0) || 0
    }

    // Format payments for response
    const formattedPayments = payments?.map(payment => ({
      id: payment.id,
      order_id: payment.order_id,
      order_number: (payment.orders as any)?.unique_order_id || 'N/A',
      customer_name: (payment.orders as any)?.customer_name || 'N/A',
      table_number: (payment.orders as any)?.table_number || 'N/A',
      amount: payment.amount,
      payment_method: payment.payment_method,
      notes: payment.notes,
      created_at: payment.created_at
    })) || []

    return NextResponse.json({
      success: true,
      waiter: {
        id: waiter.id,
        name: waiter.waiter_name,
        waiter_id: waiter.waiter_id
      },
      summary,
      payments: formattedPayments
    })
  } catch (error) {
    console.error('Get waiter payments API error:', error)
    return NextResponse.json(
      {
        success: false,
        error: 'Internal server error'
      },
      { status: 500 }
    )
  }
}
