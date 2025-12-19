// GET /api/restaurant/tables/seats/available - Get all tables with seat availability
import { NextRequest, NextResponse } from 'next/server'
import { getTablesWithSeatAvailability } from '@/lib/seat-management'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const restaurantId = searchParams.get('restaurant_id')
    const seatsRequired = parseInt(searchParams.get('seats_required') || '1')

    if (!restaurantId) {
      return NextResponse.json(
        { success: false, error: 'Restaurant ID is required' },
        { status: 400 }
      )
    }

    const tables = await getTablesWithSeatAvailability(restaurantId, seatsRequired)

    return NextResponse.json({
      success: true,
      tables
    })
  } catch (error) {
    console.error('Error fetching tables with seat availability:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to fetch table availability' },
      { status: 500 }
    )
  }
}
