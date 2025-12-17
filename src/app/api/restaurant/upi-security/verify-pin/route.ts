import { NextRequest, NextResponse } from 'next/server'
import { verifyPIN } from '@/lib/upi-pin-security'

export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
  try {
    const { restaurant_id, pin } = await request.json()

    if (!restaurant_id || !pin) {
      return NextResponse.json(
        { error: 'Restaurant ID and PIN required' },
        { status: 400 }
      )
    }

    const result = await verifyPIN(restaurant_id, pin)

    if (!result.success) {
      return NextResponse.json(
        {
          success: false,
          error: result.error,
          locked: result.locked,
          lockedUntil: result.lockedUntil,
          remainingAttempts: result.remainingAttempts
        },
        { status: 401 }
      )
    }

    return NextResponse.json({ success: true, message: 'PIN verified' })
  } catch (error) {
    console.error('Error verifying PIN:', error)
    return NextResponse.json({ error: 'Failed to verify PIN' }, { status: 500 })
  }
}
