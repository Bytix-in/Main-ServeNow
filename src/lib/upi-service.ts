// UPI QR Code Generation Service

import QRCode from 'qrcode'
import { supabaseServer } from './supabase-server'
import type {
  UPISettings,
  GenerateUPIQRRequest,
  UPIQRResponse,
  UPIDeepLinkParams,
  UPIValidationResult,
  UPIPaymentLog
} from '@/types/upi.types'

/**
 * Validate UPI ID format
 * Format: username@bankname (e.g., restaurant@paytm)
 */
export function validateUPIID(upiId: string): UPIValidationResult {
  if (!upiId || typeof upiId !== 'string') {
    return { valid: false, error: 'UPI ID is required' }
  }

  // UPI ID regex: alphanumeric, dots, underscores, hyphens + @ + bank name
  const upiRegex = /^[a-zA-Z0-9._-]+@[a-zA-Z]+$/
  
  if (!upiRegex.test(upiId)) {
    return { 
      valid: false, 
      error: 'Invalid UPI ID format. Example: restaurant@paytm' 
    }
  }

  if (upiId.length > 255) {
    return { valid: false, error: 'UPI ID too long (max 255 characters)' }
  }

  return { valid: true }
}

/**
 * Validate payee name
 */
export function validatePayeeName(name: string): UPIValidationResult {
  if (!name || typeof name !== 'string') {
    return { valid: false, error: 'Payee name is required' }
  }

  if (name.length < 1 || name.length > 50) {
    return { valid: false, error: 'Payee name must be 1-50 characters' }
  }

  return { valid: true }
}

/**
 * Validate payment amount
 */
export function validateAmount(amount: number): UPIValidationResult {
  if (typeof amount !== 'number' || !Number.isFinite(amount)) {
    return { valid: false, error: 'Invalid amount' }
  }

  if (amount <= 0) {
    return { valid: false, error: 'Amount must be greater than 0' }
  }

  if (amount > 100000) {
    return { valid: false, error: 'Amount exceeds maximum limit (₹1,00,000)' }
  }

  // Check for valid decimal places (max 2)
  const amountStr = amount.toString()
  const decimalPart = amountStr.split('.')[1]
  if (decimalPart && decimalPart.length > 2) {
    return { valid: false, error: 'Amount can have maximum 2 decimal places' }
  }

  return { valid: true }
}

/**
 * Sanitize transaction note
 * Remove special characters and limit length
 */
export function sanitizeTransactionNote(note: string): string {
  return note
    .replace(/[^\w\s\-:]/g, '') // Keep only alphanumeric, spaces, hyphens, colons
    .trim()
    .substring(0, 100) // Limit to 100 characters
}

/**
 * Build UPI deep link string
 * Format: upi://pay?pa=UPI_ID&pn=NAME&am=AMOUNT&cu=INR&tn=NOTE
 */
export function buildUPIString(params: UPIDeepLinkParams): string {
  const encodedParams = {
    pa: params.pa,
    pn: encodeURIComponent(params.pn),
    am: params.am,
    cu: params.cu,
    tn: encodeURIComponent(params.tn)
  }
  
  return `upi://pay?pa=${encodedParams.pa}&pn=${encodedParams.pn}&am=${encodedParams.am}&cu=${encodedParams.cu}&tn=${encodedParams.tn}`
}

/**
 * Generate QR code from UPI string
 * Returns base64 PNG data URL
 */
export async function generateQRCode(data: string): Promise<string> {
  try {
    return await QRCode.toDataURL(data, {
      errorCorrectionLevel: 'M',
      type: 'image/png',
      width: 300,
      margin: 2,
      color: {
        dark: '#000000',
        light: '#FFFFFF'
      }
    })
  } catch (error) {
    console.error('QR code generation error:', error)
    throw new Error('Failed to generate QR code')
  }
}

/**
 * Get restaurant UPI settings
 */
export async function getRestaurantUPISettings(
  restaurantId: string
): Promise<UPISettings> {
  const { data, error } = await supabaseServer
    .from('restaurants')
    .select('upi_id, upi_payee_name, upi_enabled')
    .eq('id', restaurantId)
    .single()

  if (error) {
    throw new Error(`Failed to fetch UPI settings: ${error.message}`)
  }

  return {
    upi_id: data?.upi_id || null,
    upi_payee_name: data?.upi_payee_name || null,
    upi_enabled: data?.upi_enabled || false
  }
}

/**
 * Update restaurant UPI settings
 */
export async function updateRestaurantUPISettings(
  restaurantId: string,
  settings: Omit<UPISettings, 'upi_enabled'> & { upi_enabled: boolean }
): Promise<void> {
  // Only validate if UPI is being enabled
  if (settings.upi_enabled) {
    // Validate UPI ID
    const upiValidation = validateUPIID(settings.upi_id || '')
    if (!upiValidation.valid) {
      throw new Error(upiValidation.error)
    }

    // Validate payee name
    const nameValidation = validatePayeeName(settings.upi_payee_name || '')
    if (!nameValidation.valid) {
      throw new Error(nameValidation.error)
    }
  }

  const updateData = {
    upi_id: settings.upi_id,
    upi_payee_name: settings.upi_payee_name,
    upi_enabled: settings.upi_enabled,
    updated_at: new Date().toISOString()
  }

  const { data, error } = await supabaseServer
    .from('restaurants')
    .update(updateData)
    .eq('id', restaurantId)
    .select()

  if (error) {
    throw new Error(`Failed to update UPI settings: ${error.message}`)
  }
}

/**
 * Log UPI payment attempt
 */
export async function logUPIPayment(log: Omit<UPIPaymentLog, 'id' | 'created_at' | 'updated_at'>): Promise<void> {
  const { error } = await supabaseServer
    .from('upi_payment_logs')
    .insert([{
      restaurant_id: log.restaurant_id,
      order_id: log.order_id,
      invoice_id: log.invoice_id,
      payment_method: log.payment_method,
      amount: log.amount,
      upi_id: log.upi_id,
      qr_data: log.qr_data,
      table_number: log.table_number
    }])

  if (error) {
    console.error('Failed to log UPI payment:', error)
    // Don't throw - logging failure shouldn't break payment flow
  }
}

/**
 * Generate UPI QR code for payment
 * Main function that orchestrates the entire QR generation process
 */
export async function generateUPIQR(
  request: GenerateUPIQRRequest
): Promise<UPIQRResponse> {
  // 1. Validate amount
  const amountValidation = validateAmount(request.amount)
  if (!amountValidation.valid) {
    throw new Error(amountValidation.error)
  }

  // 2. Fetch restaurant UPI settings
  const settings = await getRestaurantUPISettings(request.restaurant_id)

  if (!settings.upi_enabled || !settings.upi_id) {
    throw new Error('UPI payment is not configured for this restaurant')
  }

  // 3. Build transaction note
  const transactionNote = sanitizeTransactionNote(
    `Invoice: ${request.invoice_id}${
      request.table_number ? ` | Table: ${request.table_number}` : ''
    }`
  )

  // 4. Construct UPI deep link string
  const upiString = buildUPIString({
    pa: settings.upi_id,
    pn: settings.upi_payee_name || 'Restaurant',
    am: request.amount.toFixed(2),
    cu: 'INR',
    tn: transactionNote
  })

  // 5. Generate QR code
  const qrCodeDataURL = await generateQRCode(upiString)

  // 6. Log payment attempt
  await logUPIPayment({
    restaurant_id: request.restaurant_id,
    order_id: request.order_id,
    invoice_id: request.invoice_id,
    payment_method: 'upi',
    amount: request.amount,
    upi_id: settings.upi_id,
    qr_data: upiString,
    table_number: request.table_number || null
  })

  // 7. Return response
  return {
    qr_code_data_url: qrCodeDataURL,
    upi_string: upiString,
    payment_details: {
      upi_id: settings.upi_id,
      payee_name: settings.upi_payee_name || 'Restaurant',
      amount: request.amount,
      reference: request.invoice_id
    }
  }
}

/**
 * Check if UPI is enabled for restaurant
 */
export async function isUPIEnabled(restaurantId: string): Promise<boolean> {
  try {
    const settings = await getRestaurantUPISettings(restaurantId)
    return settings.upi_enabled && !!settings.upi_id
  } catch (error) {
    console.error('Error checking UPI status:', error)
    return false
  }
}
