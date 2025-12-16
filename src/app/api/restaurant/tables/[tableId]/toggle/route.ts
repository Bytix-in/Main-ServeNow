// Toggle Table Active Status API
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!
const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey)

/**
 * PATCH /api/restaurant/tables/{tableId}/toggle
 * Activate or deactivate a table
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: { tableId: string } }
) {
  try {
    const { tableId } = params

    // Get current table
    const { data: table, error: fetchError } = await supabaseAdmin
      .from('restaurant_tables')
      .select('*')
      .eq('id', tableId)
      .single()

    if (fetchError || !table) {
      return NextResponse.json(
        { success: false, error: 'Table not found' },
        { status: 404 }
      )
    }

    // Cannot deactivate reserved table
    if (table.status === 'RESERVED' && table.is_active) {
      return NextResponse.json(
        { 
          success: false, 
          error: `Cannot deactivate table ${table.table_number} while it has an active order. Complete the order first.` 
        },
        { status: 400 }
      )
    }

    // Toggle active status
    const newStatus = !table.is_active
    const newTableStatus = newStatus ? 'AVAILABLE' : 'INACTIVE'

    const { data: updatedTable, error } = await supabaseAdmin
      .from('restaurant_tables')
      .update({ 
        is_active: newStatus,
        status: newTableStatus
      })
      .eq('id', tableId)
      .select()
      .single()

    if (error) {
      console.error('Error toggling table status:', error)
      return NextResponse.json(
        { success: false, error: 'Failed to update table status' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      table: updatedTable,
      message: `Table ${newStatus ? 'activated' : 'deactivated'} successfully`
    })
  } catch (error) {
    console.error('Toggle table API error:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}
