import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import type { OfferAnalytics } from '@/types/offers'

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

// Get offer analytics for a restaurant
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const restaurantId = searchParams.get('restaurant_id')
    const startDate = searchParams.get('start_date')
    const endDate = searchParams.get('end_date')

    if (!restaurantId) {
      return NextResponse.json(
        { error: 'Restaurant ID is required' },
        { status: 400 }
      )
    }

    // Default to last 30 days if no date range provided
    const defaultEndDate = new Date()
    const defaultStartDate = new Date()
    defaultStartDate.setDate(defaultStartDate.getDate() - 30)

    const queryStartDate = startDate || defaultStartDate.toISOString()
    const queryEndDate = endDate || defaultEndDate.toISOString()

    // Get offer usage analytics from both offer_usage table and orders table
    const { data: offerUsage, error: usageError } = await supabaseAdmin
      .from('offer_usage')
      .select(`
        *,
        offers (
          id,
          title,
          discount_type,
          discount_value
        ),
        orders (
          total_amount,
          created_at
        )
      `)
      .gte('created_at', queryStartDate)
      .lte('created_at', queryEndDate)
      .eq('offers.restaurant_id', restaurantId)

    // Also get analytics directly from orders table (after migration)
    const { data: orderAnalytics, error: orderError } = await supabaseAdmin
      .from('orders')
      .select(`
        id,
        total_amount,
        subtotal,
        discount_amount,
        discount_code,
        offer_id,
        created_at,
        restaurants!inner (
          id
        )
      `)
      .gte('created_at', queryStartDate)
      .lte('created_at', queryEndDate)
      .eq('restaurants.id', restaurantId)
      .not('discount_amount', 'is', null)
      .gt('discount_amount', 0)

    if (usageError) {
      console.error('Error fetching offer usage:', usageError)
      return NextResponse.json(
        { error: 'Failed to fetch offer analytics' },
        { status: 500 }
      )
    }

    // Handle error for order analytics (might fail if columns don't exist yet)
    if (orderError) {
      console.warn('Order analytics query failed (columns may not exist yet):', orderError)
      // Continue without order analytics data
    }

    // Get all offers for the restaurant
    const { data: allOffers, error: offersError } = await supabaseAdmin
      .from('offers')
      .select('*')
      .eq('restaurant_id', restaurantId)

    if (offersError) {
      console.error('Error fetching offers:', offersError)
      return NextResponse.json(
        { error: 'Failed to fetch offers' },
        { status: 500 }
      )
    }

    // Calculate analytics for each offer
    const analytics: OfferAnalytics[] = []

    for (const offer of allOffers || []) {
      // Get data from offer_usage table (legacy)
      const offerUsageData = offerUsage?.filter(usage => usage.offers?.id === offer.id) || []
      
      // Get data from orders table (new approach after migration)
      const orderData = orderAnalytics?.filter(order => order.offer_id === offer.id) || []

      // Combine both data sources for comprehensive analytics
      const totalUsageFromUsageTable = offerUsageData.length
      const totalUsageFromOrders = orderData.length
      const totalUsage = Math.max(totalUsageFromUsageTable, totalUsageFromOrders)

      // Calculate total discount given
      const discountFromUsageTable = offerUsageData.reduce((sum, usage) => sum + usage.discount_amount, 0)
      const discountFromOrders = orderData.reduce((sum, order) => sum + (order.discount_amount || 0), 0)
      const totalDiscountGiven = Math.max(discountFromUsageTable, discountFromOrders)

      const totalOrders = Math.max(offerUsageData.length, orderData.length)

      // Calculate average order value for orders with this offer
      const orderValuesFromUsage = offerUsageData
        .map(usage => usage.orders?.total_amount || 0)
        .filter(value => value > 0)
      
      const orderValuesFromOrders = orderData
        .map(order => order.total_amount || 0)
        .filter(value => value > 0)

      // Use the data source with more entries
      const orderValues = orderValuesFromOrders.length > orderValuesFromUsage.length 
        ? orderValuesFromOrders 
        : orderValuesFromUsage

      const averageOrderValue = orderValues.length > 0
        ? orderValues.reduce((sum, value) => sum + value, 0) / orderValues.length
        : 0

      // Calculate revenue impact (total order value - discount given)
      const totalOrderValue = orderValues.reduce((sum, value) => sum + value, 0)
      const revenueImpact = totalOrderValue - totalDiscountGiven

      // Calculate conversion rate (this would need more data about offer views vs usage)
      const conversionRate = 0 // Placeholder - would need impression tracking

      analytics.push({
        offer_id: offer.id,
        offer_title: offer.title,
        total_usage: totalUsage,
        total_discount_given: totalDiscountGiven,
        total_orders: totalOrders,
        average_order_value: Math.round(averageOrderValue * 100) / 100,
        conversion_rate: conversionRate,
        revenue_impact: Math.round(revenueImpact * 100) / 100
      })
    }

    // Sort by total usage (most used first)
    analytics.sort((a, b) => b.total_usage - a.total_usage)

    // Calculate summary statistics
    const summary = {
      total_offers: allOffers?.length || 0,
      active_offers: allOffers?.filter(offer => offer.status === 'active').length || 0,
      total_discount_given: analytics.reduce((sum, a) => sum + a.total_discount_given, 0),
      total_orders_with_offers: analytics.reduce((sum, a) => sum + a.total_orders, 0),
      average_discount_per_order: 0
    }

    if (summary.total_orders_with_offers > 0) {
      summary.average_discount_per_order = Math.round(
        (summary.total_discount_given / summary.total_orders_with_offers) * 100
      ) / 100
    }

    return NextResponse.json({
      success: true,
      analytics,
      summary,
      date_range: {
        start_date: queryStartDate,
        end_date: queryEndDate
      }
    })
  } catch (error) {
    console.error('Error in GET /api/offers/analytics:', error)
    return NextResponse.json(
      { error: 'Failed to fetch offer analytics' },
      { status: 500 }
    )
  }
}