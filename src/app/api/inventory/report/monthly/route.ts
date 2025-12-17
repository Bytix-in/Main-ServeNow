import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const restaurantId = searchParams.get('restaurant_id')
    const month = searchParams.get('month')
    const year = searchParams.get('year')

    // Validation
    if (!restaurantId || !month || !year) {
      return NextResponse.json(
        { error: 'Missing required parameters: restaurant_id, month, year' },
        { status: 400 }
      )
    }

    const monthNum = parseInt(month)
    const yearNum = parseInt(year)

    if (monthNum < 1 || monthNum > 12) {
      return NextResponse.json(
        { error: 'Month must be between 1 and 12' },
        { status: 400 }
      )
    }

    if (yearNum < 2000 || yearNum > 2100) {
      return NextResponse.json(
        { error: 'Invalid year' },
        { status: 400 }
      )
    }

    // Generate comprehensive report data
    const reportData = await generateReportData(restaurantId, monthNum, yearNum)

    return NextResponse.json({
      success: true,
      data: reportData
    })
  } catch (error) {
    console.error('Error generating monthly report:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}


async function generateReportData(restaurantId: string, monthNum: number, yearNum: number) {
  const startDate = new Date(yearNum, monthNum - 1, 1)
  const endDate = new Date(yearNum, monthNum, 0, 23, 59, 59)

  // Fetch batches
  const { data: batches } = await supabaseAdmin
    .from('inventory_batches')
    .select('*, inventory_items!inner(item_name, unit, category)')
    .eq('restaurant_id', restaurantId)
    .gte('purchase_date', startDate.toISOString())
    .lte('purchase_date', endDate.toISOString())
    .order('purchase_date', { ascending: true })
    .order('created_at', { ascending: true })

  // Fetch consumption
  const { data: consumption } = await supabaseAdmin
    .from('inventory_consumption')
    .select('*, inventory_items!inner(item_name, unit, category)')
    .eq('restaurant_id', restaurantId)
    .gte('consumption_date', startDate.toISOString())
    .lte('consumption_date', endDate.toISOString())

  // Calculate summary
  const totalPurchases = batches?.length || 0
  const totalPurchaseValue = batches?.reduce((s, b) => s + (b.quantity_purchased * b.purchase_price_per_unit), 0) || 0
  const totalConsumption = consumption?.reduce((s, c) => s + c.quantity_consumed, 0) || 0
  const totalConsumptionValue = consumption?.reduce((s, c) => s + c.total_cost, 0) || 0

  // Format batches
  const formattedBatches = batches?.map(b => ({
    id: b.id,
    purchase_date: b.purchase_date,
    item_name: b.inventory_items.item_name,
    quantity_purchased: b.quantity_purchased,
    unit: b.inventory_items.unit,
    purchase_price_per_unit: b.purchase_price_per_unit,
    total_value: b.quantity_purchased * b.purchase_price_per_unit,
    quantity_remaining: b.quantity_remaining,
    category: b.inventory_items.category
  })) || []

  // Calculate item summary
  const itemMap = new Map()
  
  batches?.forEach(b => {
    const key = b.item_id
    if (!itemMap.has(key)) {
      itemMap.set(key, {
        item_id: b.item_id,
        item_name: b.inventory_items.item_name,
        category: b.inventory_items.category,
        unit: b.inventory_items.unit,
        purchased: 0,
        consumed: 0,
        purchase_value: 0
      })
    }
    const item = itemMap.get(key)
    item.purchased += b.quantity_purchased
    item.purchase_value += b.quantity_purchased * b.purchase_price_per_unit
  })

  consumption?.forEach(c => {
    const key = c.item_id
    if (itemMap.has(key)) {
      const item = itemMap.get(key)
      item.consumed += c.quantity_consumed
    }
  })

  const itemSummary = Array.from(itemMap.values()).map(item => ({
    ...item,
    balance: item.purchased - item.consumed,
    average_price: item.purchased > 0 ? item.purchase_value / item.purchased : 0
  }))

  // Calculate category breakdown
  const categoryMap = new Map()
  
  batches?.forEach(b => {
    const cat = b.inventory_items.category
    if (!categoryMap.has(cat)) {
      categoryMap.set(cat, { category: cat, purchased: 0, consumed: 0, value: 0 })
    }
    const catData = categoryMap.get(cat)
    catData.purchased += b.quantity_purchased
    catData.value += b.quantity_purchased * b.purchase_price_per_unit
  })

  consumption?.forEach(c => {
    const cat = c.inventory_items.category
    if (categoryMap.has(cat)) {
      const catData = categoryMap.get(cat)
      catData.consumed += c.quantity_consumed
    }
  })

  const categoryBreakdown = Array.from(categoryMap.values())

  return {
    summary: {
      totalPurchases,
      totalPurchaseValue,
      totalConsumption,
      totalConsumptionValue
    },
    batches: formattedBatches,
    itemSummary,
    categoryBreakdown
  }
}
