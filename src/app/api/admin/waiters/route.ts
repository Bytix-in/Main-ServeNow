// Admin Waiter Management API
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { Database } from '@/types/database.types'
import { hashPassword } from '@/lib/waiter-auth'
import { CreateWaiterRequest } from '@/types/waiter.types'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!

const supabaseAdmin = createClient<Database>(supabaseUrl, supabaseServiceKey)

/**
 * Verify admin session (placeholder - integrate with your auth system)
 */
async function verifyAdminSession(request: NextRequest): Promise<{
  success: boolean
  restaurantId?: string
  error?: string
}> {
  // TODO: Integrate with your existing admin authentication
  // For now, we'll extract restaurant_id from query params
  const restaurantId = request.nextUrl.searchParams.get('restaurant_id')
  
  if (!restaurantId) {
    return {
      success: false,
      error: 'Restaurant ID required'
    }
  }

  return {
    success: true,
    restaurantId
  }
}

/**
 * GET /api/admin/waiters
 * Get all waiters for a restaurant
 */
export async function GET(request: NextRequest) {
  try {
    const authResult = await verifyAdminSession(request)
    if (!authResult.success) {
      return NextResponse.json(
        {
          success: false,
          error: authResult.error
        },
        { status: 401 }
      )
    }

    const searchParams = request.nextUrl.searchParams
    const isActive = searchParams.get('is_active')

    // Build query
    let query = supabaseAdmin
      .from('waiter_accounts')
      .select('*')
      .eq('restaurant_id', authResult.restaurantId!)
      .order('created_at', { ascending: false })

    // Filter by active status if provided
    if (isActive !== null) {
      query = query.eq('is_active', isActive === 'true')
    }

    const { data: waiters, error } = await query

    if (error) {
      console.error('Fetch waiters error:', error)
      return NextResponse.json(
        {
          success: false,
          error: 'Failed to fetch waiters'
        },
        { status: 500 }
      )
    }

    // Remove password hash from response
    const sanitizedWaiters = waiters.map(waiter => {
      const { waiter_password_hash, login_session_token, ...rest } = waiter
      return rest
    })

    return NextResponse.json({
      success: true,
      waiters: sanitizedWaiters
    })
  } catch (error) {
    console.error('Get waiters API error:', error)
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
 * POST /api/admin/waiters
 * Create new waiter account
 */
export async function POST(request: NextRequest) {
  try {
    const authResult = await verifyAdminSession(request)
    if (!authResult.success) {
      return NextResponse.json(
        {
          success: false,
          error: authResult.error
        },
        { status: 401 }
      )
    }

    const body: CreateWaiterRequest = await request.json()

    // Validate required fields
    if (!body.waiter_name || !body.waiter_id || !body.password) {
      return NextResponse.json(
        {
          success: false,
          error: 'Waiter name, ID, and password are required'
        },
        { status: 400 }
      )
    }

    // Validate password strength
    if (body.password.length < 8) {
      return NextResponse.json(
        {
          success: false,
          error: 'Password must be at least 8 characters'
        },
        { status: 400 }
      )
    }

    // Check if waiter_id already exists
    const { data: existing } = await supabaseAdmin
      .from('waiter_accounts')
      .select('id')
      .eq('waiter_id', body.waiter_id)
      .single()

    if (existing) {
      return NextResponse.json(
        {
          success: false,
          error: 'Waiter ID already exists'
        },
        { status: 400 }
      )
    }

    // Hash password
    const passwordHash = await hashPassword(body.password)

    // Create waiter account
    const { data: waiter, error: createError } = await supabaseAdmin
      .from('waiter_accounts')
      .insert({
        restaurant_id: body.restaurant_id,
        waiter_name: body.waiter_name,
        waiter_id: body.waiter_id,
        waiter_password_hash: passwordHash,
        phone_number: body.phone_number || null,
        email: body.email || null,
        is_active: true
      })
      .select()
      .single()

    if (createError || !waiter) {
      console.error('Create waiter error:', createError)
      return NextResponse.json(
        {
          success: false,
          error: 'Failed to create waiter account'
        },
        { status: 500 }
      )
    }

    // Remove password hash from response
    const { waiter_password_hash, login_session_token, ...sanitizedWaiter } = waiter

    return NextResponse.json({
      success: true,
      waiter: sanitizedWaiter,
      message: 'Waiter account created successfully'
    })
  } catch (error) {
    console.error('Create waiter API error:', error)
    return NextResponse.json(
      {
        success: false,
        error: 'Internal server error'
      },
      { status: 500 }
    )
  }
}
