import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { encrypt } from '@/lib/payment-utils'

// Create admin client for database operations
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
    const body = await request.json()
    const { 
      restaurant_id, 
      razorpay_test_key_id, 
      razorpay_test_key_secret,
      razorpay_live_key_id,
      razorpay_live_key_secret,
      payment_mode = 'test'
    } = body

    if (!restaurant_id) {
      return NextResponse.json(
        { 
          success: false,
          error: 'Restaurant ID is required' 
        },
        { status: 400 }
      )
    }

    // Validate credentials only if provided (allow cash-only setup)
    const hasTestCreds = razorpay_test_key_id && razorpay_test_key_secret
    const hasLiveCreds = razorpay_live_key_id && razorpay_live_key_secret
    const hasAnyCreds = hasTestCreds || hasLiveCreds

    // If credentials are partially provided, validate completeness
    if ((razorpay_test_key_id && !razorpay_test_key_secret) || (!razorpay_test_key_id && razorpay_test_key_secret)) {
      return NextResponse.json(
        { 
          success: false,
          error: 'Both test key ID and secret are required for test mode' 
        },
        { status: 400 }
      )
    }

    if ((razorpay_live_key_id && !razorpay_live_key_secret) || (!razorpay_live_key_id && razorpay_live_key_secret)) {
      return NextResponse.json(
        { 
          success: false,
          error: 'Both live key ID and secret are required for live mode' 
        },
        { status: 400 }
      )
    }

    // Encrypt the secrets (trim whitespace first)
    let encryptedTestSecret = null
    let encryptedLiveSecret = null

    try {
      if (razorpay_test_key_secret) {
        const trimmedSecret = razorpay_test_key_secret.trim()
        encryptedTestSecret = encrypt(trimmedSecret)
      }
      if (razorpay_live_key_secret) {
        const trimmedSecret = razorpay_live_key_secret.trim()
        encryptedLiveSecret = encrypt(trimmedSecret)
      }
    } catch (encryptError: any) {
      return NextResponse.json(
        { 
          success: false,
          error: 'Failed to encrypt credentials',
          details: encryptError.message
        },
        { status: 500 }
      )
    }

    // Check if payment settings already exist (don't use .single() to avoid error)
    const { data: existingSettings, error: checkError } = await supabaseAdmin
      .from('payment_settings')
      .select('id')
      .eq('restaurant_id', restaurant_id)
      .maybeSingle() // Use maybeSingle() instead of single() to avoid error when not found

    let result

    // Prepare update data (trim key IDs too)
    const updateData: any = {
      payment_gateway: 'razorpay',
      payment_mode,
      updated_at: new Date().toISOString()
    }

    if (razorpay_test_key_id) updateData.razorpay_test_key_id = razorpay_test_key_id.trim()
    if (encryptedTestSecret) updateData.razorpay_test_key_secret_encrypted = encryptedTestSecret
    if (razorpay_live_key_id) updateData.razorpay_live_key_id = razorpay_live_key_id.trim()
    if (encryptedLiveSecret) updateData.razorpay_live_key_secret_encrypted = encryptedLiveSecret

    if (existingSettings) {
      // Update existing settings
      const { data, error } = await supabaseAdmin
        .from('payment_settings')
        .update(updateData)
        .eq('restaurant_id', restaurant_id)
        .select()
        .single()

      if (error) {
        throw error
      }
      result = data
    } else {
      // Use upsert to handle race conditions
      const { data, error } = await supabaseAdmin
        .from('payment_settings')
        .upsert({
          restaurant_id,
          ...updateData,
          is_payment_enabled: hasAnyCreds ? false : false, // Disable online payments if no credentials
          cash_payment_enabled: true // Enable cash payments by default
        }, {
          onConflict: 'restaurant_id'
        })
        .select()
        .single()

      if (error) {
        throw error
      }
      result = data
    }

    // Return settings without the encrypted secrets
    const { 
      razorpay_test_key_secret_encrypted, 
      razorpay_live_key_secret_encrypted,
      ...safeResult 
    } = result
    
    return NextResponse.json({
      success: true,
      message: 'Payment settings saved successfully',
      data: safeResult
    })

  } catch (error: any) {
    return NextResponse.json(
      { 
        success: false,
        error: 'Failed to save payment settings',
        details: error.message
      },
      { status: 500 }
    )
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const restaurant_id = searchParams.get('restaurant_id')

    if (!restaurant_id) {
      return NextResponse.json(
        { 
          success: false,
          error: 'Restaurant ID is required' 
        },
        { status: 400 }
      )
    }

    const { data, error } = await supabaseAdmin
      .from('payment_settings')
      .select('id, restaurant_id, razorpay_test_key_id, razorpay_live_key_id, payment_mode, payment_gateway, is_payment_enabled, cash_payment_enabled, created_at, updated_at')
      .eq('restaurant_id', restaurant_id)
      .single()

    if (error && error.code !== 'PGRST116') {
      throw error
    }

    return NextResponse.json({
      success: true,
      data: data || null
    })

  } catch (error: any) {
    return NextResponse.json(
      { 
        success: false,
        error: 'Failed to fetch payment settings',
        details: error.message
      },
      { status: 500 }
    )
  }
}
