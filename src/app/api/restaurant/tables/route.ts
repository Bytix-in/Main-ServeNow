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

// GET - Fetch all tables for a restaurant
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

    // Fetch tables from database
    const { data: tables, error } = await supabaseAdmin
      .from('restaurant_tables')
      .select('*')
      .eq('restaurant_id', restaurantId)
      .order('table_number', { ascending: true })

    if (error) {
      console.error('Error fetching tables:', error)
      return NextResponse.json(
        { success: false, error: 'Failed to fetch tables' },
        { status: 500 }
      )
    }

    // Sort tables numerically by table_number (handles both numeric and text table numbers)
    const sortedTables = (tables || []).sort((a, b) => {
      const numA = parseInt(a.table_number) || 0
      const numB = parseInt(b.table_number) || 0
      return numA - numB
    })

    return NextResponse.json({
      success: true,
      tables: sortedTables
    })
  } catch (error) {
    console.error('Error in GET /api/restaurant/tables:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// POST - Create a new table
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { restaurant_id, table_number, seating_capacity } = body

    if (!restaurant_id || !table_number || !seating_capacity) {
      return NextResponse.json(
        { success: false, error: 'Missing required fields' },
        { status: 400 }
      )
    }

    // Check if table number already exists for this restaurant
    const { data: existingTable } = await supabaseAdmin
      .from('restaurant_tables')
      .select('id')
      .eq('restaurant_id', restaurant_id)
      .eq('table_number', table_number)
      .single()

    if (existingTable) {
      return NextResponse.json(
        { success: false, error: 'Table number already exists' },
        { status: 409 }
      )
    }

    // Create new table
    const { data: newTable, error } = await supabaseAdmin
      .from('restaurant_tables')
      .insert([
        {
          restaurant_id,
          table_number,
          seating_capacity,
          status: 'AVAILABLE',
          is_active: true
        }
      ])
      .select()
      .single()

    if (error) {
      console.error('Error creating table:', error)
      return NextResponse.json(
        { success: false, error: 'Failed to create table' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      table: newTable
    })
  } catch (error) {
    console.error('Error in POST /api/restaurant/tables:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}
