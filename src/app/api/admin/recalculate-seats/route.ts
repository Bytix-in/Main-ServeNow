// POST /api/admin/recalculate-seats - Recalculate seat states for system recovery
import { NextRequest, NextResponse } from 'next/server'
import { recalculateSeatStates } from '@/lib/seat-management'

export async function POST(request: NextRequest) {
  try {
    const { restaurant_id } = await request.json()

    if (!restaurant_id) {
      return NextResponse.json(
        { success: false, error: 'Restaurant ID is required' },
        { status: 400 }
      )
    }

    const success = await recalculateSeatStates(restaurant_id)

    if (!success) {
      return NextResponse.json(
        { success: false, error: 'Failed to recalculate seat states' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      message: 'Seat states recalculated successfully'
    })
  } catch (error) {
    console.error('Error recalculating seat states:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to recalculate seat states' },
      { status: 500 }
    )
  }
}
