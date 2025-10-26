/**
 * INVENTORY SETUP API ENDPOINT
 * POST /api/inventory/setup - Initialize inventory system
 */

import { NextRequest, NextResponse } from 'next/server'
import { enhancedInventoryService } from '@/lib/enhanced-inventory-service'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { restaurant_id, custom_portions } = body

    if (!restaurant_id) {
      return NextResponse.json(
        { success: false, error: 'restaurant_id is required', code: 'MISSING_RESTAURANT_ID' },
        { status: 400 }
      )
    }

    let portions

    if (custom_portions && Array.isArray(custom_portions) && custom_portions.length > 0) {
      portions = []
      for (let i = 0; i < custom_portions.length; i++) {
        const portion = custom_portions[i]
        
        if (!portion.label || portion.multiplier === undefined) {
          return NextResponse.json(
            { success: false, error: `Custom portion ${i + 1}: label and multiplier are required`, code: 'INVALID_CUSTOM_PORTION' },
            { status: 400 }
          )
        }

        const createdPortion = await enhancedInventoryService.upsertPortion(restaurant_id, {
          label: portion.label,
          multiplier: Number(portion.multiplier),
          is_default: Boolean(portion.is_default),
          sort_order: i + 1
        })
        
        portions.push(createdPortion)
      }
    } else {
      portions = await enhancedInventoryService.createDefaultPortions(restaurant_id)
    }

    return NextResponse.json({
      success: true,
      data: {
        restaurant_id,
        portions_created: portions.length,
        portions
      },
      message: `Inventory system initialized with ${portions.length} portions`
    })
  } catch (error) {
    console.error('Error setting up inventory:', error)
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Unknown error', code: 'SETUP_ERROR' },
      { status: 500 }
    )
  }
}
