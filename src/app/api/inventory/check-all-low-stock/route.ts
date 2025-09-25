import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { checkAndNotifyLowStock } from '@/lib/inventory-alerts'

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { autoRefreshToken: false, persistSession: false } }
)

export async function POST(request: NextRequest) {
  try {
    console.log('🔍 Starting bulk low stock check for all restaurants...')
    
    // Get all active restaurants
    const { data: restaurants, error: restaurantError } = await supabaseAdmin
      .from('restaurants')
      .select('id, name, email')
      .eq('status', 'active')
    
    if (restaurantError) {
      throw new Error(`Failed to fetch restaurants: ${restaurantError.message}`)
    }

    const results = []
    let totalNotificationsSent = 0
    let totalLowStockItems = 0

    for (const restaurant of restaurants) {
      console.log(`\n🏪 Checking ${restaurant.name}...`)
      
      const result = await checkAndNotifyLowStock(restaurant.id, 'scheduled_check')
      
      results.push({
        restaurantId: restaurant.id,
        restaurantName: restaurant.name,
        email: restaurant.email,
        ...result
      })
      
      if (result.success && result.emailSent) {
        totalNotificationsSent++
        totalLowStockItems += result.lowStockCount || 0
      }
    }

    console.log(`\n✅ Bulk check completed: ${totalNotificationsSent} notifications sent for ${totalLowStockItems} low stock items`)

    return NextResponse.json({
      success: true,
      message: `Checked ${restaurants.length} restaurants`,
      summary: {
        restaurantsChecked: restaurants.length,
        notificationsSent: totalNotificationsSent,
        totalLowStockItems: totalLowStockItems
      },
      results: results
    })

  } catch (error: any) {
    console.error('❌ Bulk low stock check failed:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: error.message,
        message: 'Failed to perform bulk low stock check'
      },
      { status: 500 }
    )
  }
}

// GET endpoint to check status without sending emails
export async function GET(request: NextRequest) {
  try {
    console.log('🔍 Checking low stock status for all restaurants (no emails)...')
    
    // Get all active restaurants
    const { data: restaurants, error: restaurantError } = await supabaseAdmin
      .from('restaurants')
      .select('id, name, email')
      .eq('status', 'active')
    
    if (restaurantError) {
      throw new Error(`Failed to fetch restaurants: ${restaurantError.message}`)
    }

    const results = []
    let totalLowStockItems = 0

    for (const restaurant of restaurants) {
      // Get low stock items without sending emails
      const { improvedInventoryService } = await import('@/lib/improved-inventory-service')
      const lowStockItems = await improvedInventoryService.getLowStockItems(restaurant.id)
      
      results.push({
        restaurantId: restaurant.id,
        restaurantName: restaurant.name,
        email: restaurant.email,
        lowStockCount: lowStockItems.length,
        lowStockItems: lowStockItems.map(item => ({
          name: item.item_name,
          current: item.quantity_available,
          threshold: item.minimum_threshold,
          unit: item.unit
        }))
      })
      
      totalLowStockItems += lowStockItems.length
    }

    return NextResponse.json({
      success: true,
      message: `Checked ${restaurants.length} restaurants`,
      summary: {
        restaurantsChecked: restaurants.length,
        totalLowStockItems: totalLowStockItems,
        restaurantsWithLowStock: results.filter(r => r.lowStockCount > 0).length
      },
      results: results
    })

  } catch (error: any) {
    console.error('❌ Bulk low stock status check failed:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: error.message,
        message: 'Failed to check low stock status'
      },
      { status: 500 }
    )
  }
}