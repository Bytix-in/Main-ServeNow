// Restaurant Tables API - CRUD operations for table management
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!
const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey)

/**
 * GET /api/restaurant/tables
 * Get all tables for a restaurant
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

    const { data: tables, error } = await supabaseAdmin
      .from('restaurant_tables')
      .select(`
        *,
        order:orders!current_order_id(unique_order_id)
      `)
      .eq('restaurant_id', restaurantId)
      .order('table_number', { ascending: true })

    if (error) {
      console.error('Error fetching tables:', error)
      return NextResponse.json(
        { success: false, error: 'Failed to fetch tables' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      tables: tables || []
    })
  } catch (error) {
    console.error('Get tables API error:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}

/**
 * POST /api/restaurant/tables
 * Create a new table
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { restaurant_id, table_number, seating_capacity } = body

    // Validation
    if (!restaurant_id || !table_number || !seating_capacity) {
      return NextResponse.json(
        { success: false, error: 'Restaurant ID, table number, and seating capacity are required' },
        { status: 400 }
      )
    }

    if (seating_capacity < 1 || seating_capacity > 50) {
      return NextResponse.json(
        { success: false, error: 'Seating capacity must be between 1 and 50' },
        { status: 400 }
      )
    }

    // Check if table number already exists
    const { data: existing } = await supabaseAdmin
      .from('restaurant_tables')
      .select('id')
      .eq('restaurant_id', restaurant_id)
      .eq('table_number', table_number)
      .single()

    if (existing) {
      return NextResponse.json(
        { success: false, error: 'Table number already exists' },
        { status: 409 }
      )
    }

    // Create table
    const { data: table, error } = await supabaseAdmin
      .from('restaurant_tables')
      .insert({
        restaurant_id,
        table_number,
        seating_capacity,
        status: 'AVAILABLE',
        is_active: true
      })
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
      table
    })
  } catch (error) {
    console.error('Create table API error:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}
