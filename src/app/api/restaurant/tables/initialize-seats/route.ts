// Initialize seat management system for existing tables
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!
const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey)

/**
 * POST /api/restaurant/tables/initialize-seats
 * Initialize seat records for tables that don't have them
 */
export async function POST(request: NextRequest) {
  try {
    const { restaurant_id, table_id } = await request.json()

    if (!restaurant_id) {
      return NextResponse.json(
        { success: false, error: 'Restaurant ID is required' },
        { status: 400 }
      )
    }

    // Get tables that need seat initialization
    let tablesQuery = supabaseAdmin
      .from('restaurant_tables')
      .select('id, table_number, seating_capacity')
      .eq('restaurant_id', restaurant_id)
      .eq('is_active', true)

    if (table_id) {
      tablesQuery = tablesQuery.eq('id', table_id)
    }

    const { data: tables, error: tablesError } = await tablesQuery

    if (tablesError) {
      console.error('Error fetching tables:', tablesError)
      return NextResponse.json(
        { success: false, error: 'Failed to fetch tables' },
        { status: 500 }
      )
    }

    if (!tables || tables.length === 0) {
      return NextResponse.json(
        { success: false, error: 'No tables found' },
        { status: 404 }
      )
    }

    const results = []

    for (const table of tables) {
      // Check if seats already exist
      const { data: existingSeats, error: seatsError } = await supabaseAdmin
        .from('table_seats')
        .select('id')
        .eq('table_id', table.id)

      if (seatsError) {
        console.error(`Error checking existing seats for table ${table.table_number}:`, seatsError)
        results.push({
          table_id: table.id,
          table_number: table.table_number,
          success: false,
          error: 'Failed to check existing seats'
        })
        continue
      }

      if (existingSeats && existingSeats.length > 0) {
        results.push({
          table_id: table.id,
          table_number: table.table_number,
          success: true,
          message: `Already has ${existingSeats.length} seats`,
          seats_created: 0
        })
        continue
      }

      // Create seat records
      const seatsToCreate = []
      for (let i = 1; i <= table.seating_capacity; i++) {
        seatsToCreate.push({
          table_id: table.id,
          seat_number: i,
          status: 'AVAILABLE',
          current_order_id: null,
          reserved_at: null,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })
      }

      const { data: createdSeats, error: createError } = await supabaseAdmin
        .from('table_seats')
        .insert(seatsToCreate)
        .select()

      if (createError) {
        console.error(`Error creating seats for table ${table.table_number}:`, createError)
        results.push({
          table_id: table.id,
          table_number: table.table_number,
          success: false,
          error: 'Failed to create seats'
        })
        continue
      }

      results.push({
        table_id: table.id,
        table_number: table.table_number,
        success: true,
        seats_created: createdSeats?.length || 0,
        message: `Created ${createdSeats?.length || 0} seats`
      })
    }

    const successCount = results.filter(r => r.success).length
    const totalCount = results.length

    return NextResponse.json({
      success: true,
      message: `Initialized seats for ${successCount}/${totalCount} tables`,
      results
    })

  } catch (error) {
    console.error('Error initializing seats:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}

/**
 * GET /api/restaurant/tables/initialize-seats
 * Check seat initialization status
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const restaurantId = searchParams.get('restaurant_id')

    if (!restaurantId) {
      return NextResponse.json(
        { success: false, error: 'Restaurant ID is required' },
        { status: 400 }
      )
    }

    // Get all tables and their seat counts
    const { data: tables, error: tablesError } = await supabaseAdmin
      .from('restaurant_tables')
      .select(`
        id,
        table_number,
        seating_capacity,
        is_active,
        table_seats (
          id,
          status
        )
      `)
      .eq('restaurant_id', restaurantId)
      .order('table_number', { ascending: true })

    if (tablesError) {
      return NextResponse.json(
        { success: false, error: 'Failed to fetch tables' },
        { status: 500 }
      )
    }

    const tableStatus = (tables || []).map(table => ({
      table_id: table.id,
      table_number: table.table_number,
      seating_capacity: table.seating_capacity,
      is_active: table.is_active,
      seats_created: table.table_seats?.length || 0,
      seats_available: table.table_seats?.filter((s: any) => s.status === 'AVAILABLE').length || 0,
      seats_reserved: table.table_seats?.filter((s: any) => s.status === 'RESERVED').length || 0,
      needs_initialization: (table.table_seats?.length || 0) === 0
    }))

    const needsInitialization = tableStatus.filter(t => t.needs_initialization && t.is_active)

    return NextResponse.json({
      success: true,
      tables: tableStatus,
      summary: {
        total_tables: tableStatus.length,
        active_tables: tableStatus.filter(t => t.is_active).length,
        tables_with_seats: tableStatus.filter(t => !t.needs_initialization).length,
        tables_needing_initialization: needsInitialization.length
      }
    })

  } catch (error) {
    console.error('Error checking seat initialization status:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}