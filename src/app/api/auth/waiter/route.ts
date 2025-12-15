// Waiter Authentication API
import { NextRequest, NextResponse } from 'next/server'
import {
  authenticateWaiter,
  verifySession,
  logoutWaiter,
  changeWaiterPassword
} from '@/lib/waiter-auth'
import { WaiterLoginRequest } from '@/types/waiter.types'

/**
 * POST /api/auth/waiter
 * Handle waiter login, logout, and password change
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { action } = body

    // Get device info and IP address
    const userAgent = request.headers.get('user-agent') || undefined
    const ipAddress = request.headers.get('x-forwarded-for') || 
                     request.headers.get('x-real-ip') || 
                     undefined

    switch (action) {
      case 'login': {
        const { waiter_id, password } = body as WaiterLoginRequest

        // Validate input
        if (!waiter_id || !password) {
          return NextResponse.json(
            {
              success: false,
              error: 'Waiter ID and password are required'
            },
            { status: 400 }
          )
        }

        // Authenticate waiter
        const result = await authenticateWaiter(
          waiter_id,
          password,
          userAgent,
          ipAddress
        )

        if (!result.success) {
          return NextResponse.json(
            {
              success: false,
              error: result.error
            },
            { status: 401 }
          )
        }

        // Return success with waiter data and session token
        return NextResponse.json({
          success: true,
          waiter: {
            id: result.waiter!.id,
            waiter_name: result.waiter!.waiter_name,
            waiter_id: result.waiter!.waiter_id,
            restaurant_id: result.waiter!.restaurant_id,
            role: 'waiter' as const
          },
          session_token: result.session!.session_token,
          expires_at: result.session!.expires_at
        })
      }

      case 'logout': {
        const { session_token } = body

        if (!session_token) {
          return NextResponse.json(
            {
              success: false,
              error: 'Session token is required'
            },
            { status: 400 }
          )
        }

        const result = await logoutWaiter(session_token)

        if (!result.success) {
          return NextResponse.json(
            {
              success: false,
              error: result.error
            },
            { status: 400 }
          )
        }

        return NextResponse.json({
          success: true,
          message: 'Logged out successfully'
        })
      }

      case 'change-password': {
        const { waiter_id, current_password, new_password } = body

        if (!waiter_id || !current_password || !new_password) {
          return NextResponse.json(
            {
              success: false,
              error: 'All fields are required'
            },
            { status: 400 }
          )
        }

        // Validate new password strength
        if (new_password.length < 8) {
          return NextResponse.json(
            {
              success: false,
              error: 'New password must be at least 8 characters'
            },
            { status: 400 }
          )
        }

        const result = await changeWaiterPassword(
          waiter_id,
          current_password,
          new_password
        )

        if (!result.success) {
          return NextResponse.json(
            {
              success: false,
              error: result.error
            },
            { status: 400 }
          )
        }

        return NextResponse.json({
          success: true,
          message: 'Password changed successfully. Please login again.'
        })
      }

      default:
        return NextResponse.json(
          {
            success: false,
            error: 'Invalid action'
          },
          { status: 400 }
        )
    }
  } catch (error) {
    console.error('Waiter auth API error:', error)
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
 * GET /api/auth/waiter
 * Verify waiter session
 */
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const sessionToken = searchParams.get('session')

    if (!sessionToken) {
      return NextResponse.json(
        {
          success: false,
          error: 'Session token is required'
        },
        { status: 400 }
      )
    }

    const result = await verifySession(sessionToken)

    if (!result.success) {
      return NextResponse.json(
        {
          success: false,
          error: result.error
        },
        { status: 401 }
      )
    }

    return NextResponse.json({
      success: true,
      waiter: {
        id: result.waiter!.id,
        waiter_name: result.waiter!.waiter_name,
        waiter_id: result.waiter!.waiter_id,
        restaurant_id: result.waiter!.restaurant_id,
        role: 'waiter' as const
      }
    })
  } catch (error) {
    console.error('Session verification API error:', error)
    return NextResponse.json(
      {
        success: false,
        error: 'Internal server error'
      },
      { status: 500 }
    )
  }
}
