// Get Available Tables API
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!
const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey)

/**
 * GET /api/restaurant/tables/available
 * Get all available tables for a restaurant
 */
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const restaurantId = searchParams.get('restaurant_id')

    if (!restaurantId) {
      return NextResponse.json(
        { success: false, error: 'Restaurant ID is required' },
        { status: 400 }
      )
    }

    // Use the database function for optimal performance
    const { data: tables, error } = await supabaseAdmin
      .rpc('get_available_tables', { p_restaurant_id: restaurantId })

    if (error) {
      console.error('Error fetching available tables:', error)
      return NextResponse.json(
        { success: false, error: 'Failed to fetch available tables' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      tables: tables || []
    })
  } catch (error) {
    console.error('Get available tables API error:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}
