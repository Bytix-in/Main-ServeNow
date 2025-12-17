import { NextRequest, NextResponse } from 'next/server'
import { getConsumptionHistory } from '@/lib/inventory-batch-fifo'

export async function GET(
  req: NextRequest,
  { params }: { params: { itemId: string } }
) {
  try {
    const { itemId } = params
    const { searchParams } = new URL(req.url)
    const startDate = searchParams.get('start_date')
    const endDate = searchParams.get('end_date')
    const limit = searchParams.get('limit')

    if (!itemId) {
      return NextResponse.json(
        { error: 'Missing itemId parameter' },
        { status: 400 }
      )
    }

    const history = await getConsumptionHistory(
      itemId,
      startDate ? new Date(startDate) : undefined,
      endDate ? new Date(endDate) : undefined,
      limit ? parseInt(limit) : 100
    )

    return NextResponse.json({
      success: true,
      history
    })
  } catch (error) {
    console.error('Error fetching consumption history:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
