import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { autoRefreshToken: false, persistSession: false } }
)

export async function POST(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const restaurantId = searchParams.get('restaurant_id')

    if (!restaurantId) {
      return NextResponse.json({ error: 'restaurant_id is required' }, { status: 400 })
    }

    // Get the first inventory item
    const { data: inventoryItems, error: itemsError } = await supabaseAdmin
      .from('inventory_items')
      .select('item_id, item_name')
      .eq('restaurant_id', restaurantId)
      .limit(1)

    if (itemsError) {
      throw new Error(`Failed to fetch inventory items: ${itemsError.message}`)
    }

    if (!inventoryItems || inventoryItems.length === 0) {
      return NextResponse.json({
        success: false,
        error: 'No inventory items found. Please add inventory items first.',
        suggestion: 'Go to Inventory Management → Items → Add Item'
      })
    }

    const testItem = inventoryItems[0]

    // Create a test stock log
    const { data: stockLog, error: logError } = await supabaseAdmin
      .from('stock_logs')
      .insert({
        item_id: testItem.item_id,
        restaurant_id: restaurantId,
        change_type: 'used',
        quantity_changed: 1.0,
        reason: 'Test stock log - Manual test',
        timestamp: new Date().toISOString()
      })
      .select()
      .single()

    if (logError) {
      throw new Error(`Failed to create stock log: ${logError.message}`)
    }

    // Test inventory deduction
    const { deductInventoryForOrder } = await import('@/lib/inventory-service')
    
    // Get a menu item to test with
    const { data: menuItems, error: menuError } = await supabaseAdmin
      .from('menu_items')
      .select('id, name')
      .eq('restaurant_id', restaurantId)
      .limit(1)

    if (menuError || !menuItems || menuItems.length === 0) {
      return NextResponse.json({
        success: true,
        message: 'Test stock log created successfully',
        stockLog,
        inventoryItem: testItem,
        note: 'No menu items found to test inventory deduction'
      })
    }

    const testMenuItem = menuItems[0]

    try {
      const { improvedInventoryService } = await import('@/lib/improved-inventory-service')
      await improvedInventoryService.deductInventoryForOrder(
        restaurantId,
        'test-order-' + Date.now(), // Generate a test order ID
        [{
          menu_item_id: testMenuItem.id,
          quantity: 1,
          selected_option: {
            label: 'Test',
            multiplier: 1.0
          }
        }]
      )

      return NextResponse.json({
        success: true,
        message: 'Test completed successfully',
        stockLog,
        inventoryItem: testItem,
        menuItem: testMenuItem,
        deductionResult: 'Inventory deduction successful'
      })
    } catch (deductionError: any) {
      return NextResponse.json({
        success: true,
        message: 'Test stock log created, but inventory deduction failed',
        stockLog,
        inventoryItem: testItem,
        menuItem: testMenuItem,
        deductionError: deductionError.message
      })
    }

  } catch (error: any) {
    console.error('Test inventory error:', error)
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    )
  }
}


