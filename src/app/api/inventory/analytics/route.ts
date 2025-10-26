/**
 * INVENTORY ANALYTICS API ENDPOINTS
 * GET /api/inventory/analytics - Get analytics data
 */

import { NextRequest, NextResponse } from 'next/server'
import { enhancedInventoryService } from '@/lib/enhanced-inventory-service'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const type = searchParams.get('type')
    const restaurantId = searchParams.get('restaurant_id')
    const startDate = searchParams.get('start_date')
    const endDate = searchParams.get('end_date')
    const orderId = searchParams.get('order_id')

    if (!restaurantId && !orderId) {
      return NextResponse.json(
        { success: false, error: 'restaurant_id or order_id is required', code: 'MISSING_REQUIRED_PARAMS' },
        { status: 400 }
      )
    }

    switch (type) {
      case 'popular-portions':
        if (!restaurantId) {
          return NextResponse.json(
            { success: false, error: 'restaurant_id is required for popular-portions analytics', code: 'MISSING_RESTAURANT_ID' },
            { status: 400 }
          )
        }

        const popularPortions = await enhancedInventoryService.getPopularPortions(
          restaurantId,
          startDate ? new Date(startDate) : undefined,
          endDate ? new Date(endDate) : undefined
        )

        return NextResponse.json({
          success: true,
          data: {
            type: 'popular-portions',
            restaurant_id: restaurantId,
            date_range: { start: startDate, end: endDate },
            portions: popularPortions
          }
        })

      case 'deduction-history':
        if (!orderId) {
          return NextResponse.json(
            { success: false, error: 'order_id is required for deduction-history analytics', code: 'MISSING_ORDER_ID' },
            { status: 400 }
          )
        }

        const deductionHistory = await enhancedInventoryService.getOrderDeductionHistory(orderId)

        return NextResponse.json({
          success: true,
          data: {
            type: 'deduction-history',
            order_id: orderId,
            history: deductionHistory
          }
        })

      default:
        return NextResponse.json(
          { success: false, error: 'Invalid analytics type. Supported types: popular-portions, deduction-history', code: 'INVALID_ANALYTICS_TYPE' },
          { status: 400 }
        )
    }
  } catch (error) {
    console.error('Error fetching analytics:', error)
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Unknown error', code: 'ANALYTICS_ERROR' },
      { status: 500 }
    )
  }
}
