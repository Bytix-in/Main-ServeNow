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