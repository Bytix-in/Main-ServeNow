// Waiter Authentication Library
import bcrypt from 'bcryptjs'
import { createClient } from '@supabase/supabase-js'
import { Database } from '@/types/database.types'
import { WaiterAccount, WaiterSession } from '@/types/waiter.types'

// Create Supabase client with service role for admin operations
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!

const supabaseAdmin = createClient<Database>(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
})

// Constants
const SALT_ROUNDS = 10
const SESSION_DURATION_HOURS = 8
const MAX_LOGIN_ATTEMPTS = 5
const LOCKOUT_DURATION_MINUTES = 15

/**
 * Hash a password using bcrypt
 */
export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, SALT_ROUNDS)
}

/**
 * Verify a password against a hash
 */
export async function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash)
}

/**
 * Generate a cryptographically secure session token
 */
export function generateSessionToken(): string {
  const array = new Uint8Array(32)
  crypto.getRandomValues(array)
  return Array.from(array, byte => byte.toString(16).padStart(2, '0')).join('')
}

/**
 * Calculate session expiry time
 */
export function getSessionExpiry(): Date {
  const expiry = new Date()
  expiry.setHours(expiry.getHours() + SESSION_DURATION_HOURS)
  return expiry
}

/**
 * Authenticate waiter with credentials
 */
export async function authenticateWaiter(
  waiterId: string,
  password: string,
  deviceInfo?: string,
  ipAddress?: string
): Promise<{
  success: boolean
  waiter?: WaiterAccount
  session?: WaiterSession
  error?: string
}> {
  try {
    // Find waiter by waiter_id
    const { data: waiter, error: waiterError } = await supabaseAdmin
      .from('waiter_accounts')
      .select('*')
      .eq('waiter_id', waiterId)
      .single()

    if (waiterError || !waiter) {
      return {
        success: false,
        error: 'Invalid waiter ID or password'
      }
    }

    // Check if account is active
    if (!waiter.is_active) {
      return {
        success: false,
        error: 'Account is deactivated. Please contact admin.'
      }
    }

    // Verify password
    const isValidPassword = await verifyPassword(
      password,
      waiter.waiter_password_hash
    )

    if (!isValidPassword) {
      return {
        success: false,
        error: 'Invalid waiter ID or password'
      }
    }

    // Generate session token
    const sessionToken = generateSessionToken()
    const expiresAt = getSessionExpiry()

    // Create session
    const { data: session, error: sessionError } = await supabaseAdmin
      .from('waiter_sessions')
      .insert({
        waiter_id: waiter.id,
        session_token: sessionToken,
        device_info: deviceInfo || null,
        ip_address: ipAddress || null,
        expires_at: expiresAt.toISOString()
      })
      .select()
      .single()

    if (sessionError || !session) {
      return {
        success: false,
        error: 'Failed to create session'
      }
    }

    // Update last login time
    await supabaseAdmin
      .from('waiter_accounts')
      .update({
        last_login_at: new Date().toISOString(),
        login_session_token: sessionToken
      })
      .eq('id', waiter.id)

    return {
      success: true,
      waiter,
      session
    }
  } catch (error) {
    console.error('Authentication error:', error)
    return {
      success: false,
      error: 'Authentication failed. Please try again.'
    }
  }
}

/**
 * Verify session token and return waiter if valid
 */
export async function verifySession(
  sessionToken: string
): Promise<{
  success: boolean
  waiter?: WaiterAccount
  error?: string
}> {
  try {
    // Find session
    const { data: session, error: sessionError } = await supabaseAdmin
      .from('waiter_sessions')
      .select('*')
      .eq('session_token', sessionToken)
      .single()

    if (sessionError || !session) {
      return {
        success: false,
        error: 'Invalid session'
      }
    }

    // Check if session is expired
    if (new Date(session.expires_at) < new Date()) {
      // Delete expired session
      await supabaseAdmin
        .from('waiter_sessions')
        .delete()
        .eq('id', session.id)

      return {
        success: false,
        error: 'Session expired'
      }
    }

    // Get waiter account
    const { data: waiter, error: waiterError } = await supabaseAdmin
      .from('waiter_accounts')
      .select('*')
      .eq('id', session.waiter_id)
      .single()

    if (waiterError || !waiter) {
      return {
        success: false,
        error: 'Waiter not found'
      }
    }

    // Check if account is still active
    if (!waiter.is_active) {
      return {
        success: false,
        error: 'Account is deactivated'
      }
    }

    return {
      success: true,
      waiter
    }
  } catch (error) {
    console.error('Session verification error:', error)
    return {
      success: false,
      error: 'Session verification failed'
    }
  }
}

/**
 * Logout waiter by invalidating session
 */
export async function logoutWaiter(
  sessionToken: string
): Promise<{
  success: boolean
  error?: string
}> {
  try {
    // Delete session
    const { error } = await supabaseAdmin
      .from('waiter_sessions')
      .delete()
      .eq('session_token', sessionToken)

    if (error) {
      return {
        success: false,
        error: 'Failed to logout'
      }
    }

    return {
      success: true
    }
  } catch (error) {
    console.error('Logout error:', error)
    return {
      success: false,
      error: 'Logout failed'
    }
  }
}

/**
 * Change waiter password
 */
export async function changeWaiterPassword(
  waiterId: string,
  currentPassword: string,
  newPassword: string
): Promise<{
  success: boolean
  error?: string
}> {
  try {
    // Get waiter account
    const { data: waiter, error: waiterError } = await supabaseAdmin
      .from('waiter_accounts')
      .select('*')
      .eq('id', waiterId)
      .single()

    if (waiterError || !waiter) {
      return {
        success: false,
        error: 'Waiter not found'
      }
    }

    // Verify current password
    const isValidPassword = await verifyPassword(
      currentPassword,
      waiter.waiter_password_hash
    )

    if (!isValidPassword) {
      return {
        success: false,
        error: 'Current password is incorrect'
      }
    }

    // Hash new password
    const newPasswordHash = await hashPassword(newPassword)

    // Update password
    const { error: updateError } = await supabaseAdmin
      .from('waiter_accounts')
      .update({
        waiter_password_hash: newPasswordHash,
        updated_at: new Date().toISOString()
      })
      .eq('id', waiterId)

    if (updateError) {
      return {
        success: false,
        error: 'Failed to update password'
      }
    }

    // Invalidate all existing sessions for security
    await supabaseAdmin
      .from('waiter_sessions')
      .delete()
      .eq('waiter_id', waiterId)

    return {
      success: true
    }
  } catch (error) {
    console.error('Password change error:', error)
    return {
      success: false,
      error: 'Password change failed'
    }
  }
}

/**
 * Clean up expired sessions (should be run periodically)
 */
export async function cleanupExpiredSessions(): Promise<{
  success: boolean
  deletedCount?: number
  error?: string
}> {
  try {
    const { data, error } = await supabaseAdmin
      .from('waiter_sessions')
      .delete()
      .lt('expires_at', new Date().toISOString())
      .select()

    if (error) {
      return {
        success: false,
        error: 'Failed to cleanup sessions'
      }
    }

    return {
      success: true,
      deletedCount: data?.length || 0
    }
  } catch (error) {
    console.error('Session cleanup error:', error)
    return {
      success: false,
      error: 'Session cleanup failed'
    }
  }
}

/**
 * Get waiter by ID
 */
export async function getWaiterById(
  waiterId: string
): Promise<{
  success: boolean
  waiter?: WaiterAccount
  error?: string
}> {
  try {
    const { data: waiter, error } = await supabaseAdmin
      .from('waiter_accounts')
      .select('*')
      .eq('id', waiterId)
      .single()

    if (error || !waiter) {
      return {
        success: false,
        error: 'Waiter not found'
      }
    }

    return {
      success: true,
      waiter
    }
  } catch (error) {
    console.error('Get waiter error:', error)
    return {
      success: false,
      error: 'Failed to get waiter'
    }
  }
}
