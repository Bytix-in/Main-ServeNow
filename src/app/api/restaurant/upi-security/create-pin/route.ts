import { NextRequest, NextResponse } from 'next/server'
import { createPIN } from '@/lib/upi-pin-security'

export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
  try {
    const { restaurant_id, pin, confirm_pin } = await request.json()

    if (!restaurant_id || !pin || !confirm_pin) {
      return NextResponse.json({ error: 'All fields required' }, { status: 400 })
    }

    if (pin !== confirm_pin) {
      return NextResponse.json({ error: 'PINs do not match' }, { status: 400 })
    }

    const result = await createPIN(restaurant_id, pin)

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 400 })
    }

    return NextResponse.json({ success: true, message: 'PIN created successfully' })
  } catch (error) {
    console.error('Error creating PIN:', error)
    return NextResponse.json({ error: 'Failed to create PIN' }, { status: 500 })
  }
}
