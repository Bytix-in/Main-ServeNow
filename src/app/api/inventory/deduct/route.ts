import { NextRequest, NextResponse } from 'next/server'
import { deductInventoryForCompletedOrder } from '@/lib/improved-inventory-service'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { restaurant_id, order_id, order_items } = body

    // Validate required fields
    if (!restaurant_id || !order_id || !order_items) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'restaurant_id, order_id, and order_items are required' 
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

    // Processing inventory deduction request

    // Perform inventory deduction
    const result = await deductInventoryForCompletedOrder(
      restaurant_id,
      order_id,
      order_items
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