'use client'

import { useEffect, useState } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { Loader2, AlertCircle } from 'lucide-react'

export default function PaymentRetryPage() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const orderId = searchParams.get('order_id')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!orderId) {
      setError('No order ID provided')
      return
    }

    // Fetch order details and reinitiate payment
    const retryPayment = async () => {
      try {
        // Get order details
        const response = await fetch(`/api/get-order?order_id=${orderId}`)
        
        if (!response.ok) {
          throw new Error('Failed to fetch order details')
        }

        const orderData = await response.json()

        // Check if Razorpay SDK is loaded
        if (typeof window !== 'undefined' && (window as any).Razorpay) {
          const options = {
            key: orderData.razorpay_key_id,
            amount: orderData.amount,
            currency: orderData.currency || 'INR',
            name: orderData.restaurant_name || 'Restaurant',
            description: 'Order Payment',
            order_id: orderData.razorpay_order_id,
            handler: function (response: any) {
              window.location.href = `/payment/success?order_id=${orderId}&payment_id=${response.razorpay_payment_id}`
            },
            prefill: {
              name: orderData.customer_name,
              contact: orderData.customer_phone
            },
            theme: {
              color: '#3B82F6'
            },
            modal: {
              ondismiss: function() {
                window.location.href = `/payment/failure?order_id=${orderId}&error=Payment was cancelled`
              }
            }
          }

          const razorpay = new (window as any).Razorpay(options)
          
          razorpay.on('payment.failed', function (response: any) {
            const errorMsg = response.error?.description || 'Payment failed'
            window.location.href = `/payment/failure?order_id=${orderId}&error=${encodeURIComponent(errorMsg)}`
          })

          razorpay.open()
        } else {
          throw new Error('Payment system not loaded')
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to retry payment')
      }
    }

    retryPayment()
  }, [orderId, router])

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-red-50 via-orange-50 to-pink-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-2xl shadow-2xl p-8 text-center">
          <AlertCircle className="w-16 h-16 text-red-600 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Error</h1>
          <p className="text-gray-600 mb-6">{error}</p>
          <button
            onClick={() => router.push('/restaurants')}
            className="w-full bg-purple-600 hover:bg-purple-700 text-white py-3 rounded-lg font-medium"
          >
            Back to Restaurants
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-blue-50 to-pink-50 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="text-center"
      >
        <Loader2 className="w-16 h-16 text-purple-600 animate-spin mx-auto mb-4" />
        <h1 className="text-2xl font-bold text-gray-900 mb-2">
          Reopening Payment...
        </h1>
        <p className="text-gray-600">
          Please wait while we prepare your payment
        </p>
      </motion.div>
    </div>
  )
}
