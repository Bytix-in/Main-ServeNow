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
    if (!restaurantId) return NextResponse.json({ error: 'restaurant_id is required' }, { status: 400 })

    const { data: items } = await supabaseAdmin
      .from('inventory_items')
      .select('item_id, item_name, quantity_available, minimum_threshold, unit_price')
      .eq('restaurant_id', restaurantId)

    const low = (items || []).filter(i => Number(i.quantity_available) > 0 && Number(i.quantity_available) <= Number(i.minimum_threshold))
    const out = (items || []).filter(i => Number(i.quantity_available) <= 0)
    const totalSkus = items?.length || 0
    const totalValue = (items || []).reduce((s, i) => s + Number(i.quantity_available) * Number(i.unit_price || 0), 0)

    // Usage past 24h
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
    const { data: logs24h } = await supabaseAdmin
      .from('stock_logs')
      .select('quantity_changed, change_type')
      .eq('restaurant_id', restaurantId)
      .gte('timestamp', since)

    const used24h = (logs24h || []).filter(l => l.change_type === 'used').reduce((s, l) => s + Number(l.quantity_changed), 0)
    const purchased24h = (logs24h || []).filter(l => l.change_type === 'purchase').reduce((s, l) => s + Number(l.quantity_changed), 0)

    return NextResponse.json({
      success: true,
      summary: {
        total_skus: totalSkus,
        total_value: Number(totalValue.toFixed(2)),
        low_stock_count: low.length,
        out_of_stock_count: out.length,
        used_24h: used24h,
        purchased_24h: purchased24h
      },
      low_stock: low.slice(0, 10),
      out_of_stock: out.slice(0, 10)
    })
  } catch (e: any) {
    return NextResponse.json({ success: false, error: e?.message || 'Unknown error' }, { status: 500 })
  }
}





