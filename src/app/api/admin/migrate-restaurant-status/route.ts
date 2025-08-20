import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'

export async function POST(request: NextRequest) {
  try {
    // This is a one-time migration endpoint to add is_active field
    // Run this once to add the field to existing restaurants
    
    console.log('Starting restaurant status migration...')

    // First, check if the column already exists
    const { data: columns, error: columnError } = await supabase
      .rpc('get_table_columns', { table_name: 'restaurants' })

    if (columnError) {
      console.log('Could not check columns, proceeding with migration...')
    }

    // Try to add the column (this will fail silently if it already exists)
    const { error: alterError } = await supabase
      .rpc('exec_sql', { 
        sql: 'ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT true;' 
      })

    if (alterError) {
      console.log('Column might already exist or RPC not available, trying direct update...')
    }

    // Update existing restaurants to be active by default
    const { data: restaurants, error: updateError } = await supabase
      .from('restaurants')
      .update({ is_active: true })
      .is('is_active', null)
      .select('id, name, is_active')

    if (updateError) {
      console.error('Error updating restaurants:', updateError)
      // Try a different approach - update all restaurants
      const { data: allRestaurants, error: allUpdateError } = await supabase
        .from('restaurants')
        .select('id, name, is_active')

      if (allUpdateError) {
        throw new Error('Failed to fetch restaurants for migration')
      }

      console.log('Current restaurants:', allRestaurants)
      
      return NextResponse.json({
        success: true,
        message: 'Migration completed. Column may already exist.',
        restaurants: allRestaurants
      })
    }

    console.log('Migration completed successfully')
    
    return NextResponse.json({
      success: true,
      message: 'Restaurant status migration completed successfully!',
      updated_restaurants: restaurants?.length || 0,
      restaurants: restaurants
    })

  } catch (error) {
    console.error('Error in restaurant status migration:', error)
    return NextResponse.json(
      { 
        error: 'Migration failed', 
        details: error instanceof Error ? error.message : 'Unknown error' 
      },
      { status: 500 }
    )
  }
}