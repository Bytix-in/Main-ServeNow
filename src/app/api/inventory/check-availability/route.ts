import { NextRequest, NextResponse } from 'next/server'
import { checkOrderAvailability } from '@/lib/improved-inventory-service'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { restaurant_id, order_items } = body

    // Validate required fields
    if (!restaurant_id || !order_items) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'restaurant_id and order_items are required' 
        },
        { status: 400 }
      )
    }

    if (!Array.isArray(order_items) || order_items.length === 0) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'order_items must be a non-empty array' 
        },
        { status: 400 }
      )
    }

    // Validate order items structure
    for (const item of order_items) {
      if (!item.menu_item_id || typeof item.quantity !== 'number' || item.quantity <= 0) {
        return NextResponse.json(
          { 
            success: false, 
            error: 'Each order item must have menu_item_id and positive quantity' 
          },
          { status: 400 }
        )
      }
    }

    // Checking inventory availability for order items

    // Check availability
    const availabilityResult = await checkOrderAvailability(restaurant_id, order_items)

    return NextResponse.json({
      success: true,
      available: availabilityResult.available,
      unavailableItems: availabilityResult.unavailableItems,
      shortages: availabilityResult.shortages,
      message: availabilityResult.available 
        ? 'All items are available'
        : `${availabilityResult.unavailableItems.length} items are not available due to insufficient inventory`
    })

  } catch (error) {
    // Log availability check API error for monitoring
    
    return NextResponse.json(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error',
        message: 'Failed to check inventory availability'
      },
      { status: 500 }
    )
  }
}