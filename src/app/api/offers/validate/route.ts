import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { applyOfferSchema } from '@/schemas'
import type { ApplyOfferInput, OfferValidationResult, CartItem } from '@/types/offers'

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  }
)

// Validate and calculate discount for an offer/coupon
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    // Validate input
    const validationResult = applyOfferSchema.safeParse(body)
    if (!validationResult.success) {
      return NextResponse.json(
        { error: 'Invalid input', details: validationResult.error.errors },
        { status: 400 }
      )
    }

    const data = validationResult.data as ApplyOfferInput
    const restaurantId = body.restaurant_id // Get restaurant_id from body
    let offer

    // Find offer by ID or coupon code
    if (data.offer_id) {
      const { data: offerData, error } = await supabaseAdmin
        .from('offers')
        .select(`
          *,
          offer_items (
            menu_item_id
          )
        `)
        .eq('id', data.offer_id)
        .eq('status', 'active')
        .single()

      if (error || !offerData) {
        return NextResponse.json({
          valid: false,
          error: 'Offer not found',
          discount_amount: 0,
          applicable_items: []
        })
      }
      
      // Verify offer belongs to the restaurant
      if (restaurantId && offerData.restaurant_id !== restaurantId) {
        return NextResponse.json({
          valid: false,
          error: 'Invalid offer for this restaurant',
          discount_amount: 0,
          applicable_items: []
        })
      }
      
      offer = offerData
    } else if (data.coupon_code) {
      // Case-insensitive coupon code lookup
      const { data: offerData, error } = await supabaseAdmin
        .from('offers')
        .select(`
          *,
          offer_items (
            menu_item_id
          )
        `)
        .ilike('code', data.coupon_code)
        .eq('type', 'coupon')
        .eq('status', 'active')

      if (error) {
        return NextResponse.json({
          valid: false,
          error: 'Failed to validate coupon',
          discount_amount: 0,
          applicable_items: []
        })
      }

      if (!offerData || offerData.length === 0) {
        return NextResponse.json({
          valid: false,
          error: 'Invalid coupon code',
          discount_amount: 0,
          applicable_items: []
        })
      }

      // If multiple coupons match (shouldn't happen), take the first one
      offer = Array.isArray(offerData) ? offerData[0] : offerData
    }

    if (!offer) {
      return NextResponse.json({
        valid: false,
        error: 'Offer not found',
        discount_amount: 0,
        applicable_items: []
      })
    }

    // Validate offer
    const validation = await validateOffer(offer, data)

    return NextResponse.json(validation)
  } catch (error) {
    console.error('Error in POST /api/offers/validate:', error)
    return NextResponse.json(
      { error: 'Failed to validate offer' },
      { status: 500 }
    )
  }
}

async function validateOffer(offer: any, data: ApplyOfferInput): Promise<OfferValidationResult> {
  const now = new Date()
  const startDate = new Date(offer.start_date)
  const endDate = new Date(offer.end_date)

  // Check if offer is active
  if (offer.status !== 'active') {
    return {
      valid: false,
      error: 'This offer is no longer active',
      discount_amount: 0,
      applicable_items: []
    }
  }

  // Check date range
  if (now < startDate) {
    return {
      valid: false,
      error: 'This offer is not yet active',
      discount_amount: 0,
      applicable_items: []
    }
  }

  if (now > endDate) {
    return {
      valid: false,
      error: 'This offer has expired',
      discount_amount: 0,
      applicable_items: []
    }
  }

  // Check minimum order value
  if (data.subtotal < offer.minimum_order_value) {
    return {
      valid: false,
      error: `Minimum order value of ₹${offer.minimum_order_value} required`,
      discount_amount: 0,
      applicable_items: []
    }
  }

  // Check usage limits
  if (offer.usage_limit && offer.current_usage >= offer.usage_limit) {
    return {
      valid: false,
      error: 'This offer has reached its usage limit',
      discount_amount: 0,
      applicable_items: []
    }
  }

  // Check per-user limit
  const { data: userUsage } = await supabaseAdmin
    .from('offer_usage')
    .select('id')
    .eq('offer_id', offer.id)
    .eq('customer_phone', data.customer_phone)

  if (userUsage && userUsage.length >= offer.per_user_limit) {
    return {
      valid: false,
      error: 'You have already used this offer the maximum number of times',
      discount_amount: 0,
      applicable_items: []
    }
  }

  // Calculate discount based on offer type and applies_to
  const discountResult = calculateDiscount(offer, data.cart_items, data.subtotal)

  return {
    valid: true,
    offer,
    ...discountResult
  }
}

function calculateDiscount(offer: any, cartItems: CartItem[], subtotal: number) {
  let discountAmount = 0
  let applicableItems: string[] = []
  let freeItems: CartItem[] = []

  if (offer.applies_to === 'order') {
    // Apply to entire order
    applicableItems = cartItems.map(item => item.menu_item_id)

    switch (offer.discount_type) {
      case 'percentage':
        discountAmount = (subtotal * offer.discount_value) / 100
        break
      case 'fixed_amount':
        discountAmount = Math.min(offer.discount_value, subtotal)
        break
      case 'bogo':
        // For order-level BOGO, give discount on cheapest items
        const sortedItems = [...cartItems].sort((a, b) => a.price - b.price)
        const totalQuantity = cartItems.reduce((sum, item) => sum + item.quantity, 0)
        const freeQuantity = Math.floor(totalQuantity / 2)

        let remainingFree = freeQuantity
        for (const item of sortedItems) {
          if (remainingFree <= 0) break
          const freeFromThisItem = Math.min(remainingFree, item.quantity)
          discountAmount += freeFromThisItem * item.price
          remainingFree -= freeFromThisItem

          if (freeFromThisItem > 0) {
            freeItems.push({
              ...item,
              quantity: freeFromThisItem,
              total: freeFromThisItem * item.price
            })
          }
        }
        break
    }
  } else {
    // Apply to specific items only
    const offerItemIds = offer.offer_items?.map((oi: any) => oi.menu_item_id) || []
    const eligibleItems = cartItems.filter(item => offerItemIds.includes(item.menu_item_id))

    if (eligibleItems.length === 0) {
      return {
        discount_amount: 0,
        applicable_items: [],
        free_items: []
      }
    }

    applicableItems = eligibleItems.map(item => item.menu_item_id)
    const eligibleSubtotal = eligibleItems.reduce((sum, item) => sum + item.total, 0)

    switch (offer.discount_type) {
      case 'percentage':
        discountAmount = (eligibleSubtotal * offer.discount_value) / 100
        break
      case 'fixed_amount':
        discountAmount = Math.min(offer.discount_value, eligibleSubtotal)
        break
      case 'bogo':
        // For item-specific BOGO
        for (const item of eligibleItems) {
          const freeQuantity = Math.floor(item.quantity / 2)
          if (freeQuantity > 0) {
            discountAmount += freeQuantity * item.price
            freeItems.push({
              ...item,
              quantity: freeQuantity,
              total: freeQuantity * item.price
            })
          }
        }
        break
      case 'combo':
        // Check if all required items are in cart
        const requiredItemIds = offerItemIds
        const hasAllItems = requiredItemIds.every((itemId: string) =>
          cartItems.some(cartItem => cartItem.menu_item_id === itemId)
        )

        if (hasAllItems) {
          discountAmount = (eligibleSubtotal * offer.discount_value) / 100
        } else {
          return {
            discount_amount: 0,
            applicable_items: [],
            free_items: [],
            error: 'Add all required items for this combo offer'
          }
        }
        break
    }
  }

  return {
    discount_amount: Math.round(discountAmount * 100) / 100, // Round to 2 decimal places
    applicable_items: applicableItems,
    free_items: freeItems.length > 0 ? freeItems : undefined
  }
}