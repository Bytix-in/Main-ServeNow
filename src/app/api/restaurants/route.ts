import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'

export async function GET() {
  try {
    // Log environment check
    console.log('Supabase URL configured:', !!process.env.NEXT_PUBLIC_SUPABASE_URL)
    console.log('Supabase Anon Key configured:', !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)

    const { data: restaurants, error } = await supabase
      .from('restaurants')
      .select('id, name, slug, address, cuisine_tags, seating_capacity, restaurant_is_active, online_ordering_enabled')
      .eq('restaurant_is_active', true)
      .order('name')

    if (error) {
      console.error('Supabase error fetching restaurants:', {
        message: error.message,
        details: error.details,
        hint: error.hint,
        code: error.code
      })
      return NextResponse.json(
        { 
          error: 'Failed to fetch restaurants',
          details: error.message,
          code: error.code
        },
        { status: 500 }
      )
    }

    console.log('Successfully fetched restaurants:', restaurants?.length || 0)
    return NextResponse.json({ restaurants: restaurants || [] })
  } catch (error) {
    console.error('Unexpected error in restaurants API:', error)
    return NextResponse.json(
      { 
        error: 'Internal server error',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}
