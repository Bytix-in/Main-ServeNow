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

    // Get tables with seat availability (includes AVAILABLE and PARTIALLY_OCCUPIED)
    const { data: tables, error } = await supabaseAdmin
      .from('restaurant_tables')
      .select(`
        id,
        table_number,
        seating_capacity,
        status,
        is_active,
        table_seats!inner (
          id,
          status
        )
      `)
      .eq('restaurant_id', restaurantId)
      .eq('is_active', true)
      .in('status', ['AVAILABLE', 'PARTIALLY_OCCUPIED'])
      .order('table_number', { ascending: true })

    if (error) {
      console.error('Error fetching available tables:', error)
      return NextResponse.json(
        { success: false, error: 'Failed to fetch available tables' },
        { status: 500 }
      )
    }

    // Filter tables that have at least one available seat
    const tablesWithSeats = (tables || []).filter(table => {
      const availableSeats = table.table_seats?.filter((seat: any) => seat.status === 'AVAILABLE').length || 0
      return availableSeats > 0
    }).map(table => ({
      id: table.id,
      table_number: table.table_number,
      seating_capacity: table.seating_capacity,
      status: table.status,
      is_active: table.is_active,
      available_seats: table.table_seats?.filter((seat: any) => seat.status === 'AVAILABLE').length || 0,
      reserved_seats: table.table_seats?.filter((seat: any) => seat.status === 'RESERVED').length || 0
    }))

    return NextResponse.json({
      success: true,
      tables: tablesWithSeats
    })
  } catch (error) {
    console.error('Get available tables API error:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}
