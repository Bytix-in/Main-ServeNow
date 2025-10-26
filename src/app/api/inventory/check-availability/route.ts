import { NextRequest, NextResponse } from 'next/server'
import { checkOrderAvailability } from '@/lib/improved-inventory-service'
import { enhancedInventoryService } from '@/lib/enhanced-inventory-service'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { restaurant_id, order_items, items, use_enhanced } = body

    // Support both old (order_items) and new (items) format
    const orderItems = items || order_items

    // Validate required fields
    if (!restaurant_id || !orderItems) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'restaurant_id and items/order_items are required' 
        },
        { status: 400 }
      )
    }

    if (!Array.isArray(orderItems) || orderItems.length === 0) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'items/order_items must be a non-empty array' 
        },
        { status: 400 }
      )
    }

    // Validate order items structure
    for (const item of orderItems) {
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

    // Use enhanced service if items have selected_option or use_enhanced flag
    const hasPortions = orderItems.some((item: any) => item.selected_option?.label)
    
    if (use_enhanced || hasPortions) {
      // Use enhanced inventory service with portion support
      const availabilityResult = await enhancedInventoryService.checkOrderAvailability(
        restaurant_id,
        orderItems
      )

      return NextResponse.json({
        success: true,
        available: availabilityResult.available,
        unavailableItems: availabilityResult.unavailableItems,
        message: availabilityResult.available 
          ? 'All items are available'
          : `${availabilityResult.unavailableItems.length} items are not available due to insufficient inventory`
      })
    }

    // Use legacy service for backward compatibility
    const availabilityResult = await checkOrderAvailability(restaurant_id, orderItems)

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