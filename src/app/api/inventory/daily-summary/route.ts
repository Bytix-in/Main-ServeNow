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
    const dateParam = searchParams.get('date') // optional YYYY-MM-DD
    if (!restaurantId) return NextResponse.json({ error: 'restaurant_id is required' }, { status: 400 })

    const target = dateParam ? new Date(dateParam + 'T00:00:00Z') : new Date()
    // Calculate previous day UTC range
    const start = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth(), target.getUTCDate() - 1, 0, 0, 0))
    const end = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth(), target.getUTCDate(), 0, 0, 0))

    const { data: logs, error } = await supabaseAdmin
      .from('stock_logs')
      .select('change_type, quantity_changed, cost')
      .eq('restaurant_id', restaurantId)
      .gte('timestamp', start.toISOString())
      .lt('timestamp', end.toISOString())

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })

    const totals = (logs || []).reduce((acc: any, l: any) => {
      const qty = Number(l.quantity_changed) || 0
      const cost = Number(l.cost) || 0
      if (l.change_type === 'used') { acc.used_qty += qty; acc.used_cost += cost }
      if (l.change_type === 'purchase') { acc.purchased_qty += qty; acc.purchased_cost += cost }
      if (l.change_type === 'wastage') { acc.wastage_qty += qty; acc.wastage_cost += cost }
      if (l.change_type === 'adjustment') { acc.adjustment_qty += qty }
      return acc
    }, { used_qty: 0, used_cost: 0, purchased_qty: 0, purchased_cost: 0, wastage_qty: 0, wastage_cost: 0, adjustment_qty: 0 })

    return NextResponse.json({
      success: true,
      date: start.toISOString().slice(0,10),
      summary: totals
    })
  } catch (e: any) {
    return NextResponse.json({ success: false, error: e?.message || 'Unknown error' }, { status: 500 })
  }
}





