import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { encrypt } from '@/lib/payment-utils'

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
    const { restaurant_id, key_id, key_secret, mode = 'test' } = await request.json()

    if (!restaurant_id || !key_id || !key_secret) {
      return NextResponse.json(
        { error: 'Missing required fields: restaurant_id, key_id, key_secret' },
        { status: 400 }
      )
    }

    // Validate key format
    if (!key_id.startsWith('rzp_test_') && !key_id.startsWith('rzp_live_')) {
      return NextResponse.json(
        { error: 'Invalid Key ID format. Should start with rzp_test_ or rzp_live_' },
        { status: 400 }
      )
    }

    // Validate secret length (Razorpay secrets are typically 24 characters)
    if (key_secret.length < 20) {
      return NextResponse.json(
        { error: `Key Secret seems too short (${key_secret.length} chars). Razorpay secrets are typically 24 characters.` },
        { status: 400 }
      )
    }

    console.log('Fixing credentials for restaurant:', restaurant_id)
    console.log('Key ID:', key_id)
    console.log('Key Secret length:', key_secret.length)
    console.log('Key Secret first 5 chars:', key_secret.substring(0, 5))
    console.log('Key Secret last 5 chars:', key_secret.substring(key_secret.length - 5))

    // TEMPORARY: Store without encryption for testing
    // TODO: Re-enable encryption after testing
    const encryptedSecret = key_secret // Store plain text temporarily
    console.log('Storing secret as plain text for testing')

    // Check if payment settings exist
    const { data: existing } = await supabaseAdmin
      .from('payment_settings')
      .select('id')
      .eq('restaurant_id', restaurant_id)
      .single()

    const isTestMode = mode === 'test'
    const updateData: any = {
      payment_gateway: 'razorpay',
      payment_mode: mode,
      is_payment_enabled: true,
      updated_at: new Date().toISOString()
    }

    if (isTestMode) {
      updateData.razorpay_test_key_id = key_id
      updateData.razorpay_test_key_secret_encrypted = encryptedSecret
    } else {
      updateData.razorpay_live_key_id = key_id
      updateData.razorpay_live_key_secret_encrypted = encryptedSecret
    }

    let result
    if (existing) {
      // Update existing record
      result = await supabaseAdmin
        .from('payment_settings')
        .update(updateData)
        .eq('restaurant_id', restaurant_id)
    } else {
      // Insert new record
      result = await supabaseAdmin
        .from('payment_settings')
        .insert([{
          restaurant_id,
          ...updateData,
          created_at: new Date().toISOString()
        }])
    }

    if (result.error) {
      console.error('Database error:', result.error)
      return NextResponse.json(
        { error: 'Failed to save credentials', details: result.error.message },
        { status: 500 }
      )
    }

    // Test the credentials immediately by creating a test order
    try {
      const authString = Buffer.from(`${key_id}:${key_secret}`).toString('base64')
      
      const testOrderPayload = {
        amount: 100, // ₹1 in paise
        currency: 'INR',
        receipt: `test_${Date.now()}`,
        notes: {
          test: 'credential_validation'
        }
      }
      
      const testResponse = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          'Authorization': `Basic ${authString}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(testOrderPayload)
      })

      if (!testResponse.ok) {
        const errorData = await testResponse.json()
        return NextResponse.json(
          { 
            success: false,
            error: 'Credentials saved but validation failed. Please check your Key ID and Secret.',
            details: errorData
          },
          { status: 400 }
        )
      }

      const orderData = await testResponse.json()
      
      return NextResponse.json({
        success: true,
        message: `✅ Credentials saved and validated successfully! Test order created: ${orderData.id}`,
        mode: mode,
        key_id: key_id,
        test_order_id: orderData.id
      })

    } catch (testError: any) {
      return NextResponse.json({
        success: true,
        warning: 'Credentials saved but could not validate. Please test manually.',
        message: 'Credentials saved successfully',
        mode: mode,
        key_id: key_id
      })
    }

  } catch (error: any) {
    console.error('Error fixing credentials:', error)
    return NextResponse.json(
      { error: 'Failed to fix credentials', details: error.message },
      { status: 500 }
    )
  }
}
