import { NextRequest, NextResponse } from 'next/server'
import { listStockLogs, logStockChange } from '@/lib/inventory-service'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const restaurantId = searchParams.get('restaurant_id')
    const itemId = searchParams.get('item_id') || undefined
    if (!restaurantId) return NextResponse.json({ error: 'restaurant_id is required' }, { status: 400 })
    const logs = await listStockLogs(restaurantId, itemId)
    return NextResponse.json({ success: true, logs })
  } catch (e: any) {
    return NextResponse.json({ success: false, error: e?.message || 'Unknown error' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const role = request.headers.get('x-role') || 'restaurant'
    if (!['owner','manager','admin'].includes(role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const body = await request.json()
    const required = ['item_id', 'restaurant_id', 'change_type', 'quantity_changed']
    const missing = required.filter(k => !body[k])
    if (missing.length) return NextResponse.json({ error: `Missing: ${missing.join(', ')}` }, { status: 400 })
    const log = await logStockChange({
      item_id: body.item_id,
      restaurant_id: body.restaurant_id,
      change_type: body.change_type,
      quantity_changed: Number(body.quantity_changed),
      reason: body.reason || null
    })
    return NextResponse.json({ success: true, log })
  } catch (e: any) {
    return NextResponse.json({ success: false, error: e?.message || 'Unknown error' }, { status: 500 })
  }
}


