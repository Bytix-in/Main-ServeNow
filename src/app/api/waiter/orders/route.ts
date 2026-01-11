// Waiter Orders API
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { Database } from '@/types/database.types'
import { verifySession } from '@/lib/waiter-auth'
import { WaiterCreateOrderRequest } from '@/types/waiter.types'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!

const supabaseAdmin = createClient<Database>(supabaseUrl, supabaseServiceKey)

/**
 * Generate unique order ID
 */
function generateOrderId(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
  let result = ''
  for (let i = 0; i < 6; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return result
}

/**
 * POST /api/waiter/orders
 * Create new order from waiter
 */
export async function POST(request: NextRequest) {
  try {
    const sessionToken = request.headers.get('authorization')?.replace('Bearer ', '')
    const body: WaiterCreateOrderRequest = await request.json()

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

    const waiter = sessionResult.waiter!

    // Validate waiter belongs to restaurant
    if (waiter.restaurant_id !== body.restaurant_id) {
      return NextResponse.json(
        {
          success: false,
          error: 'Unauthorized access to this restaurant'
        },
        { status: 403 }
      )
    }

    // Validate required fields
    if (!body.customer_name || !body.customer_phone || !body.table_number) {
      return NextResponse.json(
        {
          success: false,
          error: 'Customer name, phone, and table number are required'
        },
        { status: 400 }
      )
    }

    if (!body.items || body.items.length === 0) {
      return NextResponse.json(
        {
          success: false,
          error: 'Order must contain at least one item'
        },
        { status: 400 }
      )
    }

    // Fetch portion multipliers for items with quantity options
    const itemsWithMultipliers = await Promise.all(
      body.items.map(async (item: any) => {
        if (item.quantity_option_id) {
          try {
            const { data: quantityOption } = await supabaseAdmin
              .from('quantity_options')
              .select(`
                label,
                portion_size_id,
                portion_sizes!inner (
                  multiplier
                )
              `)
              .eq('id', item.quantity_option_id)
              .single()
            
            if (quantityOption) {
              // portion_sizes is a single object when using !inner
              const portionSizes = quantityOption.portion_sizes as any
              const multiplier = portionSizes?.multiplier || 1.0
              return {
                ...item,
                portion_multiplier: multiplier,
                quantity_option_label: quantityOption.label,
                portion_size_id: quantityOption.portion_size_id
              }
            }
          } catch (error) {
            // Error fetching quantity option, continue
          }
        }
        return { ...item, portion_multiplier: 1.0 }
      })
    )

    // Generate unique order ID
    const uniqueOrderId = generateOrderId()

    // Create order with table_id and items with multipliers
    const { data: order, error: orderError } = await supabaseAdmin
      .from('orders')
      .insert({
        restaurant_id: body.restaurant_id,
        customer_name: body.customer_name,
        customer_phone: body.customer_phone,
        table_number: body.table_number,
        table_id: body.table_id || null,
        customer_address: body.customer_note || null,
        order_type: 'dine_in',
        items: itemsWithMultipliers,
        total_amount: body.total_amount,
        subtotal: body.total_amount,
        status: 'pending',
        payment_status: 'pending',
        unique_order_id: uniqueOrderId,
        waiter_id: waiter.id,
        waiter_name: waiter.waiter_name,
        order_source: 'waiter'
      })
      .select()
      .single()

    if (orderError || !order) {
      return NextResponse.json(
        {
          success: false,
          error: 'Failed to create order'
        },
        { status: 500 }
      )
    }

    // Reserve table if table_id is provided
    if (body.table_id) {
      try {
        const { error: reserveError } = await supabaseAdmin.rpc('reserve_table', {
          p_table_id: body.table_id,
          p_order_id: order.id,
          p_waiter_id: waiter.id
        })

        if (reserveError) {
          // Table reservation error, continue with order
          // The trigger will still update the table status
        }
      } catch (reserveErr) {
        // Continue with order creation
      }
    }

    // TODO: Trigger inventory deduction
    // This will be integrated with existing inventory service

    // Create edit log for initial order creation
    try {
      const { error: logError } = await supabaseAdmin
        .from('order_edit_logs')
        .insert({
          order_id: order.id,
          restaurant_id: body.restaurant_id,
          editor_name: waiter.waiter_name,
          edit_type: 'order_created',
          description: `Order created with ${itemsWithMultipliers.length} item${itemsWithMultipliers.length !== 1 ? 's' : ''}`,
          old_value: null,
          new_value: {
            items: itemsWithMultipliers.map((item: any) => ({
              dish_id: item.dish_id,
              dish_name: item.dish_name,
              quantity: item.quantity,
              price: item.price,
              total: item.total || (item.price * item.quantity)
            })),
            customer_name: body.customer_name,
            total_amount: body.total_amount,
            order_type: 'dine_in'
          },
          timestamp: new Date().toISOString()
        })
      
      if (logError) {
        console.error('Failed to create order creation log:', logError)
      }
    } catch (logError) {
      console.error('Exception creating order creation log:', logError)
    }

    // Generate KOT automatically (call service directly instead of HTTP)
    // This is optional - order creation succeeds even if KOT fails
    try {
      const { KOTService } = await import('@/lib/kot-service')
      
      const kotRequest = {
        order_id: order.id,
        kot_type: 'NEW' as const,
        items: body.items.map((item: any) => ({
          dish_id: item.dish_id,
          dish_name: item.dish_name,
          quantity: item.quantity,
          price: item.price,
          quantity_option_id: item.quantity_option_id,
          quantity_option_label: item.quantity_option_label
        })),
        special_instructions: body.customer_note || undefined,
        waiter_id: waiter.id,
        waiter_name: waiter.waiter_name,
        table_number: body.table_number
      }

      const kot = await KOTService.generateKOT(kotRequest)

      // Create print log
      const { error: printLogError } = await supabaseAdmin
        .from('kot_print_logs')
        .insert([{
          kot_id: kot.id,
          printer_name: 'Thermal Printer (Auto-print)',
          print_status: 'QUEUED',
          attempt_number: 1
        }])

      if (printLogError) {
        console.error('Failed to create KOT print log:', printLogError)
      }

    } catch (kotError) {
      console.error('KOT generation failed for waiter order:', kotError)
      // KOT generation failed - this is non-critical, order is still created successfully
      // Don't fail the order creation if KOT fails
    }

    return NextResponse.json({
      success: true,
      order: {
        id: order.id,
        unique_order_id: order.unique_order_id!,
        status: order.status,
        payment_status: order.payment_status
      }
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

/**
 * GET /api/waiter/orders
 * Get waiter's orders with filters
 */
export async function GET(request: NextRequest) {
  try {
    const sessionToken = request.headers.get('authorization')?.replace('Bearer ', '')
    const searchParams = request.nextUrl.searchParams
    
    const waiterId = searchParams.get('waiter_id')
    const status = searchParams.get('status')
    const date = searchParams.get('date')
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '20')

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

    const waiter = sessionResult.waiter!

    // Build query
    let query = supabaseAdmin
      .from('orders')
      .select('*', { count: 'exact' })
      .eq('waiter_id', waiter.id)
      .order('created_at', { ascending: false })

    // Apply filters
    if (status) {
      query = query.eq('status', status)
    }

    if (date) {
      const startOfDay = new Date(date)
      startOfDay.setHours(0, 0, 0, 0)
      const endOfDay = new Date(date)
      endOfDay.setHours(23, 59, 59, 999)
      
      query = query
        .gte('created_at', startOfDay.toISOString())
        .lte('created_at', endOfDay.toISOString())
    }

    // Apply pagination
    const from = (page - 1) * limit
    const to = from + limit - 1
    query = query.range(from, to)

    const { data: orders, error: ordersError, count } = await query

    if (ordersError) {
      return NextResponse.json(
        {
          success: false,
          error: 'Failed to fetch orders'
        },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      orders: orders || [],
      pagination: {
        page,
        limit,
        total: count || 0,
        totalPages: Math.ceil((count || 0) / limit)
      }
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
