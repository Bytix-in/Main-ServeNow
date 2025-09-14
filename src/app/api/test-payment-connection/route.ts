import { NextRequest, NextResponse } from 'next/server'
import { getDecryptedCredentials } from '@/lib/payment-utils'

export async function POST(request: NextRequest) {
  try {
    const { restaurant_id } = await request.json()

    if (!restaurant_id) {
      return NextResponse.json(
        { success: false, error: 'Restaurant ID is required' },
        { status: 400 }
      )
    }

    // Get restaurant's payment credentials
    const credentials = await getDecryptedCredentials(restaurant_id)

    if (!credentials) {
      return NextResponse.json({
        success: false,
        error: 'No payment credentials found. Please configure your Cashfree settings first.'
      })
    }

    // Test connection by making a simple API call to Cashfree
    const baseUrl = credentials.environment === 'production'
      ? 'https://api.cashfree.com'
      : 'https://sandbox.cashfree.com'

    try {
      // Test with a simple API call - create a test order to verify credentials
      const testOrderPayload = {
        order_id: `test_${Date.now()}`,
        order_amount: 1.00,
        order_currency: 'INR',
        customer_details: {
          customer_id: 'test_customer',
          customer_name: 'Test Customer',
          customer_email: 'test@example.com',
          customer_phone: '9999999999'
        },
        order_meta: {
          return_url: 'https://example.com/success',
          notify_url: 'https://example.com/webhook'
        }
      }

      const response = await fetch(`${baseUrl}/pg/orders`, {
        method: 'POST',
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json',
          'x-client-id': credentials.client_id.trim(),
          'x-client-secret': credentials.client_secret.trim(),
          'x-api-version': '2022-09-01'
        },
        body: JSON.stringify(testOrderPayload)
      })

      if (!response.ok) {
        const errorText = await response.text()
        console.error(`Cashfree API test failed: ${response.status} - ${errorText}`)
        
        // Check if it's a credentials issue vs other issues
        if (response.status === 401 || response.status === 403) {
          return NextResponse.json({
            success: false,
            error: 'Invalid credentials. Please check your Client ID and Client Secret.',
            details: errorText
          })
        }
        
        return NextResponse.json({
          success: false,
          error: `Connection failed: ${response.status}`,
          details: errorText
        })
      }

      // Parse the response to check if order creation was successful
      const responseData = await response.json()
      
      // If we get here, the connection is successful
      return NextResponse.json({
        success: true,
        message: 'Connection successful! Your Cashfree credentials are working.',
        environment: credentials.environment,
        testOrderId: responseData.order_id
      })

    } catch (apiError: any) {
      console.error('Cashfree API test error:', apiError)
      
      return NextResponse.json({
        success: false,
        error: 'Connection failed',
        details: apiError?.message || 'Unknown API error'
      })
    }

  } catch (error) {
    console.error('Error testing payment connection:', error)
    return NextResponse.json(
      { 
        success: false,
        error: 'Failed to test connection',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}
