// Waiter Portal Type Definitions

export interface WaiterAccount {
  id: string
  restaurant_id: string
  waiter_name: string
  waiter_id: string
  waiter_password_hash: string
  phone_number: string | null
  email: string | null
  is_active: boolean
  created_at: string
  updated_at: string
  last_login_at: string | null
  login_session_token: string | null
}

export interface WaiterSession {
  id: string
  waiter_id: string
  session_token: string
  device_info: string | null
  ip_address: string | null
  expires_at: string
  created_at: string
}

export interface WaiterPaymentLog {
  id: string
  restaurant_id: string
  waiter_id: string
  order_id: string
  payment_method: 'cash' | 'upi' | 'card'
  amount: number
  payment_status: string
  notes: string | null
  created_at: string
}

// API Request/Response Types

export interface WaiterLoginRequest {
  waiter_id: string
  password: string
}

export interface WaiterLoginResponse {
  success: boolean
  waiter?: {
    id: string
    waiter_name: string
    waiter_id: string
    restaurant_id: string
    role: 'waiter'
  }
  session_token?: string
  expires_at?: string
  error?: string
}

export interface WaiterCreateOrderRequest {
  waiter_id: string
  restaurant_id: string
  customer_name: string
  customer_phone: string
  table_number: string
  table_id?: string // Optional - for table management system
  customer_note?: string
  items: Array<{
    dish_id: string
    dish_name: string
    quantity: number
    price: number
    quantity_option_id?: string
  }>
  total_amount: number
  payment_method?: 'cash' | 'upi' | 'card' // Optional - will be set when order is completed
}

export interface WaiterCreateOrderResponse {
  success: boolean
  order?: {
    id: string
    unique_order_id: string
    status: string
    payment_status: string
  }
  error?: string
}

export interface WaiterUpdatePaymentRequest {
  waiter_id: string
  payment_method: 'cash' | 'upi' | 'card'
  payment_status: 'completed'
  amount: number
  notes?: string
}

export interface WaiterUpdatePaymentResponse {
  success: boolean
  payment_log?: WaiterPaymentLog
  error?: string
}

// Admin Management Types

export interface CreateWaiterRequest {
  restaurant_id: string
  waiter_name: string
  waiter_id: string
  password: string
  phone_number?: string
  email?: string
}

export interface UpdateWaiterRequest {
  waiter_name?: string
  phone_number?: string
  email?: string
  is_active?: boolean
  password?: string
}

export interface WaiterPerformanceSummary {
  waiter: {
    id: string
    name: string
    waiter_id: string
  }
  summary: {
    total_orders: number
    total_collected: number
    cash_collected: number
    upi_collected: number
    card_collected: number
  }
  payments: Array<{
    order_id: string
    order_number: string
    amount: number
    payment_method: 'cash' | 'upi' | 'card'
    created_at: string
  }>
}

// Context Types

export interface WaiterAuthContextType {
  waiter: WaiterAccount | null
  sessionToken: string | null
  isLoading: boolean
  login: (waiterId: string, password: string) => Promise<WaiterLoginResponse>
  logout: () => Promise<void>
  verifySession: () => Promise<boolean>
}

// Order Source Type
export type OrderSource = 'online' | 'waiter' | 'admin'

// Payment Method Type
export type PaymentMethod = 'cash' | 'upi' | 'card'

// Order Status Type
export type OrderStatus = 'pending' | 'preparing' | 'ready' | 'served' | 'cancelled'

// Payment Status Type
export type PaymentStatus = 'pending' | 'completed' | 'failed'


// Order Edit Log
export interface OrderEditLog {
  id: string
  order_id: string
  edited_by: string
  editor_name: string
  edit_type: 'add_item' | 'remove_item' | 'quantity_change' | 'status_change' | 'order_created'
  old_value: any
  new_value: any
  description: string
  timestamp: string
}

// Extended Order Type with Lock Fields
export interface OrderWithLock {
  id: string
  unique_order_id: string
  restaurant_id: string
  waiter_id?: string
  waiter_name?: string
  customer_name: string
  customer_phone: string
  table_number: string
  items: any[]
  total_amount: number
  status: 'pending' | 'in_progress' | 'completed' | 'cancelled' | 'served' | 'locked'
  payment_status: 'pending' | 'completed' | 'failed'
  is_locked: boolean
  locked_by?: string
  locked_at?: string
  final_amount?: number
  version: number
  created_at: string
  updated_at: string
}
