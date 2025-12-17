import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { getRestaurantById, updateRestaurantStatus } from '@/lib/restaurant-service'

// Create a Supabase client with service role key for admin operations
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

// GET - Fetch specific restaurant details
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params

    if (!id) {
      return NextResponse.json(
        { error: 'Restaurant ID is required' },
        { status: 400 }
      )
    }

    const restaurant = await getRestaurantById(id)

    return NextResponse.json({
      success: true,
      restaurant: restaurant
    })

  } catch (error) {
    console.error('Error fetching restaurant details:', error)
    return NextResponse.json(
      { 
        success: false,
        error: 'Failed to fetch restaurant details',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}

// PATCH - Update restaurant details
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params
    const body = await request.json()

    if (!id) {
      return NextResponse.json(
        { error: 'Restaurant ID is required' },
        { status: 400 }
      )
    }

    // Update restaurant in database
    const { data: restaurant, error } = await supabaseAdmin
      .from('restaurants')
      .update({
        ...body,
        updated_at: new Date().toISOString()
      })
      .eq('id', id)
      .select()
      .single()

    if (error) {
      console.error('Error updating restaurant:', error)
      return NextResponse.json(
        { error: 'Failed to update restaurant' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      message: 'Restaurant updated successfully',
      restaurant: restaurant
    })

  } catch (error) {
    console.error('Error updating restaurant:', error)
    return NextResponse.json(
      { error: 'Failed to update restaurant' },
      { status: 500 }
    )
  }
}

// DELETE - Delete restaurant with cascade deletion
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params

    if (!id) {
      return NextResponse.json(
        { error: 'Restaurant ID is required' },
        { status: 400 }
      )
    }

    // Delete all related data in the correct order to avoid foreign key constraints
    
    // 1. Delete order edit logs (references waiter_accounts)
    await supabaseAdmin.from('order_edit_logs').delete().eq('restaurant_id', id)
    
    // 2. Delete order history
    await supabaseAdmin.from('order_history').delete().eq('restaurant_id', id)
    
    // 3. Delete inventory deduction logs
    await supabaseAdmin.from('inventory_deduction_log').delete().eq('restaurant_id', id)
    
    // 4. Delete inventory consumption
    await supabaseAdmin.from('inventory_consumption').delete().eq('restaurant_id', id)
    
    // 5. Delete inventory batches
    await supabaseAdmin.from('inventory_batches').delete().eq('restaurant_id', id)
    
    // 6. Delete inventory monthly summary
    await supabaseAdmin.from('inventory_monthly_summary').delete().eq('restaurant_id', id)
    
    // 7. Delete recipes
    await supabaseAdmin.from('recipes').delete().eq('restaurant_id', id)
    
    // 8. Delete inventory items
    await supabaseAdmin.from('inventory_items').delete().eq('restaurant_id', id)
    
    // 9. Delete quantity options
    await supabaseAdmin.from('quantity_options').delete().eq('restaurant_id', id)
    
    // 10. Delete menu items
    await supabaseAdmin.from('menu_items').delete().eq('restaurant_id', id)
    
    // 11. Delete orders
    await supabaseAdmin.from('orders').delete().eq('restaurant_id', id)
    
    // 12. Delete tables
    await supabaseAdmin.from('tables').delete().eq('restaurant_id', id)
    
    // 13. Delete waiter accounts
    await supabaseAdmin.from('waiter_accounts').delete().eq('restaurant_id', id)
    
    // 14. Delete UPI security
    await supabaseAdmin.from('upi_security').delete().eq('restaurant_id', id)
    
    // 15. Delete UPI PIN OTPs
    await supabaseAdmin.from('upi_pin_otps').delete().eq('restaurant_id', id)
    
    // 16. Delete UPI security logs
    await supabaseAdmin.from('upi_security_logs').delete().eq('restaurant_id', id)
    
    // 17. Delete offers
    await supabaseAdmin.from('offers').delete().eq('restaurant_id', id)
    
    // 18. Delete suppliers
    await supabaseAdmin.from('suppliers').delete().eq('restaurant_id', id)
    
    // 19. Finally, delete the restaurant
    const { error } = await supabaseAdmin
      .from('restaurants')
      .delete()
      .eq('id', id)

    if (error) {
      console.error('Error deleting restaurant:', error)
      return NextResponse.json(
        { error: 'Failed to delete restaurant', details: error.message },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      message: 'Restaurant and all related data deleted successfully'
    })

  } catch (error) {
    console.error('Error deleting restaurant:', error)
    return NextResponse.json(
      { error: 'Failed to delete restaurant', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    )
  }
}