// UPI Payment System Type Definitions

export interface UPISettings {
  upi_id: string | null
  upi_payee_name: string | null
  upi_enabled: boolean
}

export interface UpdateUPISettingsRequest {
  restaurant_id: string
  upi_id: string
  upi_payee_name: string
  upi_enabled: boolean
}

export interface UPIPaymentLog {
  id: string
  restaurant_id: string
  order_id: string | null
  invoice_id: string
  payment_method: 'cash' | 'upi'
  amount: number
  upi_id: string | null
  qr_data: string | null
  table_number: string | null
  created_at: string
  updated_at: string
}

export interface GenerateUPIQRRequest {
  restaurant_id: string
  order_id: string
  invoice_id: string
  amount: number
  table_number?: string
}

export interface UPIQRResponse {
  qr_code_data_url: string  // Base64 PNG image
  upi_string: string         // Raw UPI deep link
  payment_details: {
    upi_id: string
    payee_name: string
    amount: number
    reference: string
  }
}

export interface UPIDeepLinkParams {
  pa: string   // Payee Address (UPI ID)
  pn: string   // Payee Name
  am: string   // Amount
  cu: string   // Currency (INR)
  tn: string   // Transaction Note
}

export interface PaymentMethodSelection {
  order_id: string
  payment_method: 'cash' | 'upi'
  amount: number
}

export interface UPIValidationResult {
  valid: boolean
  error?: string
}

export interface UPIPaymentAnalytics {
  restaurant_id: string
  restaurant_name: string
  total_transactions: number
  upi_transactions: number
  cash_transactions: number
  total_amount: number
  upi_amount: number
  cash_amount: number
  transaction_date: string
}
