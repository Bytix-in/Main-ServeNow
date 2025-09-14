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

    const diagnostics = {
      restaurant_id: restaurantId,
      timestamp: new Date().toISOString(),
      issues: [] as string[],
      recommendations: [] as string[],
      data: {} as any
    }

    // Check 1: Inventory items exist
    const { data: inventoryItems, error: itemsError } = await supabaseAdmin
      .from('inventory_items')
      .select('item_id, item_name, category, quantity_available, minimum_threshold')
      .eq('restaurant_id', restaurantId)
      .limit(10)

    if (itemsError) {
      diagnostics.issues.push(`❌ Cannot access inventory_items table: ${itemsError.message}`)
    } else if (!inventoryItems || inventoryItems.length === 0) {
      diagnostics.issues.push('❌ No inventory items found')
      diagnostics.recommendations.push('Add inventory items in Inventory Management → Items')
    } else {
      diagnostics.data.inventoryItemsCount = inventoryItems.length
      diagnostics.data.sampleInventoryItems = inventoryItems.slice(0, 3)
    }

    // Check 2: Menu items exist
    const { data: menuItems, error: menuError } = await supabaseAdmin
      .from('menu_items')
      .select('id, name, dish_type')
      .eq('restaurant_id', restaurantId)
      .limit(10)

    if (menuError) {
      diagnostics.issues.push(`❌ Cannot access menu_items table: ${menuError.message}`)
    } else if (!menuItems || menuItems.length === 0) {
      diagnostics.issues.push('❌ No menu items found')
      diagnostics.recommendations.push('Add menu items in Menu Management')
    } else {
      diagnostics.data.menuItemsCount = menuItems.length
      diagnostics.data.sampleMenuItems = menuItems.slice(0, 3)
    }

    // Check 3: Recipes exist (CRITICAL)
    const { data: recipes, error: recipesError } = await supabaseAdmin
      .from('recipes')
      .select(`
        recipe_id,
        dish_id,
        ingredient_id,
        quantity_required,
        menu_items(name),
        inventory_items(item_name, unit)
      `)
      .eq('restaurant_id', restaurantId)
      .limit(10)

    if (recipesError) {
      diagnostics.issues.push(`❌ Cannot access recipes table: ${recipesError.message}`)
    } else if (!recipes || recipes.length === 0) {
      diagnostics.issues.push('❌ NO RECIPES FOUND - This is why inventory is not being deducted!')
      diagnostics.recommendations.push('Set up recipes in Inventory Management → Recipes')
      diagnostics.recommendations.push('Link menu items to inventory ingredients with quantities')
    } else {
      diagnostics.data.recipesCount = recipes.length
      diagnostics.data.sampleRecipes = recipes.slice(0, 3)
    }

    // Check 4: Recent orders
    const { data: recentOrders, error: ordersError } = await supabaseAdmin
      .from('orders')
      .select('id, unique_order_id, items, payment_status, created_at')
      .eq('restaurant_id', restaurantId)
      .eq('payment_status', 'completed')
      .order('created_at', { ascending: false })
      .limit(5)

    if (ordersError) {
      diagnostics.issues.push(`❌ Cannot access orders table: ${ordersError.message}`)
    } else if (!recentOrders || recentOrders.length === 0) {
      diagnostics.issues.push('❌ No completed orders found')
      diagnostics.recommendations.push('Place some test orders to see inventory deduction')
    } else {
      diagnostics.data.recentOrdersCount = recentOrders.length
      diagnostics.data.sampleOrder = recentOrders[0]
    }

    // Check 5: Stock logs (to see if deduction is happening)
    const { data: stockLogs, error: logsError } = await supabaseAdmin
      .from('stock_logs')
      .select('log_id, item_id, change_type, quantity_changed, reason, timestamp')
      .eq('restaurant_id', restaurantId)
      .order('timestamp', { ascending: false })
      .limit(10)

    if (logsError) {
      diagnostics.issues.push(`❌ Cannot access stock_logs table: ${logsError.message}`)
    } else {
      diagnostics.data.stockLogsCount = stockLogs?.length || 0
      if (stockLogs && stockLogs.length > 0) {
        diagnostics.data.recentStockLogs = stockLogs.slice(0, 3)
      } else {
        diagnostics.issues.push('❌ No stock logs found - inventory deduction is not working')
      }
    }

    // Check 6: Test a specific order's inventory deduction
    if (recentOrders && recentOrders.length > 0) {
      const testOrder = recentOrders[0]
      const orderItems = Array.isArray(testOrder.items) ? testOrder.items : []
      
      if (orderItems.length > 0) {
        const testItem = orderItems[0]
        const menuItemId = testItem.menu_item_id || testItem.menuItemId || testItem.id || testItem.dish_id
        
        if (menuItemId) {
          // Check if this menu item has recipes
          const { data: itemRecipes, error: itemRecipesError } = await supabaseAdmin
            .from('recipes')
            .select('*')
            .eq('dish_id', menuItemId)
          
          if (itemRecipesError) {
            diagnostics.issues.push(`❌ Error checking recipes for menu item ${menuItemId}: ${itemRecipesError.message}`)
          } else if (!itemRecipes || itemRecipes.length === 0) {
            diagnostics.issues.push(`❌ Menu item ${menuItemId} has no recipes - inventory won't be deducted for this item`)
            diagnostics.recommendations.push(`Create recipes for menu item: ${testItem.dish_name || testItem.name || 'Unknown'}`)
          } else {
            diagnostics.data.testMenuItemRecipes = itemRecipes
          }
        } else {
          diagnostics.issues.push('❌ Test order item has no valid menu_item_id')
        }
      }
    }

    // Overall assessment
    const hasCriticalIssues = diagnostics.issues.some(issue => issue.includes('NO RECIPES FOUND') || issue.includes('Cannot access'))
    const hasRecipes = diagnostics.data.recipesCount > 0
    const hasInventory = diagnostics.data.inventoryItemsCount > 0
    const hasMenuItems = diagnostics.data.menuItemsCount > 0

    if (hasCriticalIssues) {
      diagnostics.recommendations.push('🚨 CRITICAL: Fix the issues above before inventory deduction will work')
    } else if (!hasRecipes) {
      diagnostics.recommendations.push('⚠️ WARNING: No recipes found - inventory deduction requires recipes to be set up')
    } else if (hasRecipes && hasInventory && hasMenuItems) {
      diagnostics.recommendations.push('✅ System looks good - inventory deduction should work')
    }

    return NextResponse.json({
      success: true,
      diagnostics,
      summary: {
        hasInventoryItems: hasInventory,
        hasMenuItems: hasMenuItems,
        hasRecipes: hasRecipes,
        hasStockLogs: diagnostics.data.stockLogsCount > 0,
        criticalIssues: diagnostics.issues.filter(issue => issue.includes('❌')).length,
        recommendations: diagnostics.recommendations.length
      }
    })

  } catch (error: any) {
    console.error('Inventory deduction debug failed:', error)
    return NextResponse.json({
      success: false,
      error: 'Debug failed',
      details: error.message
    }, { status: 500 })
  }
}

