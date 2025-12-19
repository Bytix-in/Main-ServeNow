// Admin Waiter Analytics API
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { Database } from '@/types/database.types'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!

const supabaseAdmin = createClient<Database>(supabaseUrl, supabaseServiceKey)

/**
 * GET /api/admin/waiters/analytics
 * Get overall waiter analytics for restaurant
 */
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const restaurantId = searchParams.get('restaurant_id')
    const startDate = searchParams.get('start_date')
    const endDate = searchParams.get('end_date')

    if (!restaurantId) {
      return NextResponse.json(
        {
          success: false,
          error: 'Restaurant ID is required'
        },
        { status: 400 }
      )
    }

    // Get all active waiters for restaurant
    const { data: waiters, error: waitersError } = await supabaseAdmin
      .from('waiter_accounts')
      .select('id, waiter_name, waiter_id, is_active')
      .eq('restaurant_id', restaurantId)
      .order('waiter_name')

    if (waitersError) {
      console.error('Fetch waiters error:', waitersError)
      return NextResponse.json(
        {
          success: false,
          error: 'Failed to fetch waiters'
        },
        { status: 500 }
      )
    }

    // Get orders for each waiter
    const waiterStats = await Promise.all(
      waiters.map(async (waiter) => {
        // Build orders query
        let ordersQuery = supabaseAdmin
          .from('orders')
          .select('total_amount, payment_status, status, created_at')
          .eq('waiter_id', waiter.id)

        // Apply date filters
        if (startDate) {
          ordersQuery = ordersQuery.gte('created_at', new Date(startDate).toISOString())
        }

        if (endDate) {
          const end = new Date(endDate)
          end.setHours(23, 59, 59, 999)
          ordersQuery = ordersQuery.lte('created_at', end.toISOString())
        }

        const { data: orders } = await ordersQuery

        // Build payments query
        let paymentsQuery = supabaseAdmin
          .from('waiter_payment_logs')
          .select('amount, payment_method')
          .eq('waiter_id', waiter.id)

        if (startDate) {
          paymentsQuery = paymentsQuery.gte('created_at', new Date(startDate).toISOString())
        }

        if (endDate) {
          const end = new Date(endDate)
          end.setHours(23, 59, 59, 999)
          paymentsQuery = paymentsQuery.lte('created_at', end.toISOString())
        }

        const { data: payments } = await paymentsQuery

        const totalOrders = orders?.length || 0
        // Revenue should only count locked or completed orders
        const revenueOrders = orders?.filter(o => o.status === 'locked' || o.status === 'completed') || []
        const totalSales = revenueOrders.reduce((sum, o) => sum + o.total_amount, 0)
        const completedOrders = orders?.filter(o => o.payment_status === 'completed').length || 0
        const pendingOrders = orders?.filter(o => o.payment_status === 'pending').length || 0
        const avgOrderValue = totalOrders > 0 ? totalSales / totalOrders : 0

        const cashCollected = payments?.filter(p => p.payment_method === 'cash')
          .reduce((sum, p) => sum + p.amount, 0) || 0
        const upiCollected = payments?.filter(p => p.payment_method === 'upi')
          .reduce((sum, p) => sum + p.amount, 0) || 0
        const cardCollected = payments?.filter(p => p.payment_method === 'card')
          .reduce((sum, p) => sum + p.amount, 0) || 0

        return {
          waiter_id: waiter.id,
          waiter_name: waiter.waiter_name,
          waiter_login_id: waiter.waiter_id,
          is_active: waiter.is_active,
          total_orders: totalOrders,
          total_sales: totalSales,
          completed_orders: completedOrders,
          pending_orders: pendingOrders,
          avg_order_value: avgOrderValue,
          cash_collected: cashCollected,
          upi_collected: upiCollected,
          card_collected: cardCollected,
          total_collected: cashCollected + upiCollected + cardCollected
        }
      })
    )

    // Calculate overall statistics
    const overallStats = {
      total_waiters: waiters.length,
      active_waiters: waiters.filter(w => w.is_active).length,
      total_orders: waiterStats.reduce((sum, w) => sum + w.total_orders, 0),
      total_sales: waiterStats.reduce((sum, w) => sum + w.total_sales, 0),
      total_collected: waiterStats.reduce((sum, w) => sum + w.total_collected, 0),
      avg_orders_per_waiter: waiters.length > 0 
        ? waiterStats.reduce((sum, w) => sum + w.total_orders, 0) / waiters.length 
        : 0
    }

    // Sort waiters by total sales (descending)
    waiterStats.sort((a, b) => b.total_sales - a.total_sales)

    return NextResponse.json({
      success: true,
      overall: overallStats,
      waiters: waiterStats,
      date_range: {
        start_date: startDate || 'all time',
        end_date: endDate || 'now'
      }
    })
  } catch (error) {
    console.error('Waiter analytics API error:', error)
    return NextResponse.json(
      {
        success: false,
        error: 'Internal server error'
      },
      { status: 500 }
    )
  }
}
