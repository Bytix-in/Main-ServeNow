import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { decrypt } from '@/lib/payment-utils'

// Create admin client for direct database access
const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  }
)

export async function POST(request: NextRequest) {
  try {
    const { restaurant_id } = await request.json()

    if (!restaurant_id) {
      return NextResponse.json(
        { 
          success: false,
          error: 'Restaurant ID is required' 
        },
        { status: 400 }
      )
    }

    // Get credentials directly from database (bypass is_payment_enabled check for testing)
    const { data, error } = await supabaseAdmin
      .from('payment_settings')
      .select('razorpay_test_key_id, razorpay_test_key_secret_encrypted, razorpay_live_key_id, razorpay_live_key_secret_encrypted, payment_mode, payment_gateway')
      .eq('restaurant_id', restaurant_id)
      .single()

    if (error || !data) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Payment settings not found. Please save your credentials first.',
          details: error?.message
        },
        { status: 400 }
      )
    }

    // Determine which credentials to test based on payment_mode
    const mode = data.payment_mode || 'test'
    const isTestMode = mode === 'test'

    const keyId = isTestMode ? data.razorpay_test_key_id : data.razorpay_live_key_id
    const keySecretEncrypted = isTestMode ? data.razorpay_test_key_secret_encrypted : data.razorpay_live_key_secret_encrypted

    // Check if credentials exist for the selected mode
    if (!keyId || !keySecretEncrypted) {
      return NextResponse.json(
        { 
          success: false, 
          error: `${mode === 'test' ? 'Test' : 'Live'} credentials not configured. Please enter your Key ID and Key Secret for ${mode} mode.` 
        },
        { status: 400 }
      )
    }

    // Decrypt credentials (or use plain text if not encrypted)
    let credentials
    try {
      let decryptedSecret
      
      // Check if it's encrypted (contains ':') or plain text
      if (keySecretEncrypted.includes(':')) {
        // Encrypted format
        decryptedSecret = decrypt(keySecretEncrypted)
        console.log('Using encrypted secret')
      } else {
        // Plain text (for testing)
        decryptedSecret = keySecretEncrypted
        console.log('Using plain text secret (testing mode)')
      }
      
      credentials = {
        key_id: keyId.trim(), // Trim any whitespace
        key_secret: decryptedSecret.trim(), // Trim any whitespace
        mode: mode
      }
      
      console.log('Secret length:', decryptedSecret.length)
      console.log('Trimmed secret length:', credentials.key_secret.length)
      console.log('Secret first 10 chars:', credentials.key_secret.substring(0, 10))
      console.log('Secret last 10 chars:', credentials.key_secret.substring(credentials.key_secret.length - 10))
      
    } catch (decryptError: any) {
      console.error('Decryption error:', decryptError)
      return NextResponse.json(
        { 
          success: false, 
          error: 'Failed to decrypt credentials',
          details: decryptError.message
        },
        { status: 500 }
      )
    }

    // Test Razorpay API connection by creating a test order
    try {
      const authString = Buffer.from(`${credentials.key_id}:${credentials.key_secret}`).toString('base64')
      
      console.log('Testing Razorpay connection with Key ID:', credentials.key_id.substring(0, 15) + '...')
      console.log('Auth string length:', authString.length)
      
      // Create a test order to verify credentials
      const testOrderPayload = {
        amount: 100, // ₹1 in paise
        currency: 'INR',
        receipt: `test_${Date.now()}`,
        notes: {
          test: 'connection_test'
        }
      }
      
      const response = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          'Authorization': `Basic ${authString}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(testOrderPayload)
      })

      if (!response.ok) {
        let errorData
        try {
          errorData = await response.json()
        } catch {
          errorData = { message: await response.text() }
        }
        
        console.error('Razorpay API error:', response.status, errorData)
        
        return NextResponse.json(
          { 
            success: false, 
            error: 'Invalid Razorpay credentials. Please check your Key ID and Key Secret.',
            details: errorData,
            status: response.status
          },
          { status: 400 }
        )
      }

      const data = await response.json()
      
      console.log('Razorpay connection successful!')
      console.log('Test order created:', data.id)

      return NextResponse.json({
        success: true,
        message: `✅ Connection successful! Your Razorpay ${credentials.mode} credentials are valid. Test order created: ${data.id}`,
        gateway: 'razorpay',
        mode: credentials.mode,
        key_id: credentials.key_id,
        test_order_id: data.id
      })

    } catch (apiError: any) {
      console.error('Razorpay API connection error:', apiError)
      
      return NextResponse.json(
        { 
          success: false, 
          error: 'Failed to connect to Razorpay API. Please check your internet connection.',
          details: apiError.message
        },
        { status: 500 }
      )
    }

  } catch (error: any) {
    return NextResponse.json(
      { 
        success: false, 
        error: 'Connection test failed',
        details: error.message
      },
      { status: 500 }
    )
  }
}
