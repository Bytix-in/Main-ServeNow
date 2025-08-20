import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'

export async function POST(request: NextRequest) {
  try {
    console.log('Setting up restaurant status feature...')

    // First, check if any restaurants exist and what columns they have
    const { data: sampleRestaurant, error: sampleError } = await supabase
      .from('restaurants')
      .select('*')
      .limit(1)
      .single()

    if (sampleError && sampleError.code !== 'PGRST116') {
      console.error('Error checking restaurants:', sampleError)
      return NextResponse.json(
        { error: 'Failed to check restaurant table' },
        { status: 500 }
      )
    }

    console.log('Sample restaurant data:', sampleRestaurant)

    // Check if is_active column exists
    const hasIsActiveColumn = sampleRestaurant && 'is_active' in sampleRestaurant

    if (hasIsActiveColumn) {
      return NextResponse.json({
        success: true,
        message: 'Restaurant status feature is already set up!',
        column_exists: true
      })
    }

    // Try to add the column using a direct update approach
    // Since we can't use ALTER TABLE directly, we'll try to update a restaurant with is_active
    // and see if it works
    
    if (sampleRestaurant) {
      try {
        const { error: testUpdateError } = await supabase
          .from('restaurants')
          .update({ is_active: true })
          .eq('id', sampleRestaurant.id)

        if (testUpdateError) {
          console.log('Column does not exist, needs manual migration')
          return NextResponse.json({
            success: false,
            message: 'Database migration required',
            instructions: 'Please run the following SQL in your Supabase SQL Editor:',
            sql: `
-- Add restaurant status column
ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT true;

-- Update existing restaurants to be active
UPDATE restaurants SET is_active = true WHERE is_active IS NULL;

-- Add index for performance
CREATE INDEX IF NOT EXISTS idx_restaurants_is_active ON restaurants(is_active);
            `.trim(),
            error: 'Column is_active does not exist'
          }, { status: 400 })
        } else {
          // Column exists and update worked
          return NextResponse.json({
            success: true,
            message: 'Restaurant status feature is working!',
            column_exists: true
          })
        }
      } catch (updateError) {
        console.error('Error testing update:', updateError)
        return NextResponse.json({
          success: false,
          message: 'Manual database migration required',
          sql: 'ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT true;'
        }, { status: 400 })
      }
    } else {
      return NextResponse.json({
        success: false,
        message: 'No restaurants found in database',
        instructions: 'Please add a restaurant first, then run the migration'
      }, { status: 400 })
    }

  } catch (error) {
    console.error('Error in restaurant status setup:', error)
    return NextResponse.json(
      { 
        error: 'Setup failed', 
        details: error instanceof Error ? error.message : 'Unknown error' 
      },
      { status: 500 }
    )
  }
}

export async function GET(request: NextRequest) {
  try {
    // Check if the feature is set up by trying to fetch a restaurant with is_active
    const { data: restaurant, error } = await supabase
      .from('restaurants')
      .select('id, name, is_active')
      .limit(1)
      .single()

    if (error && error.code === 'PGRST116') {
      return NextResponse.json({
        setup: false,
        message: 'No restaurants found'
      })
    }

    if (error) {
      return NextResponse.json({
        setup: false,
        message: 'Column is_active does not exist',
        error: error.message
      })
    }

    return NextResponse.json({
      setup: true,
      message: 'Restaurant status feature is ready',
      sample_restaurant: restaurant
    })

  } catch (error) {
    return NextResponse.json({
      setup: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    })
  }
}