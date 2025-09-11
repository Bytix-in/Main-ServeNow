import { NextRequest, NextResponse } from 'next/server'
import { getInventoryItem, updateInventoryItem, deleteInventoryItem } from '@/lib/inventory-service'

export async function GET(request: NextRequest, { params }: { params: { itemId: string } }) {
  try {
    const { searchParams } = new URL(request.url)
    const restaurantId = searchParams.get('restaurant_id')
    if (!restaurantId) return NextResponse.json({ error: 'restaurant_id is required' }, { status: 400 })
    const item = await getInventoryItem(restaurantId, params.itemId)
    return NextResponse.json({ success: true, item })
  } catch (e: any) {
    return NextResponse.json({ success: false, error: e?.message || 'Unknown error' }, { status: 500 })
  }
}

export async function PUT(request: NextRequest, { params }: { params: { itemId: string } }) {
  try {
    const role = request.headers.get('x-role') || 'restaurant'
    if (!['owner','manager','admin'].includes(role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const body = await request.json()
    const item = await updateInventoryItem(params.itemId, {
      item_name: body.item_name,
      category: body.category,
      unit: body.unit,
      quantity_available: body.quantity_available !== undefined ? Number(body.quantity_available) : undefined,
      unit_price: body.unit_price !== undefined ? Number(body.unit_price) : undefined,
      minimum_threshold: body.minimum_threshold !== undefined ? Number(body.minimum_threshold) : undefined,
      supplier_id: body.supplier_id,
      status: body.status,
      expiry_date: body.expiry_date
    } as any)
    return NextResponse.json({ success: true, item })
  } catch (e: any) {
    return NextResponse.json({ success: false, error: e?.message || 'Unknown error' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: { params: { itemId: string } }) {
  try {
    const role = request.headers.get('x-role') || 'restaurant'
    if (!['owner','manager','admin'].includes(role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const { searchParams } = new URL(request.url)
    const restaurantId = searchParams.get('restaurant_id')
    if (!restaurantId) return NextResponse.json({ error: 'restaurant_id is required' }, { status: 400 })
    await deleteInventoryItem(params.itemId, restaurantId)
    return NextResponse.json({ success: true })
  } catch (e: any) {
    return NextResponse.json({ success: false, error: e?.message || 'Unknown error' }, { status: 500 })
  }
}


