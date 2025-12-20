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

// PATCH - Toggle table active status
export async function PATCH(
  request: NextRequest,
  { params }: { params: { tableId: string } }
) {
  try {
    const tableId = params.tableId

    // Get current status
    const { data: currentTable } = await supabaseAdmin
      .from('restaurant_tables')
      .select('is_active')
      .eq('id', tableId)
      .single()

    if (!currentTable) {
      return NextResponse.json(
        { success: false, error: 'Table not found' },
        { status: 404 }
      )
    }

    // Toggle status
    const { data: updatedTable, error } = await supabaseAdmin
      .from('restaurant_tables')
      .update({ is_active: !currentTable.is_active })
      .eq('id', tableId)
      .select()
      .single()

    if (error) {
      console.error('Error toggling table status:', error)
      return NextResponse.json(
        { success: false, error: 'Failed to toggle table status' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      table: updatedTable
    })
  } catch (error) {
    console.error('Error in PATCH /api/restaurant/tables/[tableId]/toggle:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}
