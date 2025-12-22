// Complete Online Order API - Deducts inventory when order is completed
import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { createClient } from '@supabase/supabase-js'
import { Database } from '@/types/database.types'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!

const supabaseAdmin = createClient<Database>(supabaseUrl, supabaseServiceKey)

/**
 * POST /api/restaurant/orders/:orderId/complete
 * Complete an online order and deduct inventory
 */
export async function POST(
  request: NextRequest,
  { params }: { params: { orderId: string } }
) {
  try {
    const orderId = params.orderId
    const body = await request.json()
    const { restaurant_id } = body

    if (!restaurant_id) {
      return NextResponse.json(
        { success: false, error: 'Restaurant ID is required' },
        { status: 400 }
      )
    }

    // Fetch order
    const { data: order, error: fetchError } = await supabaseAdmin
      .from('orders')
      .select('*')
      .eq('id', orderId)
      .single()

    if (fetchError || !order) {
      return NextResponse.json(
        { success: false, error: 'Order not found' },
        { status: 404 }
      )
    }

    // Verify order belongs to restaurant
    if (order.restaurant_id !== restaurant_id) {
      return NextResponse.json(
        { success: false, error: 'Order does not belong to your restaurant' },
        { status: 403 }
      )
    }

    // Check if inventory has already been deducted
    const { data: existingDeductions, error: checkError } = await supabaseAdmin
      .from('inventory_deduction_log')
      .select('id')
      .eq('order_id', orderId)
      .limit(1)

    if (checkError) {
      console.error('Error checking existing deductions:', checkError)
    }

    const alreadyDeducted = existingDeductions && existingDeductions.length > 0

    if (alreadyDeducted) {
      console.log('Inventory already deducted for order:', orderId)
      return NextResponse.json({
        success: true,
        message: 'Order already completed, inventory already deducted'
      })
    }

    // Deduct inventory
    try {
      const { EnhancedInventoryService } = await import('@/lib/enhanced-inventory-service')
      const inventoryService = new EnhancedInventoryService()
      
      // Parse order items
      let orderItems = []
      if (typeof order.items === 'string') {
        try {
          orderItems = JSON.parse(order.items)
        } catch (parseError) {
          console.error('Failed to parse order items:', parseError)
          orderItems = []
        }
      } else if (Array.isArray(order.items)) {
        orderItems = order.items
      }

      if (orderItems.length > 0) {
        // Map order items to the format expected by inventory service
        const mappedItems = orderItems.map((item: any) => {
          // Extract menu_item_id with all possible field names
          let menuItemId = item.menu_item_id || 
                            item.menuItemId || 
                            item.id || 
                            item.dish_id || 
                            item.dishId ||
                            item.item_id ||
                            item.itemId
          
          // Extract quantity_option_id from composite dish_id if present
          let quantityOptionId = item.quantity_option_id || item.quantityOptionId || null
          let quantityOptionLabel = item.quantity_option_label || item.quantityOptionLabel || null
          
          if (menuItemId && menuItemId.includes('_') && !quantityOptionId) {
            const parts = menuItemId.split('_')
            if (parts.length === 2) {
              menuItemId = parts[0]
              quantityOptionId = parts[1]
            }
          }
          
          return {
            menu_item_id: menuItemId,
            quantity: item.quantity || 1,
            selected_option: item.selected_option || item.selectedOption || null,
            quantity_option_id: quantityOptionId,
            quantity_option_label: quantityOptionLabel,
            portion_multiplier: item.portion_multiplier || item.portionMultiplier || null
          }
        })

        const deductionResult = await inventoryService.deductInventoryForOrder(
          orderId,
          restaurant_id,
          mappedItems
        )
        
        if (!deductionResult.success) {
          console.warn('Inventory deduction had errors:', deductionResult.errors)
          return NextResponse.json({
            success: false,
            error: 'Inventory deduction failed',
            details: deductionResult.errors
          }, { status: 500 })
        }

        console.log('✅ Inventory deducted for online order:', orderId)
        
        return NextResponse.json({
          success: true,
          message: 'Order completed and inventory deducted',
          itemsProcessed: deductionResult.totalItemsProcessed,
          ingredientsDeducted: deductionResult.totalIngredientsDeducted
        })
      } else {
        console.warn('No order items found to deduct inventory')
        return NextResponse.json({
          success: true,
          message: 'Order completed (no items to deduct)'
        })
      }
    } catch (inventoryError: any) {
      console.error('Inventory deduction error:', inventoryError)
      return NextResponse.json({
        success: false,
        error: 'Inventory deduction failed',
        details: inventoryError.message
      }, { status: 500 })
    }

  } catch (error) {
    console.error('Complete order API error:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}
