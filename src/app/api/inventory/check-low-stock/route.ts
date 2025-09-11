import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { sendLowStockNotification } from '@/lib/email-service'

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { autoRefreshToken: false, persistSession: false } }
)

export async function POST(request: NextRequest) {
  try {
    const { restaurant_id } = await request.json()

    if (!restaurant_id) {
      return NextResponse.json({ error: 'restaurant_id is required' }, { status: 400 })
    }

    // Get restaurant details
    const { data: restaurant, error: restaurantError } = await supabaseAdmin
      .from('restaurants')
      .select('name, email')
      .eq('id', restaurant_id)
      .single()

    if (restaurantError || !restaurant) {
      return NextResponse.json({ error: 'Restaurant not found' }, { status: 404 })
    }

    // Get all inventory items first, then filter for low stock
    const { data: allItems, error: itemsError } = await supabaseAdmin
      .from('inventory_items')
      .select('item_name, quantity_available, minimum_threshold, unit')
      .eq('restaurant_id', restaurant_id)
      .eq('status', 'active')

    if (itemsError) {
      throw new Error(`Failed to fetch inventory items: ${itemsError.message}`)
    }

    // Filter for low stock items in JavaScript
    const lowStockItems = allItems?.filter(item => 
      Number(item.quantity_available) <= Number(item.minimum_threshold)
    ) || []

    if (lowStockItems.length === 0) {
      return NextResponse.json({
        success: true,
        message: 'No low stock items found',
        lowStockCount: 0
      })
    }

    // Send email notification
    const emailResult = await sendLowStockNotification(
      restaurant.email,
      restaurant.name,
      lowStockItems
    )

    if (!emailResult.success) {
      console.error('Email notification failed:', emailResult.error)
      return NextResponse.json({
        success: false,
        error: 'Failed to send email notification',
        details: emailResult.error,
        lowStockItems: lowStockItems
      }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      message: 'Low stock notification sent successfully',
      lowStockCount: lowStockItems.length,
      lowStockItems: lowStockItems,
      emailResult: emailResult
    })

  } catch (error: any) {
    console.error('Check low stock error:', error)
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    )
  }
}

// GET endpoint to check low stock without sending email
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const restaurant_id = searchParams.get('restaurant_id')

    if (!restaurant_id) {
      return NextResponse.json({ error: 'restaurant_id is required' }, { status: 400 })
    }

    // Get all inventory items first, then filter for low stock
    const { data: allItems, error: itemsError } = await supabaseAdmin
      .from('inventory_items')
      .select('item_name, quantity_available, minimum_threshold, unit')
      .eq('restaurant_id', restaurant_id)
      .eq('status', 'active')

    if (itemsError) {
      throw new Error(`Failed to fetch inventory items: ${itemsError.message}`)
    }

    // Filter for low stock items in JavaScript
    const lowStockItems = allItems?.filter(item => 
      Number(item.quantity_available) <= Number(item.minimum_threshold)
    ) || []

    return NextResponse.json({
      success: true,
      lowStockCount: lowStockItems.length,
      lowStockItems: lowStockItems
    })

  } catch (error: any) {
    console.error('Check low stock error:', error)
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    )
  }
}