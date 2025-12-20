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
  request: NextRequest,
  { params }: { params: { tableId: string } }
) {
  try {
    const tableId = params.tableId
    const body = await request.json()

    // Update table
    const { data: updatedTable, error } = await supabaseAdmin
      .from('restaurant_tables')
      .update(body)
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
  request: NextRequest,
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
