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

    // First, try to get tables with seat information (left join)
    const { data: tablesWithSeats, error: seatsError } = await supabaseAdmin
      .from('restaurant_tables')
      .select(`
        id,
        table_number,
        seating_capacity,
        status,
        is_active,
        table_seats (
          id,
          status
        )
      `)
      .eq('restaurant_id', restaurantId)
      .eq('is_active', true)
      .in('status', ['AVAILABLE', 'PARTIALLY_OCCUPIED'])
      .order('table_number', { ascending: true })

    // If seat system is not set up, fall back to basic table query
    if (seatsError || !tablesWithSeats || tablesWithSeats.length === 0) {
      const { data: basicTables, error: basicError } = await supabaseAdmin
        .from('restaurant_tables')
        .select(`
          id,
          table_number,
          seating_capacity,
          status,
          is_active
        `)
        .eq('restaurant_id', restaurantId)
        .eq('is_active', true)
        .in('status', ['AVAILABLE', 'PARTIALLY_OCCUPIED'])
        .order('table_number', { ascending: true })

      if (basicError) {
        console.error('Error fetching basic tables:', basicError)
        return NextResponse.json(
          { success: false, error: 'Failed to fetch available tables' },
          { status: 500 }
        )
      }

      // Return basic tables without seat information
      const basicTablesFormatted = (basicTables || []).map(table => ({
        id: table.id,
        table_number: table.table_number,
        seating_capacity: table.seating_capacity,
        status: table.status,
        is_active: table.is_active,
        available_seats: table.seating_capacity, // Assume all seats are available
        reserved_seats: 0
      }))

      return NextResponse.json({
        success: true,
        tables: basicTablesFormatted
      })
    }

    // Filter tables that have at least one available seat OR no seat system configured
    const filteredTables = (tablesWithSeats || []).filter(table => {
      // If no seat records exist, assume all seats are available (basic table system)
      if (!table.table_seats || table.table_seats.length === 0) {
        return true
      }
      
      // If seat records exist, check for available seats
      const availableSeats = table.table_seats.filter((seat: any) => seat.status === 'AVAILABLE').length
      return availableSeats > 0
    }).map(table => ({
      id: table.id,
      table_number: table.table_number,
      seating_capacity: table.seating_capacity,
      status: table.status,
      is_active: table.is_active,
      available_seats: table.table_seats && table.table_seats.length > 0 
        ? table.table_seats.filter((seat: any) => seat.status === 'AVAILABLE').length 
        : table.seating_capacity, // Use full capacity if no seat records
      reserved_seats: table.table_seats && table.table_seats.length > 0
        ? table.table_seats.filter((seat: any) => seat.status === 'RESERVED').length 
        : 0
    }))

    return NextResponse.json({
      success: true,
      tables: filteredTables
    })
  } catch (error) {
    console.error('Get available tables API error:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}
