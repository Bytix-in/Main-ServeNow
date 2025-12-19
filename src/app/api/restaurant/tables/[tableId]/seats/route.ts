// GET /api/restaurant/tables/[tableId]/seats - Get seat map for a table
import { NextRequest, NextResponse } from 'next/server'
import { getTableSeats, getTableSeatAvailability } from '@/lib/seat-management'

export async function GET(
  request: NextRequest,
  { params }: { params: { tableId: string } }
) {
  try {
    const { tableId } = params
    const { searchParams } = new URL(request.url)
    const seatsRequired = parseInt(searchParams.get('seats_required') || '1')

    // Get detailed availability info
    const availability = await getTableSeatAvailability(tableId, seatsRequired)

    return NextResponse.json({
      success: true,
      availability
    })
  } catch (error) {
    console.error('Error fetching table seats:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to fetch table seats' },
      { status: 500 }
    )
  }
}
