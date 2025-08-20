import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { createClient } from '@supabase/supabase-js'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const restaurantId = searchParams.get('restaurant_id')

    if (!restaurantId) {
      return NextResponse.json(
        { error: 'Restaurant ID is required' },
        { status: 400 }
      )
    }

    // First try to fetch with is_active column
    let restaurant, error
    
    try {
      const result = await supabase
        .from('restaurants')
        .select('id, name, restaurant_is_active, status')
        .eq('id', restaurantId)
        .single()
      
      restaurant = result.data
      error = result.error
    } catch (fetchError) {
      error = fetchError
    }

    // If column doesn't exist, try without restaurant_is_active
    if (error && (error.message?.includes('column') || error.code === 'PGRST116')) {
      
      
      const { data: restaurantBasic, error: basicError } = await supabase
        .from('restaurants')
        .select('id, name, status')
        .eq('id', restaurantId)
        .single()

      if (basicError) {
        return NextResponse.json(
          { error: 'Failed to fetch restaurant' },
          { status: 500 }
        )
      }

      if (!restaurantBasic) {
        return NextResponse.json(
          { error: 'Restaurant not found' },
          { status: 404 }
        )
      }

      return NextResponse.json({
        success: true,
        restaurant_id: restaurantBasic.id,
        name: restaurantBasic.name,
        is_active: true, // Default to true when column doesn't exist
        status: restaurantBasic.status,
        note: 'Restaurant status feature not yet fully set up - restaurant_is_active column missing'
      })
    }

    if (error) {
      return NextResponse.json(
        { error: 'Failed to fetch restaurant status' },
        { status: 500 }
      )
    }

    if (!restaurant) {
      return NextResponse.json(
        { error: 'Restaurant not found' },
        { status: 404 }
      )
    }

    const finalIsActive = restaurant.restaurant_is_active ?? true

    return NextResponse.json({
      success: true,
      restaurant_id: restaurant.id,
      name: restaurant.name,
      is_active: finalIsActive,
      status: restaurant.status
    })

  } catch (error) {
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { restaurant_id, is_active } = body

    if (!restaurant_id) {
      return NextResponse.json(
        { error: 'Restaurant ID is required' },
        { status: 400 }
      )
    }

    if (typeof is_active !== 'boolean') {
      return NextResponse.json(
        { error: 'is_active must be a boolean value' },
        { status: 400 }
      )
    }

    // Use service role client for deterministic updates and to bypass RLS for this admin-style write
    const supabaseAdmin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      {
        auth: { autoRefreshToken: false, persistSession: false }
      }
    )

    // Perform the update and return the updated row in one round trip
    const { data: updateRow, error: updateError } = await supabaseAdmin
      .from('restaurants')
      .update({
        restaurant_is_active: is_active,
        updated_at: new Date().toISOString()
      })
      .eq('id', restaurant_id)
      .select('id, name, restaurant_is_active')
      .single()

    

    if (updateError) {
      // If the column does not exist, return actionable information
      if (updateError.message?.includes('column') && updateError.message?.includes('restaurant_is_active')) {
        return NextResponse.json(
          {
            error: 'Database migration required',
            details: 'Please add the restaurant_is_active column to restaurants table.',
            migration_sql: 'ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS restaurant_is_active BOOLEAN DEFAULT true;'
          },
          { status: 500 }
        )
      }

      return NextResponse.json(
        { error: 'Failed to update restaurant status', details: updateError.message },
        { status: 500 }
      )
    }

    // Always fetch the latest persisted value to avoid stale responses
    const { data: latest, error: latestError } = await supabaseAdmin
      .from('restaurants')
      .select('id, name, restaurant_is_active')
      .eq('id', restaurant_id)
      .single()
    

    const effective = latest?.restaurant_is_active ?? updateRow?.restaurant_is_active ?? is_active

    return NextResponse.json({
      success: true,
      message: 'Restaurant status updated successfully',
      restaurant_id: latest?.id || updateRow?.id || restaurant_id,
      is_active: !!effective
    })

  } catch (error) {
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}