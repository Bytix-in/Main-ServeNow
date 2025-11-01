import { NextRequest, NextResponse } from 'next/server'
import { getDecryptedCredentials } from '@/lib/payment-utils'

export async function POST(request: NextRequest) {
  try {
    const { restaurant_id } = await request.json()

    if (!restaurant_id) {
      return NextResponse.json(
        { error: 'Restaurant ID is required' },
        { status: 400 }
      )
    }

    // Get credentials
    const credentials = await getDecryptedCredentials(restaurant_id)

    if (!credentials) {
      return NextResponse.json({
        success: false,
        error: 'No payment credentials found or payment not enabled',
        details: 'Please configure payment settings in the restaurant dashboard'
      })
    }

    // Test Razorpay API connection
    const authString = Buffer.from(`${credentials.key_id}:${credentials.key_secret}`).toString('base64')
    
    const testResponse = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Basic ${authString}`
      },
      body: JSON.stringify({
        amount: 100, // ₹1 in paise
        currency: 'INR',
        receipt: 'test_receipt'
      })
    })

    const responseData = await testResponse.json()

    if (!testResponse.ok) {
      return NextResponse.json({
        success: false,
        error: 'Razorpay API test failed',
        details: responseData,
        credentials_info: {
          key_id: credentials.key_id,
          key_secret_length: credentials.key_secret?.length,
          mode: credentials.mode,
          gateway: credentials.gateway
        }
      })
    }

    return NextResponse.json({
      success: true,
      message: 'Razorpay credentials are valid and working!',
      test_order_id: responseData.id,
      credentials_info: {
        key_id: credentials.key_id,
        key_secret_length: credentials.key_secret?.length,
        mode: credentials.mode,
        gateway: credentials.gateway
      }
    })

  } catch (error: any) {
    return NextResponse.json({
      success: false,
      error: 'Test failed',
      details: error?.message || 'Unknown error'
    }, { status: 500 })
  }
}
