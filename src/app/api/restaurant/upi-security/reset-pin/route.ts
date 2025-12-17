import { NextRequest, NextResponse } from 'next/server'
import { resetPIN } from '@/lib/upi-pin-security'

export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
  try {
    const { restaurant_id, otp, new_pin, confirm_pin } = await request.json()

    if (!restaurant_id || !otp || !new_pin || !confirm_pin) {
      return NextResponse.json({ error: 'All fields required' }, { status: 400 })
    }

    if (new_pin !== confirm_pin) {
      return NextResponse.json({ error: 'PINs do not match' }, { status: 400 })
    }

    const result = await resetPIN(restaurant_id, new_pin, otp)

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 400 })
    }

    return NextResponse.json({ success: true, message: 'PIN reset successfully' })
  } catch (error) {
    console.error('Error resetting PIN:', error)
    return NextResponse.json({ error: 'Failed to reset PIN' }, { status: 500 })
  }
}
