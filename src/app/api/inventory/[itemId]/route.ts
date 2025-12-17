import { NextRequest, NextResponse } from 'next/server'
import { improvedInventoryService } from '@/lib/improved-inventory-service'

export async function GET(
  request: NextRequest,
  { params }: { params: { itemId: string } }
) {
  try {
    const { searchParams } = new URL(request.url)
    const restaurantId = searchParams.get('restaurant_id')
    
    if (!restaurantId) {
      return NextResponse.json(
        { error: 'restaurant_id is required' },
        { status: 400 }
      )
    }

    const items = await improvedInventoryService.getInventoryItems(restaurantId, {
      // Filter by item_id in the service if needed
    })
    
    const item = items.find(i => i.item_id === params.itemId)
    
    if (!item) {
      return NextResponse.json(
        { error: 'Item not found' },
        { status: 404 }
      )
    }

    return NextResponse.json({ success: true, item })
  } catch (error) {
    return NextResponse.json(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      },
      { status: 500 }
    )
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { itemId: string } }
) {
  try {
    const role = request.headers.get('x-role') || 'restaurant'
    if (!['owner', 'manager', 'admin'].includes(role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const body = await request.json()
    const { restaurant_id, ...itemData } = body

    if (!restaurant_id) {
      return NextResponse.json(
        { error: 'restaurant_id is required' },
        { status: 400 }
      )
    }

    const updatedItem = await improvedInventoryService.upsertInventoryItem(
      restaurant_id,
      { ...itemData, item_id: params.itemId }
    )

    // Check for low stock after item update and send notification if needed
    try {
      const { checkAndNotifyLowStock } = await import('@/lib/inventory-alerts')
      await checkAndNotifyLowStock(restaurant_id, 'item_update')
    } catch (emailError) {
      console.error('Failed to send low stock notification after item update:', emailError)
      // Don't throw error - email failure shouldn't break item update
    }

    return NextResponse.json({ success: true, item: updatedItem })
  } catch (error) {
    return NextResponse.json(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      },
      { status: 500 }
    )
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: { itemId: string } }
) {
  try {
    const role = request.headers.get('x-role') || 'restaurant'
    if (!['owner', 'manager', 'admin'].includes(role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const body = await request.json()
    const { restaurant_id, quantity_change, reason } = body

    if (!restaurant_id || typeof quantity_change !== 'number') {
      return NextResponse.json(
        { error: 'restaurant_id and quantity_change are required' },
        { status: 400 }
      )
    }

    const updatedItem = await improvedInventoryService.updateItemQuantity(
      params.itemId,
      restaurant_id,
      quantity_change,
      reason || 'Manual adjustment'
    )

    // Check for low stock after quantity update and send notification if needed
    try {
      const { checkAndNotifyLowStock } = await import('@/lib/inventory-alerts')
      await checkAndNotifyLowStock(restaurant_id, 'quantity_update')
    } catch (emailError) {
      console.error('Failed to send low stock notification after inventory update:', emailError)
      // Don't throw error - email failure shouldn't break inventory update
    }

    return NextResponse.json({ success: true, item: updatedItem })
  } catch (error) {
    return NextResponse.json(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { itemId: string } }
) {
  try {
    const role = request.headers.get('x-role') || 'restaurant'
    if (!['owner', 'manager', 'admin'].includes(role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const { searchParams } = new URL(request.url)
    const restaurantId = searchParams.get('restaurant_id')
    
    if (!restaurantId) {
      return NextResponse.json(
        { error: 'restaurant_id is required' },
        { status: 400 }
      )
    }

    // Delete all related records in the correct order
    const { createClient } = await import('@supabase/supabase-js')
    const supabaseAdmin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      { auth: { autoRefreshToken: false, persistSession: false } }
    )

    // 1. Delete from inventory_deduction_details (references ingredient_id)
    const { error: deductionDetailsError } = await supabaseAdmin
      .from('inventory_deduction_details')
      .delete()
      .eq('ingredient_id', params.itemId)

    if (deductionDetailsError) {
      console.error('Error deleting deduction details:', deductionDetailsError)
    }

    // 2. Get all batches for this item
    const { data: batches } = await supabaseAdmin
      .from('inventory_batches')
      .select('id')
      .eq('item_id', params.itemId)
      .eq('restaurant_id', restaurantId)

    // 3. Delete consumption records for all batches
    if (batches && batches.length > 0) {
      const batchIds = batches.map(b => b.id)
      
      const { error: consumptionDeleteError } = await supabaseAdmin
        .from('inventory_consumption')
        .delete()
        .in('batch_id', batchIds)

      if (consumptionDeleteError) {
        console.error('Error deleting consumption records:', consumptionDeleteError)
      }

      // 4. Delete the batches
      const { error: batchDeleteError } = await supabaseAdmin
        .from('inventory_batches')
        .delete()
        .eq('item_id', params.itemId)
        .eq('restaurant_id', restaurantId)

      if (batchDeleteError) {
        console.error('Error deleting batches:', batchDeleteError)
        return NextResponse.json(
          { error: 'Failed to delete item batches. Please try again.' },
          { status: 500 }
        )
      }
    }

    // 5. Delete from recipes (if item is used as ingredient)
    const { error: recipesError } = await supabaseAdmin
      .from('recipes')
      .delete()
      .eq('ingredient_id', params.itemId)

    if (recipesError) {
      console.error('Error deleting recipes:', recipesError)
    }

    // 6. Delete from stock_logs
    const { error: stockLogsError } = await supabaseAdmin
      .from('stock_logs')
      .delete()
      .eq('item_id', params.itemId)
      .eq('restaurant_id', restaurantId)

    if (stockLogsError) {
      console.error('Error deleting stock logs:', stockLogsError)
    }

    // 7. Finally delete the inventory item
    await improvedInventoryService.deleteInventoryItem(params.itemId, restaurantId)

    return NextResponse.json({ success: true, message: 'Item deleted successfully' })
  } catch (error) {
    return NextResponse.json(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      },
      { status: 500 }
    )
  }
}