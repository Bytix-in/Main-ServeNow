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
    const { searchParams } = new URL(request.url)
    const restaurant_id = searchParams.get('restaurant_id')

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

    if (!restaurant.email) {
      return NextResponse.json({ error: 'Restaurant email not found' }, { status: 400 })
    }

    // Build dynamic low stock items from inventory
    const { data: allItems, error: itemsError } = await supabaseAdmin
      .from('inventory_items')
      .select('item_name, quantity_available, minimum_threshold, unit')
      .eq('restaurant_id', restaurant_id)
      .eq('status', 'active')

    if (itemsError) {
      throw new Error(`Failed to fetch inventory items: ${itemsError.message}`)
    }

    const lowStockItems = allItems?.filter(item => 
      Number(item.quantity_available) <= Number(item.minimum_threshold)
    ) || []

    // Send test email with dynamic data; if none, return informative success
    if (lowStockItems.length === 0) {
      return NextResponse.json({
        success: true,
        message: 'No low stock items found to include in test email',
        lowStockCount: 0
      })
    }

    const emailResult = await sendLowStockNotification(
      restaurant.email,
      restaurant.name,
      lowStockItems
    )

    if (!emailResult.success) {
      return NextResponse.json({
        success: false,
        error: 'Failed to send test email',
        details: emailResult.error
      }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      message: 'Test email sent successfully',
      emailResult: emailResult
    })

  } catch (error: any) {
    console.error('Test email error:', error)
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    )
  }
}


