'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Gift, Percent, Tag, Plus, Check } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import type { OfferSuggestion, CartItem, CheckoutDiscount } from '@/types/offers'

interface OfferSuggestionsProps {
  restaurantId: string
  customerPhone: string
  cartItems: CartItem[]
  subtotal: number
  appliedDiscount: CheckoutDiscount | null
  onDiscountApplied: (discount: CheckoutDiscount | null) => void
}

export default function OfferSuggestions({
  restaurantId,
  customerPhone,
  cartItems,
  subtotal,
  appliedDiscount,
  onDiscountApplied
}: OfferSuggestionsProps) {
  const [suggestions, setSuggestions] = useState<OfferSuggestion[]>([])
  const [loading, setLoading] = useState(false)
  const [applyingOfferId, setApplyingOfferId] = useState<string | null>(null)

  useEffect(() => {
    if (cartItems.length > 0 && !appliedDiscount) {
      fetchSuggestions()
    } else {
      setSuggestions([])
    }
  }, [cartItems, subtotal, appliedDiscount, restaurantId])

  const fetchSuggestions = async () => {
    setLoading(true)
    try {
      const response = await fetch('/api/offers/suggestions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          restaurant_id: restaurantId,
          cart_items: cartItems,
          subtotal
        })
      })

      const data = await response.json()

      if (data.success) {
        setSuggestions(data.suggestions)
      }
    } catch (error) {
      console.error('Error fetching offer suggestions:', error)
    } finally {
      setLoading(false)
    }
  }

  const applyOffer = async (offerId: string) => {
    setApplyingOfferId(offerId)

    try {
      const response = await fetch('/api/offers/validate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          offer_id: offerId,
          customer_phone: customerPhone,
          cart_items: cartItems,
          subtotal
        })
      })

      const result = await response.json()

      if (result.valid && result.offer) {
        const discount: CheckoutDiscount = {
          offer_id: result.offer.id,
          offer_title: result.offer.title,
          discount_type: result.offer.discount_type,
          discount_amount: result.discount_amount,
          applicable_items: result.applicable_items,
          free_items: result.free_items
        }

        onDiscountApplied(discount)
        setSuggestions([]) // Clear suggestions after applying
      } else {
        // Handle error - offer might have expired or reached limit
        console.error('Offer validation failed:', result)
        alert(result.error || 'Failed to apply offer. Please try again.')
        fetchSuggestions() // Refresh suggestions
      }
    } catch (error) {
      console.error('Error applying offer:', error)
      alert('Network error. Please check your connection and try again.')
    } finally {
      setApplyingOfferId(null)
    }
  }

  const getOfferIcon = (discountType: string) => {
    switch (discountType) {
      case 'percentage':
        return <Percent className="w-4 h-4" />
      case 'fixed_amount':
        return <Tag className="w-4 h-4" />
      case 'bogo':
      case 'combo':
        return <Gift className="w-4 h-4" />
      default:
        return <Gift className="w-4 h-4" />
    }
  }

  const getOfferColor = (discountType: string) => {
    switch (discountType) {
      case 'percentage':
        return 'bg-green-50 border-green-200 text-green-800'
      case 'fixed_amount':
        return 'bg-blue-50 border-blue-200 text-blue-800'
      case 'bogo':
        return 'bg-orange-50 border-orange-200 text-orange-800'
      case 'combo':
        return 'bg-purple-50 border-purple-200 text-purple-800'
      default:
        return 'bg-gray-50 border-gray-200 text-gray-800'
    }
  }

  if (appliedDiscount || suggestions.length === 0) {
    return null
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center space-x-2">
        <Gift className="w-4 h-4 text-blue-600" />
        <h3 className="text-sm font-medium text-gray-900">Available Offers</h3>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-4">
          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
        </div>
      ) : (
        <div className="space-y-2">
          {suggestions.map((suggestion, index) => (
            <motion.div
              key={suggestion.offer.id}
              className={`border rounded-lg p-3 ${getOfferColor(suggestion.offer.discount_type)}`}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-start space-x-3 flex-1">
                  <div className="flex-shrink-0 mt-0.5">
                    {getOfferIcon(suggestion.offer.discount_type)}
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center space-x-2 mb-1">
                      <h4 className="text-sm font-medium truncate">
                        {suggestion.offer.title}
                      </h4>
                      {suggestion.offer.type === 'coupon' && suggestion.offer.code && (
                        <span className="px-1.5 py-0.5 bg-white bg-opacity-60 rounded text-xs font-mono">
                          {suggestion.offer.code}
                        </span>
                      )}
                    </div>
                    
                    <p className="text-xs opacity-90 mb-2">
                      {suggestion.reason}
                    </p>
                    
                    {suggestion.potential_discount > 0 && (
                      <p className="text-xs font-medium">
                        Save ₹{suggestion.potential_discount}
                      </p>
                    )}
                  </div>
                </div>

                <Button
                  size="sm"
                  onClick={() => applyOffer(suggestion.offer.id)}
                  disabled={applyingOfferId === suggestion.offer.id}
                  className="bg-white bg-opacity-80 hover:bg-opacity-100 text-gray-800 border-0 shadow-sm ml-2"
                >
                  {applyingOfferId === suggestion.offer.id ? (
                    <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-gray-600"></div>
                  ) : suggestion.offer.type === 'coupon' ? (
                    'Apply'
                  ) : (
                    <Check className="w-3 h-3" />
                  )}
                </Button>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  )
}