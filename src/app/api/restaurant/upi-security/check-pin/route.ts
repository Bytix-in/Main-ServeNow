import { NextRequest, NextResponse } from 'next/server'
import { checkPINStatus } from '@/lib/upi-pin-security'

export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
  try {
    const { restaurant_id } = await request.json()

    if (!restaurant_id) {
      return NextResponse.json({ error: 'Restaurant ID required' }, { status: 400 })
    }

    const status = await checkPINStatus(restaurant_id)
    return NextResponse.json({ success: true, data: status })
  } catch (error) {
    console.error('Error checking PIN status:', error)
    return NextResponse.json({ error: 'Failed to check PIN status' }, { status: 500 })
  }
}
