import { NextRequest, NextResponse } from 'next/server'
import { listInventory, createInventoryItem } from '@/lib/inventory-service'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const restaurantId = searchParams.get('restaurant_id')
    const category = searchParams.get('category') || undefined
    const q = searchParams.get('q') || undefined
    if (!restaurantId) return NextResponse.json({ error: 'restaurant_id is required' }, { status: 400 })
    const items = await listInventory(restaurantId, category, q)
    return NextResponse.json({ success: true, items })
  } catch (e: any) {
    return NextResponse.json({ success: false, error: e?.message || 'Unknown error' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    // Basic role check: require X-Role header owner/manager (extend with auth later)
    const role = request.headers.get('x-role') || 'restaurant'
    if (!['owner','manager','admin'].includes(role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const body = await request.json()
    const required = ['restaurant_id', 'item_name', 'category', 'unit']
    const missing = required.filter(k => !body[k])
    if (missing.length) return NextResponse.json({ error: `Missing: ${missing.join(', ')}` }, { status: 400 })
    const item = await createInventoryItem({
      restaurant_id: body.restaurant_id,
      branch_id: body.branch_id || null,
      item_name: body.item_name,
      category: body.category,
      unit: body.unit,
      quantity_available: Number(body.quantity_available || 0),
      unit_price: body.unit_price ? Number(body.unit_price) : 0,
      minimum_threshold: Number(body.minimum_threshold || 0),
      supplier_id: body.supplier_id || null,
      status: body.status || 'active',
      expiry_date: body.expiry_date || null
    } as any)
    return NextResponse.json({ success: true, item })
  } catch (e: any) {
    return NextResponse.json({ success: false, error: e?.message || 'Unknown error' }, { status: 500 })
  }
}


