import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { decrypt } from '@/lib/payment-utils'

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
      return NextResponse.json({ error: 'Restaurant ID required' }, { status: 400 })
    }

    const { data, error } = await supabaseAdmin
      .from('payment_settings')
      .select('razorpay_test_key_id, razorpay_test_key_secret_encrypted, payment_mode')
      .eq('restaurant_id', restaurant_id)
      .single()

    if (error || !data) {
      return NextResponse.json({ error: 'Settings not found' }, { status: 404 })
    }

    const decryptedSecret = decrypt(data.razorpay_test_key_secret_encrypted)

    return NextResponse.json({
      key_id: data.razorpay_test_key_id,
      key_id_length: data.razorpay_test_key_id?.length || 0,
      secret_encrypted_length: data.razorpay_test_key_secret_encrypted?.length || 0,
      secret_decrypted_length: decryptedSecret.length,
      secret_first_10: decryptedSecret.substring(0, 10),
      secret_last_10: decryptedSecret.substring(decryptedSecret.length - 10),
      has_whitespace_start: decryptedSecret !== decryptedSecret.trimStart(),
      has_whitespace_end: decryptedSecret !== decryptedSecret.trimEnd(),
      payment_mode: data.payment_mode
    })

  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
