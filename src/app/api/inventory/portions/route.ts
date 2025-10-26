/**
 * PORTION SIZES API ENDPOINTS
 * GET    /api/inventory/portions - Get all portions
 * POST   /api/inventory/portions - Create/update portion
 * DELETE /api/inventory/portions - Delete portion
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

    const portions = await enhancedInventoryService.getPortions(restaurantId)
    return NextResponse.json({ success: true, data: portions, count: portions.length })
  } catch (error) {
    console.error('Error fetching portions:', error)
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Unknown error', code: 'FETCH_PORTIONS_ERROR' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { restaurant_id, label, multiplier, is_default, sort_order, id } = body

    if (!restaurant_id || !label || multiplier === undefined) {
      return NextResponse.json(
        { success: false, error: 'restaurant_id, label, and multiplier are required', code: 'MISSING_REQUIRED_FIELDS' },
        { status: 400 }
      )
    }

    if (typeof multiplier !== 'number' || multiplier <= 0) {
      return NextResponse.json(
        { success: false, error: 'multiplier must be a positive number', code: 'INVALID_MULTIPLIER' },
        { status: 400 }
      )
    }

    const portion = await enhancedInventoryService.upsertPortion(restaurant_id, {
      id,
      label: label.trim(),
      multiplier: Number(multiplier),
      is_default: Boolean(is_default),
      sort_order: sort_order ? Number(sort_order) : 0
    })

    return NextResponse.json({
      success: true,
      data: portion,
      message: id ? 'Portion updated successfully' : 'Portion created successfully'
    })
  } catch (error) {
    console.error('Error creating/updating portion:', error)
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Unknown error', code: 'UPSERT_PORTION_ERROR' },
      { status: 500 }
    )
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const portionId = searchParams.get('portion_id')
    const restaurantId = searchParams.get('restaurant_id')

    if (!portionId || !restaurantId) {
      return NextResponse.json(
        { success: false, error: 'portion_id and restaurant_id are required', code: 'MISSING_REQUIRED_PARAMS' },
        { status: 400 }
      )
    }

    await enhancedInventoryService.deletePortion(portionId, restaurantId)
    return NextResponse.json({ success: true, message: 'Portion deleted successfully' })
  } catch (error) {
    console.error('Error deleting portion:', error)
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Unknown error', code: 'DELETE_PORTION_ERROR' },
      { status: 500 }
    )
  }
}
