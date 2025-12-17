import { NextRequest, NextResponse } from 'next/server'
import { generateOTP, storeOTP } from '@/lib/upi-pin-security'
import { sendOTPEmail } from '@/lib/email-service'
import { supabaseServer } from '@/lib/supabase-server'

export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
  try {
    const { restaurant_id } = await request.json()

    if (!restaurant_id) {
      return NextResponse.json({ error: 'Restaurant ID required' }, { status: 400 })
    }

    // Get restaurant email
    const { data: restaurant, error: restaurantError } = await supabaseServer
      .from('restaurants')
      .select('email, name')
      .eq('id', restaurant_id)
      .single()

    if (restaurantError || !restaurant?.email) {
      return NextResponse.json(
        { error: 'Restaurant email not found' },
        { status: 404 }
      )
    }

    // Generate and store OTP
    const otp = generateOTP()
    const storeResult = await storeOTP(restaurant_id, otp)

    if (!storeResult.success) {
      return NextResponse.json({ error: storeResult.error }, { status: 500 })
    }

    // Send OTP email
    const emailSent = await sendOTPEmail(restaurant.email, otp, restaurant.name)

    if (!emailSent) {
      return NextResponse.json({ error: 'Failed to send OTP email' }, { status: 500 })
    }

    // Mask email for security
    const maskedEmail = restaurant.email.replace(/(.{2})(.*)(@.*)/, '$1***$3')

    return NextResponse.json({
      success: true,
      message: 'OTP sent to registered email',
      email: maskedEmail
    })
  } catch (error) {
    console.error('Error sending OTP:', error)
    return NextResponse.json({ error: 'Failed to send OTP' }, { status: 500 })
  }
}
