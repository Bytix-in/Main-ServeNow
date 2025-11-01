'use client'

import { useEffect, useState } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { XCircle, Home, RefreshCw, Phone } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { supabase } from '@/lib/supabase'

export default function PaymentFailurePage() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const orderId = searchParams.get('order_id')
  const error = searchParams.get('error')
  const [countdown, setCountdown] = useState(10)
  const [restaurantSlug, setRestaurantSlug] = useState<string | null>(null)

  // Fetch restaurant slug from order
  useEffect(() => {
    const fetchRestaurantSlug = async () => {
      if (!orderId) return
      
      try {
        const response = await fetch(`/api/orders/${orderId}`)
        const data = await response.json()
        
        if (data.success && data.order?.restaurant_id) {
          // Fetch restaurant slug from Supabase
          const { data: restaurant } = await supabase
            .from('restaurants')
            .select('slug')
            .eq('id', data.order.restaurant_id)
            .single()
          
          if (restaurant?.slug) {
            setRestaurantSlug(restaurant.slug)
          }
        }
      } catch (error) {
        console.error('Failed to fetch restaurant slug:', error)
      }
    }
    
    fetchRestaurantSlug()
  }, [orderId])

  useEffect(() => {
    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer)
          if (restaurantSlug) {
            router.push(`/${restaurantSlug}/menu`)
          } else {
            router.push('/')
          }
          return 0
        }
        return prev - 1
      })
    }, 1000)

    return () => clearInterval(timer)
  }, [router, restaurantSlug])

  const handleRetry = () => {
    if (orderId) {
      router.push(`/payment/retry?order_id=${orderId}`)
    } else {
      router.push('/')
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-red-50 via-orange-50 to-pink-50 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.3 }}
        className="max-w-md w-full bg-white rounded-2xl shadow-2xl p-8 text-center"
      >
        {/* Error Icon */}
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
          className="mx-auto w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mb-6"
        >
          <XCircle className="w-12 h-12 text-red-600" />
        </motion.div>

        {/* Title */}
        <h1 className="text-2xl font-bold text-gray-900 mb-2">
          Payment Cancelled
        </h1>

        {/* Message */}
        <p className="text-gray-600 mb-6">
          {error || 'Your payment was cancelled. No amount has been deducted from your account.'}
        </p>

        {/* Order ID */}
        {orderId && (
          <div className="bg-gray-50 rounded-lg p-4 mb-6">
            <p className="text-sm text-gray-500 mb-1">Order ID</p>
            <p className="text-sm font-mono font-semibold text-gray-900">
              {orderId}
            </p>
          </div>
        )}

        {/* Action Buttons */}
        <div className="space-y-3">
          <Button
            onClick={handleRetry}
            className="w-full bg-purple-600 hover:bg-purple-700 text-white"
          >
            <RefreshCw className="w-4 h-4 mr-2" />
            Try Again
          </Button>

          <Button
            onClick={() => {
              if (restaurantSlug) {
                router.push(`/${restaurantSlug}/menu`)
              } else {
                router.push('/')
              }
            }}
            variant="outline"
            className="w-full"
          >
            <Home className="w-4 h-4 mr-2" />
            Back to Menu
          </Button>
        </div>

        {/* Support Info */}
        <div className="mt-6 pt-6 border-t border-gray-200">
          <p className="text-sm text-gray-500 mb-2">Need help?</p>
          <a
            href="tel:+919692402032"
            className="inline-flex items-center text-sm text-purple-600 hover:text-purple-700 font-medium"
          >
            <Phone className="w-4 h-4 mr-1" />
            Contact Support
          </a>
        </div>

        {/* Auto redirect countdown */}
        <p className="text-xs text-gray-400 mt-4">
          Redirecting to menu in {countdown} seconds...
        </p>
      </motion.div>
    </div>
  )
}
