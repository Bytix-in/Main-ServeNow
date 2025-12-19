// Waiter Menu API
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { Database } from '@/types/database.types'
import { verifySession } from '@/lib/waiter-auth'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!

const supabaseAdmin = createClient<Database>(supabaseUrl, supabaseServiceKey)

/**
 * GET /api/waiter/menu
 * Get restaurant menu for waiter
 */
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const restaurantId = searchParams.get('restaurant_id')
    const sessionToken = request.headers.get('authorization')?.replace('Bearer ', '')

    // Verify session
    if (!sessionToken) {
      return NextResponse.json(
        {
          success: false,
          error: 'Authentication required'
        },
        { status: 401 }
      )
    }

    const sessionResult = await verifySession(sessionToken)
    if (!sessionResult.success) {
      return NextResponse.json(
        {
          success: false,
          error: 'Invalid session'
        },
        { status: 401 }
      )
    }

    // Validate restaurant_id
    if (!restaurantId) {
      return NextResponse.json(
        {
          success: false,
          error: 'Restaurant ID is required'
        },
        { status: 400 }
      )
    }

    // Verify waiter belongs to this restaurant
    if (sessionResult.waiter!.restaurant_id !== restaurantId) {
      return NextResponse.json(
        {
          success: false,
          error: 'Unauthorized access to this restaurant'
        },
        { status: 403 }
      )
    }

    // Get menu items
    const { data: menuItems, error: menuError } = await supabaseAdmin
      .from('menu_items')
      .select('*')
      .eq('restaurant_id', restaurantId)
      .order('name')

    if (menuError) {
      return NextResponse.json(
        {
          success: false,
          error: 'Failed to fetch menu'
        },
        { status: 500 }
      )
    }

    // Get quantity options for items that have them
    const itemsWithOptions = menuItems.filter(item => item.has_quantity_options)
    const itemIds = itemsWithOptions.map(item => item.id)

    let quantityOptions: any[] = []
    if (itemIds.length > 0) {
      const { data: options, error: optionsError } = await supabaseAdmin
        .from('quantity_options')
        .select('*')
        .in('menu_item_id', itemIds)
        .order('sort_order', { ascending: true })

      if (optionsError) {
        // Quantity options fetch error, continue without options
      } else {
        quantityOptions = options || []
      }
    }

    // Combine menu items with their quantity options
    const menuWithOptions = menuItems.map(item => ({
      id: item.id,
      name: item.name,
      price: item.price,
      description: item.description,
      is_available: item.is_available,
      dish_type: item.dish_type,
      preparation_time: item.preparation_time,
      has_quantity_options: item.has_quantity_options,
      image_url: item.image_url,
      quantity_options: item.has_quantity_options
        ? quantityOptions.filter(opt => opt.menu_item_id === item.id)
        : []
    }))

    return NextResponse.json({
      success: true,
      menu_items: menuWithOptions
    })
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error: 'Internal server error'
      },
      { status: 500 }
    )
  }
}
