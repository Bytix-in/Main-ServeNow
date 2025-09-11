import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { autoRefreshToken: false, persistSession: false } }
)

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const {
      id,
      name,
      email,
      phone_number,
      address,
      cuisine_tags,
      seating_capacity
    } = body || {}

    if (!id) {
      return NextResponse.json({ error: 'Restaurant id is required' }, { status: 400 })
    }

    const { error } = await supabaseAdmin
      .from('restaurants')
      .update({
        name,
        email,
        phone_number,
        address,
        cuisine_tags,
        seating_capacity: seating_capacity ? parseInt(String(seating_capacity)) : null,
        updated_at: new Date().toISOString()
      })
      .eq('id', id)

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 })
  }
}


