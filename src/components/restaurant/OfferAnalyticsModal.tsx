'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { X, TrendingUp, Users, DollarSign, Calendar } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { useAuth } from '@/contexts/AuthContext'
import type { Offer, OfferAnalytics } from '@/types/offers'

interface OfferAnalyticsModalProps {
  isOpen: boolean
  onClose: () => void
  offer: Offer
}

export default function OfferAnalyticsModal({ isOpen, onClose, offer }: OfferAnalyticsModalProps) {
  const { user } = useAuth()
  const [analytics, setAnalytics] = useState<OfferAnalytics | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (isOpen && user?.restaurantId) {
      fetchAnalytics()
    }
  }, [isOpen, user?.restaurantId, offer.id])

  const fetchAnalytics = async () => {
    if (!user?.restaurantId) return

    try {
      const response = await fetch(`/api/offers/analytics?restaurant_id=${user.restaurantId}`)
      const data = await response.json()

      if (data.success) {
        const offerAnalytics = data.analytics.find((a: OfferAnalytics) => a.offer_id === offer.id)
        setAnalytics(offerAnalytics || {
          offer_id: offer.id,
          offer_title: offer.title,
          total_usage: offer.current_usage,
          total_discount_given: 0,
          total_orders: 0,
          average_order_value: 0,
          conversion_rate: 0,
          revenue_impact: 0
        })
      }
    } catch (error) {
      console.error('Error fetching analytics:', error)
    } finally {
      setLoading(false)
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <motion.div
        className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto"
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
      >
        <div className="p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-gray-900">Offer Analytics</h2>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          <div className="mb-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">{offer.title}</h3>
            <div className="flex items-center gap-4 text-sm text-gray-600">
              <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                offer.type === 'coupon' ? 'bg-purple-100 text-purple-800' : 'bg-blue-100 text-blue-800'
              }`}>
                {offer.type === 'coupon' ? 'Coupon' : 'Offer'}
              </span>
              {offer.code && (
                <span className="px-2 py-1 bg-gray-100 text-gray-800 rounded text-xs font-mono">
                  {offer.code}
                </span>
              )}
            </div>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Key Metrics */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-blue-50 p-4 rounded-lg">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-blue-600">Total Usage</p>
                      <p className="text-2xl font-bold text-blue-900">{analytics?.total_usage || 0}</p>
                    </div>
                    <Users className="w-8 h-8 text-blue-500" />
                  </div>
                </div>

                <div className="bg-green-50 p-4 rounded-lg">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-green-600">Total Savings</p>
                      <p className="text-2xl font-bold text-green-900">₹{Math.round(analytics?.total_discount_given || 0)}</p>
                    </div>
                    <DollarSign className="w-8 h-8 text-green-500" />
                  </div>
                </div>

                <div className="bg-purple-50 p-4 rounded-lg">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-purple-600">Orders</p>
                      <p className="text-2xl font-bold text-purple-900">{analytics?.total_orders || 0}</p>
                    </div>
                    <Calendar className="w-8 h-8 text-purple-500" />
                  </div>
                </div>

                <div className="bg-orange-50 p-4 rounded-lg">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-orange-600">Avg Order</p>
                      <p className="text-2xl font-bold text-orange-900">₹{Math.round(analytics?.average_order_value || 0)}</p>
                    </div>
                    <TrendingUp className="w-8 h-8 text-orange-500" />
                  </div>
                </div>
              </div>

              {/* Offer Details */}
              <div className="bg-gray-50 p-4 rounded-lg">
                <h4 className="font-semibold text-gray-900 mb-3">Offer Details</h4>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-gray-600">Discount Type</p>
                    <p className="font-medium capitalize">{offer.discount_type.replace('_', ' ')}</p>
                  </div>
                  <div>
                    <p className="text-gray-600">Discount Value</p>
                    <p className="font-medium">
                      {offer.discount_type === 'percentage' ? `${offer.discount_value}%` : `₹${offer.discount_value}`}
                    </p>
                  </div>
                  <div>
                    <p className="text-gray-600">Min Order Value</p>
                    <p className="font-medium">₹{offer.minimum_order_value}</p>
                  </div>
                  <div>
                    <p className="text-gray-600">Usage Limit</p>
                    <p className="font-medium">
                      {offer.usage_limit ? `${offer.current_usage}/${offer.usage_limit}` : 'Unlimited'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Performance Summary */}
              <div className="bg-gray-50 p-4 rounded-lg">
                <h4 className="font-semibold text-gray-900 mb-3">Performance Summary</h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Revenue Impact:</span>
                    <span className="font-medium">₹{Math.round(analytics?.revenue_impact || 0)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Per User Limit:</span>
                    <span className="font-medium">{offer.per_user_limit} uses</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Status:</span>
                    <span className={`font-medium capitalize ${
                      offer.status === 'active' ? 'text-green-600' : 'text-gray-600'
                    }`}>
                      {offer.status}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="flex justify-end gap-3 pt-6 border-t">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
            >
              Close
            </Button>
          </div>
        </div>
      </motion.div>
    </div>
  )
}