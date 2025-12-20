import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

// Create Supabase client with service role for admin operations
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!

const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
})

// GET - Fetch seat availability and details for a table
export async function GET(
  request: NextRequest,
  { params }: { params: { tableId: string } }
) {
  try {
    const tableId = params.tableId

    // Get table information
    const { data: table, error: tableError } = await supabaseAdmin
      .from('restaurant_tables')
      .select('seating_capacity, status, table_number')
      .eq('id', tableId)
      .single()

    if (tableError || !table) {
      return NextResponse.json(
        { success: false, error: 'Table not found' },
        { status: 404 }
      )
    }

    // Fetch all seats for this table from table_seats
    const { data: existingSeats, error: seatsError } = await supabaseAdmin
      .from('table_seats')
      .select('id, seat_number, status, current_order_id')
      .eq('table_id', tableId)
      .order('seat_number')

    if (seatsError) {
      console.error('Error fetching seats:', seatsError)
    }

    // Generate seat map based on table capacity
    const allSeats = []
    for (let i = 1; i <= table.seating_capacity; i++) {
      const existingSeat = existingSeats?.find(s => s.seat_number === i)
      
      if (existingSeat) {
        // Use existing seat data
        allSeats.push({
          seat_id: existingSeat.id,
          seat_number: existingSeat.seat_number,
          status: existingSeat.status,
          order_id: existingSeat.current_order_id
        })
      } else {
        // Create virtual seat (not in database yet)
        allSeats.push({
          seat_id: `${tableId}-${i}`,
          seat_number: i,
          status: 'AVAILABLE',
          order_id: null
        })
      }
    }

    // Count available seats
    const availableCount = allSeats.filter(s => s.status === 'AVAILABLE').length

    // Return in the format expected by SeatSelectionModal
    return NextResponse.json({
      success: true,
      availability: {
        seats: allSeats,
        available_seats: availableCount,
        total_seats: table.seating_capacity
      },
      // Also include legacy format for backward compatibility
      availableSeats: allSeats.filter(s => s.status === 'AVAILABLE').map(s => s.seat_number),
      totalSeats: table.seating_capacity
    })

  } catch (error) {
    console.error('Error in GET /api/restaurant/tables/[tableId]/seats:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}
