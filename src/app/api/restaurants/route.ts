import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'

export async function GET() {
  try {
    const { data: restaurants, error } = await supabase
      .from('restaurants')
      .select('id, name, slug, address, cuisine_tags, seating_capacity, restaurant_is_active, online_ordering_enabled')
      .eq('restaurant_is_active', true)
      .order('name')

    if (error) {
      console.error('Error fetching restaurants:', error)
      return NextResponse.json(
        { error: 'Failed to fetch restaurants' },
        { status: 500 }
      )
    }

    return NextResponse.json({ restaurants: restaurants || [] })
  } catch (error) {
    console.error('Error in restaurants API:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
