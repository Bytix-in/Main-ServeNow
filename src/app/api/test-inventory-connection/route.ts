import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { autoRefreshToken: false, persistSession: false } }
)

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const restaurantId = searchParams.get('restaurant_id')

    if (!restaurantId) {
      return NextResponse.json({ error: 'restaurant_id is required' }, { status: 400 })
    }

    // Test 1: Check if inventory_items table exists and is accessible
    const { data: inventoryItems, error: itemsError } = await supabaseAdmin
      .from('inventory_items')
      .select('item_id, item_name, category, unit, quantity_available, minimum_threshold, unit_price, status')
      .eq('restaurant_id', restaurantId)
      .limit(5)

    if (itemsError) {
      return NextResponse.json({
        success: false,
        error: 'Inventory table access failed',
        details: itemsError.message,
        suggestion: 'The inventory_items table may not exist or have permission issues'
      })
    }

    // Test 2: Check if stock_logs table exists
    const { data: stockLogs, error: logsError } = await supabaseAdmin
      .from('stock_logs')
      .select('log_id, item_id, change_type, quantity_changed')
      .eq('restaurant_id', restaurantId)
      .limit(5)

    if (logsError) {
      return NextResponse.json({
        success: false,
        error: 'Stock logs table access failed',
        details: logsError.message,
        suggestion: 'The stock_logs table may not exist or have permission issues'
      })
    }

    // Test 3: Check if recipes table exists
    const { data: recipes, error: recipesError } = await supabaseAdmin
      .from('recipes')
      .select('recipe_id, dish_id, ingredient_id, quantity_required')
      .eq('restaurant_id', restaurantId)
      .limit(5)

    if (recipesError) {
      return NextResponse.json({
        success: false,
        error: 'Recipes table access failed',
        details: recipesError.message,
        suggestion: 'The recipes table may not exist or have permission issues'
      })
    }

    // Test 4: Check if we can create a test inventory item
    const testItem = {
      restaurant_id: restaurantId,
      item_name: 'Test Item - Connection Check',
      category: 'Test',
      unit: 'pieces',
      quantity_available: 1,
      unit_price: 0,
      minimum_threshold: 0,
      status: 'active'
    }

    const { data: createdItem, error: createError } = await supabaseAdmin
      .from('inventory_items')
      .insert(testItem)
      .select()
      .single()

    if (createError) {
      return NextResponse.json({
        success: false,
        error: 'Cannot create inventory items',
        details: createError.message,
        suggestion: 'Check if you have proper permissions to insert into inventory_items table'
      })
    }

    // Clean up test item
    await supabaseAdmin
      .from('inventory_items')
      .delete()
      .eq('item_id', createdItem.item_id)

    return NextResponse.json({
      success: true,
      message: 'Inventory system is properly connected and functional',
      data: {
        inventoryItemsCount: inventoryItems?.length || 0,
        stockLogsCount: stockLogs?.length || 0,
        recipesCount: recipes?.length || 0,
        canCreateItems: true,
        tables: {
          inventory_items: 'OK',
          stock_logs: 'OK',
          recipes: 'OK'
        }
      }
    })

  } catch (error: any) {
    console.error('Inventory connection test failed:', error)
    return NextResponse.json({
      success: false,
      error: 'Inventory connection test failed',
      details: error.message,
      suggestion: 'Check your Supabase configuration and database setup'
    }, { status: 500 })
  }
}

