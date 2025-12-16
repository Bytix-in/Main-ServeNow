// Restaurant Table API - Individual table operations
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!
const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey)

/**
 * GET /api/restaurant/tables/{tableId}
 * Get a specific table
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { tableId: string } }
) {
  try {
    const { tableId } = params

    const { data: table, error } = await supabaseAdmin
      .from('restaurant_tables')
      .select('*')
      .eq('id', tableId)
      .single()

    if (error || !table) {
      return NextResponse.json(
        { success: false, error: 'Table not found' },
        { status: 404 }
      )
    }

    return NextResponse.json({
      success: true,
      table
    })
  } catch (error) {
    console.error('Get table API error:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}

/**
 * PATCH /api/restaurant/tables/{tableId}
 * Update table details
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: { tableId: string } }
) {
  try {
    const { tableId } = params
    const body = await request.json()
    const { table_number, seating_capacity } = body

    // Get current table
    const { data: currentTable, error: fetchError } = await supabaseAdmin
      .from('restaurant_tables')
      .select('*')
      .eq('id', tableId)
      .single()

    if (fetchError || !currentTable) {
      return NextResponse.json(
        { success: false, error: 'Table not found' },
        { status: 404 }
      )
    }

    // Validate seating capacity if provided
    if (seating_capacity !== undefined) {
      if (seating_capacity < 1 || seating_capacity > 50) {
        return NextResponse.json(
          { success: false, error: 'Seating capacity must be between 1 and 50' },
          { status: 400 }
        )
      }
    }

    // Check if new table number conflicts with existing
    if (table_number && table_number !== currentTable.table_number) {
      const { data: existing } = await supabaseAdmin
        .from('restaurant_tables')
        .select('id')
        .eq('restaurant_id', currentTable.restaurant_id)
        .eq('table_number', table_number)
        .neq('id', tableId)
        .single()

      if (existing) {
        return NextResponse.json(
          { success: false, error: 'Table number already exists' },
          { status: 409 }
        )
      }
    }

    // Update table
    const updateData: any = {}
    if (table_number) updateData.table_number = table_number
    if (seating_capacity !== undefined) updateData.seating_capacity = seating_capacity

    const { data: table, error } = await supabaseAdmin
      .from('restaurant_tables')
      .update(updateData)
      .eq('id', tableId)
      .select()
      .single()

    if (error) {
      console.error('Error updating table:', error)
      return NextResponse.json(
        { success: false, error: 'Failed to update table' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      table
    })
  } catch (error) {
    console.error('Update table API error:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}

/**
 * DELETE /api/restaurant/tables/{tableId}
 * Delete a table (only if not reserved)
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: { tableId: string } }
) {
  try {
    const { tableId } = params

    // Check if table is reserved
    const { data: table } = await supabaseAdmin
      .from('restaurant_tables')
      .select('status, table_number')
      .eq('id', tableId)
      .single()

    if (!table) {
      return NextResponse.json(
        { success: false, error: 'Table not found' },
        { status: 404 }
      )
    }

    if (table.status === 'RESERVED') {
      return NextResponse.json(
        { 
          success: false, 
          error: `Cannot delete reserved table ${table.table_number}. Complete or cancel the order first.` 
        },
        { status: 400 }
      )
    }

    // Delete table
    const { error } = await supabaseAdmin
      .from('restaurant_tables')
      .delete()
      .eq('id', tableId)

    if (error) {
      console.error('Error deleting table:', error)
      return NextResponse.json(
        { success: false, error: 'Failed to delete table' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      message: 'Table deleted successfully'
    })
  } catch (error) {
    console.error('Delete table API error:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}
