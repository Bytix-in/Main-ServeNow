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

// PATCH - Update a table
export async function PATCH(
  _request: NextRequest,
  { params }: { params: { tableId: string } }
) {
  try {
    const tableId = params.tableId
    const body = await _request.json()

    // Only allow updating specific fields
    const allowedFields = ['table_number', 'seating_capacity', 'is_active']
    const updateData: Record<string, any> = {}
    
    for (const field of allowedFields) {
      if (body[field] !== undefined) {
        updateData[field] = body[field]
      }
    }

    // If no valid fields to update, return error
    if (Object.keys(updateData).length === 0) {
      return NextResponse.json(
        { success: false, error: 'No valid fields to update' },
        { status: 400 }
      )
    }

    // If updating seating capacity, validate against reserved seats
    if (updateData.seating_capacity !== undefined) {
      const { data: currentTable } = await supabaseAdmin
        .from('restaurant_tables')
        .select('seating_capacity, occupied_seats')
        .eq('id', tableId)
        .single()

      if (
        currentTable &&
        currentTable.occupied_seats &&
        currentTable.occupied_seats > updateData.seating_capacity
      ) {
        return NextResponse.json(
          {
            success: false,
            error: `Cannot reduce capacity: ${currentTable.occupied_seats} seats are currently reserved`
          },
          { status: 400 }
        )
      }
    }

    // Direct update - triggers should be disabled now
    const { data: updatedTable, error } = await supabaseAdmin
      .from('restaurant_tables')
      .update(updateData)
      .eq('id', tableId)
      .select()
      .single()

    if (error) {
      console.error('Error updating table:', error)
      return NextResponse.json(
        {
          success: false,
          error: error.message || 'Failed to update table',
          code: error.code
        },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      table: updatedTable
    })
  } catch (error) {
    console.error('Error in PATCH /api/restaurant/tables/[tableId]:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// DELETE - Delete a table
export async function DELETE(
  _request: NextRequest,
  { params }: { params: { tableId: string } }
) {
  try {
    const tableId = params.tableId

    // Check if table is currently reserved
    const { data: table } = await supabaseAdmin
      .from('restaurant_tables')
      .select('status')
      .eq('id', tableId)
      .single()

    if (table && table.status === 'RESERVED') {
      return NextResponse.json(
        { success: false, error: 'Cannot delete a reserved table' },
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
    console.error('Error in DELETE /api/restaurant/tables/[tableId]:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}
