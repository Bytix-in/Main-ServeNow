import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import type { CartItem, OfferSuggestion } from '@/types/offers'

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

// Get offer suggestions based on cart items
export async function POST(request: NextRequest) {
  try {
    const { restaurant_id, cart_items, subtotal } = await request.json()

    if (!restaurant_id || !cart_items || !Array.isArray(cart_items)) {
      return NextResponse.json(
        { error: 'Restaurant ID and cart items are required' },
        { status: 400 }
      )
    }

    // Get active offers for the restaurant
    const { data: offers, error } = await supabaseAdmin
      .from('offers')
      .select(`
        *,
        offer_items (
          menu_item_id,
          menu_items (
            name,
            price
          )
        )
      `)
      .eq('restaurant_id', restaurant_id)
      .eq('status', 'active')
      .lte('start_date', new Date().toISOString())
      .gte('end_date', new Date().toISOString())

    if (error) {
      console.error('Error fetching offers:', error)
      return NextResponse.json(
        { error: 'Failed to fetch offers' },
        { status: 500 }
      )
    }

    const suggestions: OfferSuggestion[] = []
    const cartItemIds = cart_items.map((item: CartItem) => item.menu_item_id)

    for (const offer of offers || []) {
      let suggestion: OfferSuggestion | null = null

      if (offer.applies_to === 'order') {
        // Order-level offers
        if (subtotal >= offer.minimum_order_value) {
          const discount = calculatePotentialDiscount(offer, cart_items, subtotal)
          if (discount > 0) {
            suggestion = {
              offer,
              reason: `Save ₹${discount} on your entire order`,
              potential_discount: discount
            }
          }
        } else {
          const needed = offer.minimum_order_value - subtotal
          suggestion = {
            offer,
            reason: `Add ₹${needed} more to get ${offer.discount_type === 'percentage' ? offer.discount_value + '%' : '₹' + offer.discount_value} off`,
            potential_discount: calculatePotentialDiscount(offer, cart_items, offer.minimum_order_value)
          }
        }
      } else {
        // Item-specific offers
        const offerItemIds = offer.offer_items?.map((oi: any) => oi.menu_item_id) || []
        const matchingItems = cartItemIds.filter(id => offerItemIds.includes(id))
        
        if (matchingItems.length > 0) {
          const discount = calculatePotentialDiscount(offer, cart_items, subtotal)
          if (discount > 0) {
            const itemNames = offer.offer_items
              ?.filter((oi: any) => matchingItems.includes(oi.menu_item_id))
              .map((oi: any) => oi.menu_items?.name)
              .join(', ')
            
            suggestion = {
              offer,
              reason: `${offer.discount_type === 'percentage' ? offer.discount_value + '%' : '₹' + offer.discount_value} off on ${itemNames}`,
              potential_discount: discount
            }
          }
        } else if (offer.discount_type === 'combo') {
          // Suggest combo offers even if not all items are in cart
          const missingItems = offerItemIds.filter(id => !cartItemIds.includes(id))
          if (missingItems.length > 0 && missingItems.length < offerItemIds.length) {
            const missingItemNames = offer.offer_items
              ?.filter((oi: any) => missingItems.includes(oi.menu_item_id))
              .map((oi: any) => oi.menu_items?.name)
              .join(', ')
            
            suggestion = {
              offer,
              reason: `Add ${missingItemNames} to get ${offer.discount_value}% off combo`,
              potential_discount: calculatePotentialDiscount(offer, cart_items, subtotal, true)
            }
          }
        }
      }

      if (suggestion) {
        suggestions.push(suggestion)
      }
    }

    // Sort by potential discount (highest first)
    suggestions.sort((a, b) => b.potential_discount - a.potential_discount)

    return NextResponse.json({
      success: true,
      suggestions: suggestions.slice(0, 5) // Return top 5 suggestions
    })
  } catch (error) {
    console.error('Error in POST /api/offers/suggestions:', error)
    return NextResponse.json(
      { error: 'Failed to get offer suggestions' },
      { status: 500 }
    )
  }
}

function calculatePotentialDiscount(offer: any, cartItems: CartItem[], subtotal: number, assumeCombo = false): number {
  let discountAmount = 0

  if (offer.applies_to === 'order') {
    switch (offer.discount_type) {
      case 'percentage':
        discountAmount = (subtotal * offer.discount_value) / 100
        break
      case 'fixed_amount':
        discountAmount = Math.min(offer.discount_value, subtotal)
        break
      case 'bogo':
        const totalQuantity = cartItems.reduce((sum, item) => sum + item.quantity, 0)
        const freeQuantity = Math.floor(totalQuantity / 2)
        const sortedItems = [...cartItems].sort((a, b) => a.price - b.price)
        
        let remainingFree = freeQuantity
        for (const item of sortedItems) {
          if (remainingFree <= 0) break
          const freeFromThisItem = Math.min(remainingFree, item.quantity)
          discountAmount += freeFromThisItem * item.price
          remainingFree -= freeFromThisItem
        }
        break
    }
  } else {
    const offerItemIds = offer.offer_items?.map((oi: any) => oi.menu_item_id) || []
    const eligibleItems = cartItems.filter(item => offerItemIds.includes(item.menu_item_id))
    
    if (eligibleItems.length === 0 && !assumeCombo) {
      return 0
    }

    const eligibleSubtotal = eligibleItems.reduce((sum, item) => sum + item.total, 0)

    switch (offer.discount_type) {
      case 'percentage':
        discountAmount = (eligibleSubtotal * offer.discount_value) / 100
        break
      case 'fixed_amount':
        discountAmount = Math.min(offer.discount_value, eligibleSubtotal)
        break
      case 'bogo':
        for (const item of eligibleItems) {
          const freeQuantity = Math.floor(item.quantity / 2)
          discountAmount += freeQuantity * item.price
        }
        break
      case 'combo':
        if (assumeCombo) {
          // Estimate discount if all combo items were added
          const estimatedComboValue = offer.discount_value * 50 // Rough estimate
          discountAmount = (estimatedComboValue * offer.discount_value) / 100
        } else {
          discountAmount = (eligibleSubtotal * offer.discount_value) / 100
        }
        break
    }
  }

  return Math.round(discountAmount * 100) / 100
}