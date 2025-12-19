// GET /api/orders/[orderId]/seats - Get seats reserved for an order
// DELETE /api/orders/[orderId]/seats - Release seats for an order
import { NextRequest, NextResponse } from 'next/server'
import { supabaseServer } from '@/lib/supabase-server'
import { releaseOrderSeats } from '@/lib/seat-management'

export async function GET(
  request: NextRequest,
  { params }: { params: { orderId: string } }
) {
  try {
    const { orderId } = params

    const { data: orderSeats, error } = await supabaseServer
      .from('order_seats')
      .select(`
        *,
        table_seats (
          id,
          seat_number,
          status,
          table_id,
          reserved_at
        )
      `)
      .eq('order_id', orderId)
      .is('released_at', null)

    if (error) {
      console.error('Error fetching order seats:', error)
      return NextResponse.json(
        { success: false, error: 'Failed to fetch order seats' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      seats: orderSeats || []
    })
  } catch (error) {
    console.error('Error in GET order seats:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to fetch order seats' },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { orderId: string } }
) {
  try {
    const { orderId } = params

    const success = await releaseOrderSeats(orderId)

    if (!success) {
      return NextResponse.json(
        { success: false, error: 'Failed to release seats' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      message: 'Seats released successfully'
    })
  } catch (error) {
    console.error('Error releasing order seats:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to release seats' },
      { status: 500 }
    )
  }
}
