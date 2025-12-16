// API Route: /api/restaurant/upi-settings
// Manage UPI payment settings for restaurants

import { NextRequest, NextResponse } from 'next/server'
import { 
  getRestaurantUPISettings, 
  updateRestaurantUPISettings 
} from '@/lib/upi-service'

/**
 * GET - Fetch restaurant UPI settings
 * Query params: restaurant_id
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const restaurantId = searchParams.get('restaurant_id')

    if (!restaurantId) {
      return NextResponse.json(
        { error: 'Restaurant ID is required' },
        { status: 400 }
      )
    }

    const settings = await getRestaurantUPISettings(restaurantId)

    return NextResponse.json({
      success: true,
      data: settings
    })
  } catch (error) {
    console.error('Error fetching UPI settings:', error)
    return NextResponse.json(
      { 
        error: 'Failed to fetch UPI settings',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}

/**
 * POST - Update restaurant UPI settings
 * Body: { restaurant_id, upi_id, upi_payee_name, upi_enabled }
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { restaurant_id, upi_id, upi_payee_name, upi_enabled } = body

    console.log('[API] Received POST request:', { restaurant_id, upi_id, upi_payee_name, upi_enabled })

    // Validate required fields
    if (!restaurant_id) {
      return NextResponse.json(
        { error: 'Restaurant ID is required' },
        { status: 400 }
      )
    }

    if (upi_enabled && !upi_id) {
      return NextResponse.json(
        { error: 'UPI ID is required when enabling UPI payments' },
        { status: 400 }
      )
    }

    if (upi_enabled && !upi_payee_name) {
      return NextResponse.json(
        { error: 'Payee name is required when enabling UPI payments' },
        { status: 400 }
      )
    }

    const settingsToUpdate = {
      upi_id: upi_id || null,
      upi_payee_name: upi_payee_name || null,
      upi_enabled: upi_enabled || false
    }

    console.log('[API] Calling updateRestaurantUPISettings with:', settingsToUpdate)

    // Update settings
    await updateRestaurantUPISettings(restaurant_id, settingsToUpdate)

    console.log('[API] Update successful')

    return NextResponse.json({
      success: true,
      message: 'UPI settings updated successfully'
    })
  } catch (error) {
    console.error('[API] Error updating UPI settings:', error)
    return NextResponse.json(
      { 
        error: 'Failed to update UPI settings',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}
