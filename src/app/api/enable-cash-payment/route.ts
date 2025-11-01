import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

// Create admin client for database operations
const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  }
)

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { restaurant_id, enabled } = body

    if (!restaurant_id) {
      return NextResponse.json(
        { 
          success: false,
          error: 'Restaurant ID is required' 
        },
        { status: 400 }
      )
    }

    // Check if payment settings exist
    const { data: existingSettings } = await supabaseAdmin
      .from('payment_settings')
      .select('id')
      .eq('restaurant_id', restaurant_id)
      .maybeSingle()

    let result

    if (existingSettings) {
      // Update existing settings
      const { data, error } = await supabaseAdmin
        .from('payment_settings')
        .update({
          cash_payment_enabled: enabled !== undefined ? enabled : true,
          updated_at: new Date().toISOString()
        })
        .eq('restaurant_id', restaurant_id)
        .select()
        .single()

      if (error) throw error
      result = data
    } else {
      // Create new settings with cash payment enabled
      const { data, error } = await supabaseAdmin
        .from('payment_settings')
        .insert({
          restaurant_id,
          payment_gateway: 'razorpay',
          payment_mode: 'test',
          is_payment_enabled: false,
          cash_payment_enabled: enabled !== undefined ? enabled : true,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })
        .select()
        .single()

      if (error) throw error
      result = data
    }

    return NextResponse.json({
      success: true,
      message: `Cash payments ${result.cash_payment_enabled ? 'enabled' : 'disabled'} successfully`,
      data: result
    })

  } catch (error: any) {
    console.error('Error enabling cash payment:', error)
    return NextResponse.json(
      { 
        success: false,
        error: 'Failed to update cash payment settings',
        details: error.message
      },
      { status: 500 }
    )
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const restaurant_id = searchParams.get('restaurant_id')

    if (!restaurant_id) {
      return NextResponse.json(
        { 
          success: false,
          error: 'Restaurant ID is required' 
        },
        { status: 400 }
      )
    }

    const { data, error } = await supabaseAdmin
      .from('payment_settings')
      .select('cash_payment_enabled')
      .eq('restaurant_id', restaurant_id)
      .maybeSingle()

    if (error) throw error

    return NextResponse.json({
      success: true,
      cash_payment_enabled: data?.cash_payment_enabled ?? true // Default to true if no settings
    })

  } catch (error: any) {
    console.error('Error fetching cash payment status:', error)
    return NextResponse.json(
      { 
        success: false,
        error: 'Failed to fetch cash payment status',
        details: error.message
      },
      { status: 500 }
    )
  }
}
