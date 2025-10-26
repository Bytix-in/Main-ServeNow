/**
 * SCALING RULES API ENDPOINTS
 * GET  /api/inventory/scaling-rules - Get scaling rules
 * POST /api/inventory/scaling-rules - Set scaling rule
 */

import { NextRequest, NextResponse } from 'next/server'
import { enhancedInventoryService } from '@/lib/enhanced-inventory-service'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const restaurantId = searchParams.get('restaurant_id')

    if (!restaurantId) {
      return NextResponse.json(
        { success: false, error: 'restaurant_id is required', code: 'MISSING_RESTAURANT_ID' },
        { status: 400 }
      )
    }

    return NextResponse.json({
      success: true,
      data: [],
      message: 'Scaling rules endpoint - implementation needed in service'
    })
  } catch (error) {
    console.error('Error fetching scaling rules:', error)
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Unknown error', code: 'FETCH_SCALING_RULES_ERROR' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { restaurant_id, ingredient_id, scaling_type, min_quantity, max_quantity, notes } = body

    if (!restaurant_id || !ingredient_id || !scaling_type) {
      return NextResponse.json(
        { success: false, error: 'restaurant_id, ingredient_id, and scaling_type are required', code: 'MISSING_REQUIRED_FIELDS' },
        { status: 400 }
      )
    }

    const validScalingTypes = ['linear', 'logarithmic', 'fixed', 'custom']
    if (!validScalingTypes.includes(scaling_type)) {
      return NextResponse.json(
        { success: false, error: `scaling_type must be one of: ${validScalingTypes.join(', ')}`, code: 'INVALID_SCALING_TYPE' },
        { status: 400 }
      )
    }

    const scalingRule = await enhancedInventoryService.setScalingRule(
      restaurant_id,
      ingredient_id,
      scaling_type as 'linear' | 'logarithmic' | 'fixed' | 'custom',
      min_quantity ? Number(min_quantity) : undefined,
      max_quantity ? Number(max_quantity) : undefined,
      notes
    )

    return NextResponse.json({
      success: true,
      data: scalingRule,
      message: 'Scaling rule set successfully'
    })
  } catch (error) {
    console.error('Error setting scaling rule:', error)
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Unknown error', code: 'SET_SCALING_RULE_ERROR' },
      { status: 500 }
    )
  }
}
