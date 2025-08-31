'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import { Tag, Check, X, Loader2, Gift } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import type { OfferValidationResult, CartItem, CheckoutDiscount } from '@/types/offers'

interface CouponInputProps {
  restaurantId: string
  customerPhone: string
  cartItems: CartItem[]
  subtotal: number
  appliedDiscount: CheckoutDiscount | null
  onDiscountApplied: (discount: CheckoutDiscount | null) => void
}

export default function CouponInput({
  restaurantId,
  customerPhone,
  cartItems,
  subtotal,
  appliedDiscount,
  onDiscountApplied
}: CouponInputProps) {
  const [couponCode, setCouponCode] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const validateCoupon = async (code: string) => {
    if (!code.trim()) {
      setError('Please enter a coupon code')
      return
    }

    setLoading(true)
    setError('')
    setSuccess('')

    try {
      const response = await fetch('/api/offers/validate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          coupon_code: code.toUpperCase(),
          customer_phone: customerPhone,
          cart_items: cartItems,
          subtotal
        })
      })

      const result: OfferValidationResult = await response.json()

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
        setSuccess(`Coupon applied! You saved ₹${result.discount_amount}`)
        setCouponCode('')
      } else {
        setError(result.error || 'Invalid coupon code')
        onDiscountApplied(null)
      }
    } catch (error) {
      setError('Failed to validate coupon')
      onDiscountApplied(null)
    } finally {
      setLoading(false)
    }
  }

  const handleApplyCoupon = () => {
    validateCoupon(couponCode)
  }

  const handleRemoveDiscount = () => {
    onDiscountApplied(null)
    setSuccess('')
    setError('')
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleApplyCoupon()
    }
  }

  return (
    <div className="space-y-3">
      {/* Applied Discount Display */}
      {appliedDiscount && (
        <motion.div
          className="bg-green-50 border border-green-200 rounded-lg p-3"
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Check className="w-4 h-4 text-green-600" />
              <div>
                <p className="text-sm font-medium text-green-800">
                  {appliedDiscount.offer_title}
                </p>
                <p className="text-xs text-green-600">
                  You saved ₹{appliedDiscount.discount_amount}
                </p>
              </div>
            </div>
            <button
              onClick={handleRemoveDiscount}
              className="text-green-600 hover:text-green-800 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Free Items Display */}
          {appliedDiscount.free_items && appliedDiscount.free_items.length > 0 && (
            <div className="mt-2 pt-2 border-t border-green-200">
              <p className="text-xs text-green-700 font-medium mb-1">Free Items:</p>
              {appliedDiscount.free_items.map((item, index) => (
                <p key={index} className="text-xs text-green-600">
                  • {item.name} x{item.quantity} (₹{item.total} off)
                </p>
              ))}
            </div>
          )}
        </motion.div>
      )}

      {/* Coupon Input */}
      {!appliedDiscount && (
        <div className="space-y-2">
          <div className="flex items-center space-x-2">
            <div className="relative flex-1">
              <Tag className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
              <Input
                type="text"
                placeholder="Enter coupon code"
                value={couponCode}
                onChange={(e) => {
                  setCouponCode(e.target.value.toUpperCase())
                  setError('')
                  setSuccess('')
                }}
                onKeyPress={handleKeyPress}
                className="pl-10 uppercase"
                disabled={loading}
              />
            </div>
            <Button
              onClick={handleApplyCoupon}
              disabled={loading || !couponCode.trim()}
              className="bg-blue-600 hover:bg-blue-700 text-white px-6"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                'Apply'
              )}
            </Button>
          </div>

          {/* Error Message */}
          {error && (
            <motion.div
              className="bg-red-50 border border-red-200 rounded-lg p-2"
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <div className="flex items-center space-x-2">
                <X className="w-4 h-4 text-red-600" />
                <p className="text-sm text-red-600">{error}</p>
              </div>
            </motion.div>
          )}

          {/* Success Message */}
          {success && (
            <motion.div
              className="bg-green-50 border border-green-200 rounded-lg p-2"
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <div className="flex items-center space-x-2">
                <Check className="w-4 h-4 text-green-600" />
                <p className="text-sm text-green-600">{success}</p>
              </div>
            </motion.div>
          )}
        </div>
      )}

      {/* Help Text */}
      {!appliedDiscount && cartItems.length > 0 && (
        <div className="flex items-center space-x-1 text-xs text-gray-500">
          <Gift className="w-3 h-3" />
          <span>Have a coupon code? Enter it above to save on your order</span>
        </div>
      )}
    </div>
  )
}