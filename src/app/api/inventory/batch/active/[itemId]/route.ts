import { NextRequest, NextResponse } from 'next/server'
import { getActiveBatches } from '@/lib/inventory-batch-fifo'

export async function GET(
  req: NextRequest,
  { params }: { params: { itemId: string } }
) {
  try {
    const { itemId } = params
    const { searchParams } = new URL(req.url)
    const restaurantId = searchParams.get('restaurant_id')

    if (!restaurantId) {
      return NextResponse.json(
        { error: 'Missing restaurant_id parameter' },
        { status: 400 }
      )
    }

    if (!itemId) {
      return NextResponse.json(
        { error: 'Missing itemId parameter' },
        { status: 400 }
      )
    }

    const batches = await getActiveBatches(itemId)

    return NextResponse.json({
      success: true,
      batches
    })
  } catch (error) {
    console.error('Error fetching active batches:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
