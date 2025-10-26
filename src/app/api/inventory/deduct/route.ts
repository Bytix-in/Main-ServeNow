import { NextRequest, NextResponse } from 'next/server'
import { deductInventoryForCompletedOrder } from '@/lib/improved-inventory-service'
import { enhancedInventoryService } from '@/lib/enhanced-inventory-service'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { restaurant_id, order_id, order_items, items, use_enhanced } = body

    // Support both old (order_items) and new (items) format
    const orderItems = items || order_items

    // Validate required fields
    if (!restaurant_id || !order_id || !orderItems) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'restaurant_id, order_id, and items/order_items are required' 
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
      const result = await enhancedInventoryService.deductInventoryForOrder(
        order_id,
        restaurant_id,
        orderItems
      )

      return NextResponse.json({
        success: result.success,
        message: result.success 
          ? `Successfully processed ${result.totalItemsProcessed} items and deducted ${result.totalIngredientsDeducted} ingredients`
          : `Deduction completed with errors`,
        result: {
          itemsProcessed: result.totalItemsProcessed,
          ingredientsDeducted: result.totalIngredientsDeducted,
          errorsCount: result.errors?.length || 0,
          warningsCount: result.warnings?.length || 0
        },
        errors: result.errors || [],
        warnings: result.warnings || []
      })
    }

    // Use legacy service for backward compatibility
    const result = await deductInventoryForCompletedOrder(
      restaurant_id,
      order_id,
      orderItems
    )

    // Return detailed result
    return NextResponse.json({
      success: result.success,
      message: result.success 
        ? `Successfully processed ${result.itemsProcessed} items and deducted ${result.ingredientsDeducted} ingredients`
        : `Deduction completed with ${result.errors.length} errors`,
      result: {
        itemsProcessed: result.itemsProcessed,
        itemsSkipped: result.itemsSkipped,
        ingredientsDeducted: result.ingredientsDeducted,
        errorsCount: result.errors.length,
        warningsCount: result.warnings.length,
        lowStockCount: result.lowStockItems.length
      },
      errors: result.errors,
      warnings: result.warnings,
      lowStockItems: result.lowStockItems
    })

  } catch (error) {
    // Log inventory deduction API error for monitoring
    
    return NextResponse.json(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error',
        message: 'Failed to process inventory deduction'
      },
      { status: 500 }
    )
  }
}