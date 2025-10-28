import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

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

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const slug = searchParams.get('slug')
    const name = searchParams.get('name')

    if (!slug && !name) {
      // Return all restaurants
      const { data, error } = await supabaseAdmin
        .from('restaurants')
        .select('id, name, slug, restaurant_username')
        .order('name')

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 })
      }

      return NextResponse.json({ restaurants: data })
    }

    // Search by slug or name
    let query = supabaseAdmin
      .from('restaurants')
      .select('id, name, slug, restaurant_username')

    if (slug) {
      query = query.eq('slug', slug)
    } else if (name) {
      query = query.ilike('name', `%${name}%`)
    }

    const { data, error } = await query

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    if (!data || data.length === 0) {
      return NextResponse.json({ error: 'Restaurant not found' }, { status: 404 })
    }

    return NextResponse.json({ restaurants: data })

  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
