// Admin Waiter Orders History API
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { Database } from '@/types/database.types'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!

const supabaseAdmin = createClient<Database>(supabaseUrl, supabaseServiceKey)

/**
 * GET /api/admin/waiters/[waiterId]/orders
 * Get order history for specific waiter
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
    const status = searchParams.get('status')
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '50')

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

    // Build query
    let query = supabaseAdmin
      .from('orders')
      .select('*', { count: 'exact' })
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

    // Apply status filter
    if (status) {
      query = query.eq('status', status)
    }

    // Apply pagination
    const from = (page - 1) * limit
    const to = from + limit - 1
    query = query.range(from, to)

    const { data: orders, error: ordersError, count } = await query

    if (ordersError) {
      console.error('Fetch orders error:', ordersError)
      return NextResponse.json(
        {
          success: false,
          error: 'Failed to fetch orders'
        },
        { status: 500 }
      )
    }

    // Calculate summary statistics
    const allOrdersQuery = supabaseAdmin
      .from('orders')
      .select('total_amount, payment_status')
      .eq('waiter_id', waiterId)

    if (startDate) {
      allOrdersQuery.gte('created_at', new Date(startDate).toISOString())
    }

    if (endDate) {
      const end = new Date(endDate)
      end.setHours(23, 59, 59, 999)
      allOrdersQuery.lte('created_at', end.toISOString())
    }

    const { data: allOrders } = await allOrdersQuery

    const summary = {
      total_orders: allOrders?.length || 0,
      total_amount: allOrders?.reduce((sum, order) => sum + order.total_amount, 0) || 0,
      completed_orders: allOrders?.filter(o => o.payment_status === 'completed').length || 0,
      pending_orders: allOrders?.filter(o => o.payment_status === 'pending').length || 0
    }

    return NextResponse.json({
      success: true,
      waiter: {
        id: waiter.id,
        name: waiter.waiter_name,
        waiter_id: waiter.waiter_id
      },
      summary,
      orders: orders || [],
      pagination: {
        page,
        limit,
        total: count || 0,
        totalPages: Math.ceil((count || 0) / limit)
      }
    })
  } catch (error) {
    console.error('Get waiter orders API error:', error)
    return NextResponse.json(
      {
        success: false,
        error: 'Internal server error'
      },
      { status: 500 }
    )
  }
}
