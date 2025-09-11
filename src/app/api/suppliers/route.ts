import { NextRequest, NextResponse } from 'next/server'
import { listSuppliers, upsertSupplier, deleteSupplier } from '@/lib/inventory-service'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const restaurantId = searchParams.get('restaurant_id')
    if (!restaurantId) return NextResponse.json({ error: 'restaurant_id is required' }, { status: 400 })
    const suppliers = await listSuppliers(restaurantId)
    return NextResponse.json({ success: true, suppliers })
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
    if (!body.restaurant_id || !body.name) return NextResponse.json({ error: 'restaurant_id and name are required' }, { status: 400 })
    const supplier = await upsertSupplier(body)
    return NextResponse.json({ success: true, supplier })
  } catch (e: any) {
    return NextResponse.json({ success: false, error: e?.message || 'Unknown error' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const role = request.headers.get('x-role') || 'restaurant'
    if (!['owner','manager','admin'].includes(role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const { searchParams } = new URL(request.url)
    const supplierId = searchParams.get('supplier_id')
    const restaurantId = searchParams.get('restaurant_id')
    if (!supplierId || !restaurantId) return NextResponse.json({ error: 'supplier_id and restaurant_id are required' }, { status: 400 })
    await deleteSupplier(supplierId, restaurantId)
    return NextResponse.json({ success: true })
  } catch (e: any) {
    return NextResponse.json({ success: false, error: e?.message || 'Unknown error' }, { status: 500 })
  }
}


