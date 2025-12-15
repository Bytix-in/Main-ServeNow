// Admin Waiter Details API
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { Database } from '@/types/database.types'
import { hashPassword } from '@/lib/waiter-auth'
import { UpdateWaiterRequest } from '@/types/waiter.types'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!

const supabaseAdmin = createClient<Database>(supabaseUrl, supabaseServiceKey)

/**
 * GET /api/admin/waiters/[waiterId]
 * Get waiter details
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { waiterId: string } }
) {
  try {
    const { waiterId } = params

    const { data: waiter, error } = await supabaseAdmin
      .from('waiter_accounts')
      .select('*')
      .eq('id', waiterId)
      .single()

    if (error || !waiter) {
      return NextResponse.json(
        {
          success: false,
          error: 'Waiter not found'
        },
        { status: 404 }
      )
    }

    // Remove sensitive data
    const { waiter_password_hash, login_session_token, ...sanitizedWaiter } = waiter

    return NextResponse.json({
      success: true,
      waiter: sanitizedWaiter
    })
  } catch (error) {
    console.error('Get waiter details API error:', error)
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
 * PATCH /api/admin/waiters/[waiterId]
 * Update waiter account
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: { waiterId: string } }
) {
  try {
    const { waiterId } = params
    const body: UpdateWaiterRequest = await request.json()

    // Build update object
    const updateData: any = {
      updated_at: new Date().toISOString()
    }

    if (body.waiter_name !== undefined) {
      updateData.waiter_name = body.waiter_name
    }

    if (body.phone_number !== undefined) {
      updateData.phone_number = body.phone_number
    }

    if (body.email !== undefined) {
      updateData.email = body.email
    }

    if (body.is_active !== undefined) {
      updateData.is_active = body.is_active
    }

    if (body.password) {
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

      updateData.waiter_password_hash = await hashPassword(body.password)

      // Invalidate all sessions if password changed
      await supabaseAdmin
        .from('waiter_sessions')
        .delete()
        .eq('waiter_id', waiterId)
    }

    // Update waiter
    const { data: waiter, error: updateError } = await supabaseAdmin
      .from('waiter_accounts')
      .update(updateData)
      .eq('id', waiterId)
      .select()
      .single()

    if (updateError || !waiter) {
      console.error('Update waiter error:', updateError)
      return NextResponse.json(
        {
          success: false,
          error: 'Failed to update waiter'
        },
        { status: 500 }
      )
    }

    // Remove sensitive data
    const { waiter_password_hash, login_session_token, ...sanitizedWaiter } = waiter

    return NextResponse.json({
      success: true,
      waiter: sanitizedWaiter,
      message: 'Waiter updated successfully'
    })
  } catch (error) {
    console.error('Update waiter API error:', error)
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
 * DELETE /api/admin/waiters/[waiterId]
 * Deactivate waiter account (soft delete)
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: { waiterId: string } }
) {
  try {
    const { waiterId } = params

    // Soft delete by setting is_active to false
    const { error } = await supabaseAdmin
      .from('waiter_accounts')
      .update({
        is_active: false,
        updated_at: new Date().toISOString()
      })
      .eq('id', waiterId)

    if (error) {
      console.error('Deactivate waiter error:', error)
      return NextResponse.json(
        {
          success: false,
          error: 'Failed to deactivate waiter'
        },
        { status: 500 }
      )
    }

    // Invalidate all sessions
    await supabaseAdmin
      .from('waiter_sessions')
      .delete()
      .eq('waiter_id', waiterId)

    return NextResponse.json({
      success: true,
      message: 'Waiter deactivated successfully'
    })
  } catch (error) {
    console.error('Delete waiter API error:', error)
    return NextResponse.json(
      {
        success: false,
        error: 'Internal server error'
      },
      { status: 500 }
    )
  }
}
