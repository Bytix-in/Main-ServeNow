/**
 * ENHANCED INVENTORY API ENDPOINTS
 * 
 * Example API routes for the new inventory system
 * Copy these patterns to your existing API routes
 */

import { NextRequest, NextResponse } from 'next/server'
import { enhancedInventoryService } from '@/lib/enhanced-inventory-service'

// =============================================
// GET /api/inventory-enhanced/portions
// Get all portion sizes for a restaurant
// =============================================
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const restaurantId = searchParams.get('restaurant_id')

    if (!restaurantId) {
      return NextResponse.json(
        { error: 'restaurant_id is required' },
        { status: 400 }
      )
    }

    const portions = await enhancedInventoryService.getPortions(restaurantId)

    return NextResponse.json({
      success: true,
      data: portions
    })

  } catch (error) {
    console.error('Error fetching portions:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      },
      { status: 500 }
    )
  }
}

// =============================================
// POST /api/inventory-enhanced/portions
// Create or update a portion size
// =============================================
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { restaurant_id, label, multiplier, is_default, sort_order, id } = body

    if (!restaurant_id || !label || !multiplier) {
      return NextResponse.json(
        { error: 'restaurant_id, label, and multiplier are required' },
        { status: 400 }
      )
    }

    const portion = await enhancedInventoryService.upsertPortion(restaurant_id, {
      id,
      label,
      multiplier,
      is_default,
      sort_order
    })

    return NextResponse.json({
      success: true,
      data: portion
    })

  } catch (error) {
    console.error('Error creating/updating portion:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      },
      { status: 500 }
    )
  }
}

// =============================================
// Example: Check Order Availability
// POST /api/inventory-enhanced/check-availability
// =============================================
export async function checkAvailability(request: NextRequest) {
  try {
    const body = await request.json()
    const { restaurant_id, items } = body

    if (!restaurant_id || !items || !Array.isArray(items)) {
      return NextResponse.json(
        { error: 'restaurant_id and items array are required' },
        { status: 400 }
      )
    }

    const availability = await enhancedInventoryService.checkOrderAvailability(
      restaurant_id,
      items
    )

    return NextResponse.json({
      success: true,
      data: availability
    })

  } catch (error) {
    console.error('Error checking availability:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      },
      { status: 500 }
    )
  }
}

// =============================================
// Example: Deduct Inventory
// POST /api/inventory-enhanced/deduct
// =============================================
export async function deductInventory(request: NextRequest) {
  try {
    const body = await request.json()
    const { order_id, restaurant_id, items } = body

    if (!order_id || !restaurant_id || !items || !Array.isArray(items)) {
      return NextResponse.json(
        { error: 'order_id, restaurant_id, and items array are required' },
        { status: 400 }
      )
    }

    const result = await enhancedInventoryService.deductInventoryForOrder(
      order_id,
      restaurant_id,
      items
    )

    return NextResponse.json({
      success: result.success,
      data: {
        items_processed: result.totalItemsProcessed,
        ingredients_deducted: result.totalIngredientsDeducted,
        warnings: result.warnings,
        errors: result.errors
      }
    })

  } catch (error) {
    console.error('Error deducting inventory:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      },
      { status: 500 }
    )
  }
}

// =============================================
// Example: Get Recipe for Portion
// GET /api/inventory-enhanced/recipe
// =============================================
export async function getRecipe(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const dishId = searchParams.get('dish_id')
    const portion = searchParams.get('portion') || 'Medium'

    if (!dishId) {
      return NextResponse.json(
        { error: 'dish_id is required' },
        { status: 400 }
      )
    }

    const recipe = await enhancedInventoryService.getRecipeForPortion(
      dishId,
      portion
    )

    return NextResponse.json({
      success: true,
      data: {
        dish_id: dishId,
        portion,
        ingredients: recipe
      }
    })

  } catch (error) {
    console.error('Error fetching recipe:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      },
      { status: 500 }
    )
  }
}

// =============================================
// Example: Get Popular Portions Analytics
// GET /api/inventory-enhanced/analytics/popular-portions
// =============================================
export async function getPopularPortions(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const restaurantId = searchParams.get('restaurant_id')
    const startDate = searchParams.get('start_date')
    const endDate = searchParams.get('end_date')

    if (!restaurantId) {
      return NextResponse.json(
        { error: 'restaurant_id is required' },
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
      data: popularPortions
    })

  } catch (error) {
    console.error('Error fetching popular portions:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      },
      { status: 500 }
    )
  }
}

// =============================================
// USAGE EXAMPLES
// =============================================

/*

1. GET PORTIONS FOR RESTAURANT
   GET /api/inventory-enhanced/portions?restaurant_id=xxx
   
   Response:
   {
     "success": true,
     "data": [
       { "label": "Small", "multiplier": 0.6, "is_default": false },
       { "label": "Medium", "multiplier": 1.0, "is_default": true },
       { "label": "Large", "multiplier": 1.4, "is_default": false }
     ]
   }

2. CREATE/UPDATE PORTION
   POST /api/inventory-enhanced/portions
   Body: {
     "restaurant_id": "xxx",
     "label": "XL",
     "multiplier": 1.8,
     "is_default": false,
     "sort_order": 4
   }

3. CHECK ORDER AVAILABILITY
   POST /api/inventory-enhanced/check-availability
   Body: {
     "restaurant_id": "xxx",
     "items": [
       {
         "menu_item_id": "dish-123",
         "quantity": 2,
         "selected_option": { "label": "Large" }
       }
     ]
   }
   
   Response:
   {
     "success": true,
     "data": {
       "available": true,
       "unavailableItems": []
     }
   }

4. DEDUCT INVENTORY
   POST /api/inventory-enhanced/deduct
   Body: {
     "order_id": "order-123",
     "restaurant_id": "xxx",
     "items": [
       {
         "menu_item_id": "dish-123",
         "quantity": 2,
         "selected_option": { "label": "Large" }
       }
     ]
   }
   
   Response:
   {
     "success": true,
     "data": {
       "items_processed": 1,
       "ingredients_deducted": 4,
       "warnings": [],
       "errors": []
     }
   }

5. GET RECIPE FOR PORTION
   GET /api/inventory-enhanced/recipe?dish_id=xxx&portion=Large
   
   Response:
   {
     "success": true,
     "data": {
       "dish_id": "xxx",
       "portion": "Large",
       "ingredients": [
         { "ingredient_name": "Chicken", "calculated_quantity": 280, "unit": "g" },
         { "ingredient_name": "Rice", "calculated_quantity": 210, "unit": "g" }
       ]
     }
   }

6. GET POPULAR PORTIONS
   GET /api/inventory-enhanced/analytics/popular-portions?restaurant_id=xxx&start_date=2024-01-01&end_date=2024-12-31
   
   Response:
   {
     "success": true,
     "data": [
       { "portion_label": "Medium", "order_count": 450, "total_quantity": 892 },
       { "portion_label": "Large", "order_count": 320, "total_quantity": 654 }
     ]
   }

*/
