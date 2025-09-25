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
    console.log('Test email API called')
    
    const { searchParams } = new URL(request.url)
    const restaurant_id = searchParams.get('restaurant_id')

    console.log('Restaurant ID:', restaurant_id)

    if (!restaurant_id) {
      return NextResponse.json({ error: 'restaurant_id is required' }, { status: 400 })
    }

    // Get restaurant details
    console.log('Fetching restaurant details...')
    const { data: restaurant, error: restaurantError } = await supabaseAdmin
      .from('restaurants')
      .select('name, email')
      .eq('id', restaurant_id)
      .single()

    console.log('Restaurant data:', restaurant)
    console.log('Restaurant error:', restaurantError)

    if (restaurantError || !restaurant) {
      return NextResponse.json({ error: 'Restaurant not found', details: restaurantError }, { status: 404 })
    }

    if (!restaurant.email) {
      return NextResponse.json({ error: 'Restaurant email not found' }, { status: 400 })
    }

    console.log('Sending test email to:', restaurant.email)

    // Send test email with sample data regardless of actual stock levels
    const testLowStockItems = [
      {
        item_name: 'Rice',
        quantity_available: 2,
        unit: 'kg',
        minimum_threshold: 5
      },
      {
        item_name: 'Chicken',
        quantity_available: 1,
        unit: 'kg', 
        minimum_threshold: 3
      },
      {
        item_name: 'Onions',
        quantity_available: 0.5,
        unit: 'kg',
        minimum_threshold: 2
      }
    ]

    console.log('Calling sendLowStockNotification...')
    const emailResult = await sendLowStockNotification(
      restaurant.email,
      restaurant.name,
      testLowStockItems
    )

    console.log('Email result:', emailResult)

    if (!emailResult.success) {
      console.error('Email failed:', emailResult.error)
      return NextResponse.json({
        success: false,
        error: 'Failed to send test email',
        details: emailResult.error
      }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      message: 'Test email sent successfully',
      recipient: restaurant.email,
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


