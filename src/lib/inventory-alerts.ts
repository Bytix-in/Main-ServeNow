import { improvedInventoryService } from '@/lib/improved-inventory-service'
import { createClient } from '@supabase/supabase-js'

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { autoRefreshToken: false, persistSession: false } }
)

/**
 * Check for low stock items and send email notification if needed
 * This function can be called after any inventory operation
 */
export async function checkAndNotifyLowStock(restaurantId: string, context: string = 'inventory_update') {
  try {
    console.log(`🔍 Checking low stock for restaurant ${restaurantId} (${context})`)
    
    // Get all inventory items first, then filter for low stock (same approach as check-low-stock API)
    const { data: allItems, error: itemsError } = await supabaseAdmin
      .from('inventory_items')
      .select('item_name, quantity_available, minimum_threshold, unit')
      .eq('restaurant_id', restaurantId)
      .eq('status', 'active')

    if (itemsError) {
      throw new Error(`Failed to fetch inventory items: ${itemsError.message}`)
    }

    // Filter for low stock items in JavaScript
    const lowStockItems = allItems?.filter(item => 
      Number(item.quantity_available) <= Number(item.minimum_threshold)
    ) || []
    
    if (lowStockItems.length === 0) {
      console.log('✅ No low stock items found')
      return { success: true, lowStockCount: 0 }
    }

    console.log(`⚠️  Found ${lowStockItems.length} low stock items`)
    
    // Get restaurant details for email
    const { data: restaurant } = await supabaseAdmin
      .from('restaurants')
      .select('name, email')
      .eq('id', restaurantId)
      .single()

    if (!restaurant?.email) {
      console.log('❌ No email configured for restaurant')
      return { success: false, error: 'No email configured for restaurant' }
    }

    // Send low stock notification
    const { sendLowStockNotification } = await import('@/lib/email-service')
    const emailResult = await sendLowStockNotification(restaurant.email, restaurant.name, lowStockItems)
    
    if (emailResult.success) {
      console.log(`📧 Low stock notification sent successfully (${context})`)
      return { 
        success: true, 
        lowStockCount: lowStockItems.length,
        emailSent: true,
        recipient: restaurant.email
      }
    } else {
      console.error(`❌ Failed to send low stock notification: ${emailResult.error}`)
      return { 
        success: false, 
        error: emailResult.error,
        lowStockCount: lowStockItems.length
      }
    }
    
  } catch (error) {
    console.error(`❌ Error in checkAndNotifyLowStock (${context}):`, error)
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error' 
    }
  }
}