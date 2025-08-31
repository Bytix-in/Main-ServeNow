export interface Offer {
  id: string
  restaurant_id: string
  type: 'coupon' | 'offer'
  code?: string | null
  title: string
  description?: string | null
  discount_type: 'percentage' | 'fixed_amount' | 'bogo' | 'combo'
  discount_value: number
  minimum_order_value: number
  start_date: string
  end_date: string
  usage_limit?: number | null
  per_user_limit: number
  current_usage: number
  status: 'active' | 'inactive' | 'expired' | 'exhausted'
  applies_to: 'order' | 'items'
  created_at: string
  updated_at: string
  // Populated from joins
  applicable_items?: OfferItem[]
}

export interface OfferItem {
  id: string
  offer_id: string
  menu_item_id: string
  menu_item?: {
    id: string
    name: string
    price: number
    image_url?: string
  }
  created_at: string
}

export interface OfferUsage {
  id: string
  offer_id: string
  order_id: string
  customer_phone: string
  discount_amount: number
  created_at: string
}

export interface CreateOfferInput {
  type: 'coupon' | 'offer'
  code?: string
  title: string
  description?: string
  discount_type: 'percentage' | 'fixed_amount' | 'bogo' | 'combo'
  discount_value: number
  minimum_order_value: number
  start_date: string
  end_date: string
  usage_limit?: number
  per_user_limit: number
  applies_to: 'order' | 'items'
  applicable_item_ids?: string[]
}

export interface UpdateOfferInput extends Partial<CreateOfferInput> {
  id: string
  status?: 'active' | 'inactive'
}

export interface ApplyOfferInput {
  offer_id?: string
  coupon_code?: string
  customer_phone: string
  cart_items: CartItem[]
  subtotal: number
}

export interface CartItem {
  menu_item_id: string
  name: string
  price: number
  quantity: number
  total: number
}

export interface OfferValidationResult {
  valid: boolean
  error?: string
  offer?: Offer
  discount_amount: number
  applicable_items: string[] // menu_item_ids that get the discount
  free_items?: CartItem[] // for BOGO offers
}

export interface CheckoutDiscount {
  offer_id: string
  offer_title: string
  discount_type: string
  discount_amount: number
  applicable_items: string[]
  free_items?: CartItem[]
}

// Analytics types
export interface OfferAnalytics {
  offer_id: string
  offer_title: string
  total_usage: number
  total_discount_given: number
  total_orders: number
  average_order_value: number
  conversion_rate: number
  revenue_impact: number
}

export interface OfferSuggestion {
  offer: Offer
  reason: string
  potential_discount: number
}