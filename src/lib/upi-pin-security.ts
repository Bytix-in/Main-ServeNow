import bcrypt from 'bcryptjs'
import { supabaseServer } from './supabase-server'

const SALT_ROUNDS = 12
const MAX_FAILED_ATTEMPTS = 3
const LOCK_DURATION_MINUTES = 15
const OTP_EXPIRY_MINUTES = 5
const OTP_LENGTH = 6

export interface PINStatus {
  exists: boolean
  isLocked: boolean
  lockedUntil?: Date
  failedAttempts: number
}

export interface PINVerificationResult {
  success: boolean
  locked?: boolean
  lockedUntil?: Date
  remainingAttempts?: number
  error?: string
}

// Check PIN status
export async function checkPINStatus(restaurantId: string): Promise<PINStatus> {
  try {
    const { data, error } = await supabaseServer
      .from('upi_security')
      .select('pin_hash, failed_attempts, locked_until')
      .eq('restaurant_id', restaurantId)
      .single()

    if (error || !data) {
      return { exists: false, isLocked: false, failedAttempts: 0 }
    }

    const now = new Date()
    const isLocked = data.locked_until && new Date(data.locked_until) > now

    return {
      exists: !!data.pin_hash,
      isLocked: !!isLocked,
      lockedUntil: data.locked_until ? new Date(data.locked_until) : undefined,
      failedAttempts: data.failed_attempts || 0
    }
  } catch (error) {
    console.error('Error checking PIN status:', error)
    return { exists: false, isLocked: false, failedAttempts: 0 }
  }
}

// Create PIN (first time)
export async function createPIN(
  restaurantId: string,
  pin: string
): Promise<{ success: boolean; error?: string }> {
  try {
    // Validate PIN format
    if (!/^\d{4}$/.test(pin)) {
      return { success: false, error: 'PIN must be exactly 4 digits' }
    }

    // Check if PIN already exists
    const status = await checkPINStatus(restaurantId)
    if (status.exists) {
      return { success: false, error: 'PIN already exists' }
    }

    // Hash PIN
    const pinHash = await bcrypt.hash(pin, SALT_ROUNDS)

    // Store PIN
    const { error } = await supabaseServer.from('upi_security').upsert({
      restaurant_id: restaurantId,
      pin_hash: pinHash,
      pin_set_at: new Date().toISOString(),
      failed_attempts: 0,
      locked_until: null
    })

    if (error) {
      console.error('Error creating PIN:', error)
      return { success: false, error: 'Failed to create PIN' }
    }

    // Log action
    await logSecurityAction(restaurantId, 'pin_created')

    return { success: true }
  } catch (error) {
    console.error('Error in createPIN:', error)
    return { success: false, error: 'Failed to create PIN' }
  }
}

// Verify PIN
export async function verifyPIN(
  restaurantId: string,
  pin: string
): Promise<PINVerificationResult> {
  try {
    // Check status first
    const status = await checkPINStatus(restaurantId)

    if (!status.exists) {
      return { success: false, error: 'PIN not set' }
    }

    if (status.isLocked) {
      return {
        success: false,
        locked: true,
        lockedUntil: status.lockedUntil,
        error: 'Account is locked due to too many failed attempts'
      }
    }

    // Get PIN hash
    const { data } = await supabaseServer
      .from('upi_security')
      .select('pin_hash, failed_attempts')
      .eq('restaurant_id', restaurantId)
      .single()

    if (!data) {
      return { success: false, error: 'PIN not found' }
    }

    // Verify PIN
    const isValid = await bcrypt.compare(pin, data.pin_hash)

    if (isValid) {
      // Reset failed attempts
      await supabaseServer
        .from('upi_security')
        .update({ failed_attempts: 0, locked_until: null })
        .eq('restaurant_id', restaurantId)

      await logSecurityAction(restaurantId, 'pin_verified')
      return { success: true }
    }

    // Increment failed attempts
    const newFailedAttempts = (data.failed_attempts || 0) + 1
    const shouldLock = newFailedAttempts >= MAX_FAILED_ATTEMPTS

    const updateData: any = {
      failed_attempts: newFailedAttempts
    }

    if (shouldLock) {
      const lockUntil = new Date()
      lockUntil.setMinutes(lockUntil.getMinutes() + LOCK_DURATION_MINUTES)
      updateData.locked_until = lockUntil.toISOString()
    }

    await supabaseServer
      .from('upi_security')
      .update(updateData)
      .eq('restaurant_id', restaurantId)

    await logSecurityAction(restaurantId, 'pin_failed', {
      failed_attempts: newFailedAttempts
    })

    return {
      success: false,
      locked: shouldLock,
      lockedUntil: shouldLock ? new Date(updateData.locked_until) : undefined,
      remainingAttempts: Math.max(0, MAX_FAILED_ATTEMPTS - newFailedAttempts),
      error: shouldLock
        ? 'Too many failed attempts. Account locked.'
        : 'Incorrect PIN'
    }
  } catch (error) {
    console.error('Error in verifyPIN:', error)
    return { success: false, error: 'Failed to verify PIN' }
  }
}

// Generate OTP
export function generateOTP(): string {
  return Math.floor(100000 + Math.random() * 900000).toString()
}

// Store OTP
export async function storeOTP(
  restaurantId: string,
  otp: string
): Promise<{ success: boolean; error?: string }> {
  try {
    // Hash OTP
    const otpHash = await bcrypt.hash(otp, SALT_ROUNDS)

    // Set expiry
    const expiresAt = new Date()
    expiresAt.setMinutes(expiresAt.getMinutes() + OTP_EXPIRY_MINUTES)

    // Invalidate old OTPs
    await supabaseServer
      .from('upi_pin_otps')
      .update({ used: true })
      .eq('restaurant_id', restaurantId)
      .eq('used', false)

    // Store new OTP
    const { error } = await supabaseServer.from('upi_pin_otps').insert({
      restaurant_id: restaurantId,
      otp_hash: otpHash,
      expires_at: expiresAt.toISOString(),
      used: false
    })

    if (error) {
      console.error('Error storing OTP:', error)
      return { success: false, error: 'Failed to generate OTP' }
    }

    await logSecurityAction(restaurantId, 'otp_sent')
    return { success: true }
  } catch (error) {
    console.error('Error in storeOTP:', error)
    return { success: false, error: 'Failed to generate OTP' }
  }
}

// Verify OTP
export async function verifyOTP(
  restaurantId: string,
  otp: string
): Promise<{ success: boolean; error?: string }> {
  try {
    // Get latest unused OTP
    const { data, error } = await supabaseServer
      .from('upi_pin_otps')
      .select('*')
      .eq('restaurant_id', restaurantId)
      .eq('used', false)
      .gt('expires_at', new Date().toISOString())
      .order('created_at', { ascending: false })
      .limit(1)
      .single()

    if (error || !data) {
      return { success: false, error: 'Invalid or expired OTP' }
    }

    // Verify OTP
    const isValid = await bcrypt.compare(otp, data.otp_hash)

    if (!isValid) {
      return { success: false, error: 'Invalid OTP' }
    }

    // Mark OTP as used
    await supabaseServer.from('upi_pin_otps').update({ used: true }).eq('id', data.id)

    await logSecurityAction(restaurantId, 'otp_verified')
    return { success: true }
  } catch (error) {
    console.error('Error in verifyOTP:', error)
    return { success: false, error: 'Failed to verify OTP' }
  }
}

// Reset PIN with OTP
export async function resetPIN(
  restaurantId: string,
  newPin: string,
  otp: string
): Promise<{ success: boolean; error?: string }> {
  try {
    // Verify OTP first
    const otpResult = await verifyOTP(restaurantId, otp)
    if (!otpResult.success) {
      return otpResult
    }

    // Validate new PIN
    if (!/^\d{4}$/.test(newPin)) {
      return { success: false, error: 'PIN must be exactly 4 digits' }
    }

    // Hash new PIN
    const pinHash = await bcrypt.hash(newPin, SALT_ROUNDS)

    // Update PIN and reset security fields
    const { error } = await supabaseServer
      .from('upi_security')
      .update({
        pin_hash: pinHash,
        pin_set_at: new Date().toISOString(),
        failed_attempts: 0,
        locked_until: null
      })
      .eq('restaurant_id', restaurantId)

    if (error) {
      console.error('Error resetting PIN:', error)
      return { success: false, error: 'Failed to reset PIN' }
    }

    await logSecurityAction(restaurantId, 'pin_reset')
    return { success: true }
  } catch (error) {
    console.error('Error in resetPIN:', error)
    return { success: false, error: 'Failed to reset PIN' }
  }
}

// Security logging
async function logSecurityAction(
  restaurantId: string,
  action: string,
  metadata?: any
) {
  try {
    await supabaseServer.from('upi_security_logs').insert({
      restaurant_id: restaurantId,
      action,
      metadata: metadata || null,
      created_at: new Date().toISOString()
    })
  } catch (error) {
    console.error('Error logging security action:', error)
  }
}
