'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { X, TrendingUp, Users, DollarSign, Calendar, BarChart3 } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import type { Offer, OfferAnalytics } from '@/types/offers'

interface OfferAnalyticsModalProps {
  isOpen: boolean
  onClose: () => void
  offer: Offer
}

export default function OfferAnalyticsModal({ isOpen, onClose, offer }: OfferAnalyticsModalProps) {
  const [analytics, setAnalytics] = useState<OfferAnalytics | null>(null)
  const [loading, setLoading] = useState(true)
  const [dateRange, setDateRange] = useState('30') // days

  useEffect(() => {
    if (isOpen) {
      fetchAnalytics()
    }
  }, [isOpen, dateRange])

  const fetchAnalytics = async () => {
    setLoading(true)
    try {
      const endDate = new Date()
      const startDate = new Date()
      startDate.setDate(startDate.getDate() - parseInt(dateRange))

      const response = await fetch(
        `/api/offers/analytics?restaurant_id=${offer.restaurant_id}&start_date=${startDate.toISOString()}&end_date=${endDate.toISOString()}`
      )
      const data = await response.json()

      if (data.success) {
        const offerAnalytics = data.analytics.find((a: OfferAnalytics) => a.offer_id === offer.id)
        setAnalytics(offerAnalytics || {
          offer_id: offer.id,
          offer_title: offer.title,
          total_usage: 0,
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

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR'
    }).format(amount)
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    })
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-green-100 text-green-800'
      case 'inactive':
        return 'bg-gray-100 text-gray-800'
      case 'expired':
        return 'bg-red-100 text-red-800'
      case 'exhausted':
        return 'bg-orange-100 text-orange-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  const getDiscountDisplay = () => {
    switch (offer.discount_type) {
      case 'percentage':
        return `${offer.discount_value}% OFF`
      case 'fixed_amount':
        return `₹${offer.discount_value} OFF`
      case 'bogo':
        return 'Buy 1 Get 1'
      case 'combo':
        return `${offer.discount_value}% Combo`
      default:
        return 'Discount'
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <motion.div
        className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto"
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

          {/* Offer Details */}
          <div className="bg-gray-50 rounded-lg p-4 mb-6">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-lg font-semibold text-gray-900">{offer.title}</h3>
              <div className="flex items-center gap-2">
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(offer.status)}`}>
                  {offer.status}
                </span>
                <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs font-medium">
                  {getDiscountDisplay()}
                </span>
              </div>
            </div>
            
            {offer.description && (
              <p className="text-gray-600 mb-3">{offer.description}</p>
            )}

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              <div>
                <span className="text-gray-500">Type:</span>
                <span className="ml-2 font-medium capitalize">{offer.type}</span>
              </div>
              <div>
                <span className="text-gray-500">Valid:</span>
                <span className="ml-2 font-medium">
                  {formatDate(offer.start_date)} - {formatDate(offer.end_date)}
                </span>
              </div>
              <div>
                <span className="text-gray-500">Min Order:</span>
                <span className="ml-2 font-medium">₹{offer.minimum_order_value}</span>
              </div>
              <div>
                <span className="text-gray-500">Usage:</span>
                <span className="ml-2 font-medium">
                  {offer.current_usage}
                  {offer.usage_limit ? `/${offer.usage_limit}` : ''}
                </span>
              </div>
            </div>
          </div>

          {/* Date Range Selector */}
          <div className="flex items-center gap-4 mb-6">
            <span className="text-sm font-medium text-gray-700">Analytics Period:</span>
            <select
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value)}
              className="px-3 py-1 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="7">Last 7 days</option>
              <option value="30">Last 30 days</option>
              <option value="90">Last 90 days</option>
            </select>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            </div>
          ) : (
            <>
              {/* Analytics Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                <div className="bg-white border rounded-lg p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600">Total Usage</p>
                      <p className="text-2xl font-bold text-gray-900">
                        {analytics?.total_usage || 0}
                      </p>
                    </div>
                    <Users className="w-8 h-8 text-blue-500" />
                  </div>
                </div>

                <div className="bg-white border rounded-lg p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600">Total Discount</p>
                      <p className="text-2xl font-bold text-green-600">
                        {formatCurrency(analytics?.total_discount_given || 0)}
                      </p>
                    </div>
                    <DollarSign className="w-8 h-8 text-green-500" />
                  </div>
                </div>

                <div className="bg-white border rounded-lg p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600">Avg Order Value</p>
                      <p className="text-2xl font-bold text-purple-600">
                        {formatCurrency(analytics?.average_order_value || 0)}
                      </p>
                    </div>
                    <BarChart3 className="w-8 h-8 text-purple-500" />
                  </div>
                </div>

                <div className="bg-white border rounded-lg p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600">Revenue Impact</p>
                      <p className="text-2xl font-bold text-orange-600">
                        {formatCurrency(analytics?.revenue_impact || 0)}
                      </p>
                    </div>
                    <TrendingUp className="w-8 h-8 text-orange-500" />
                  </div>
                </div>
              </div>

              {/* Performance Insights */}
              <div className="bg-white border rounded-lg p-6">
                <h4 className="text-lg font-semibold text-gray-900 mb-4">Performance Insights</h4>
                
                {analytics?.total_usage === 0 ? (
                  <div className="text-center py-8">
                    <Calendar className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                    <h5 className="text-lg font-medium text-gray-900 mb-2">No Usage Data</h5>
                    <p className="text-gray-600">
                      This offer hasn't been used in the selected time period.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <h5 className="font-medium text-gray-900 mb-2">Usage Statistics</h5>
                        <div className="space-y-2 text-sm">
                          <div className="flex justify-between">
                            <span className="text-gray-600">Total Orders:</span>
                            <span className="font-medium">{analytics?.total_orders || 0}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-600">Average Discount per Order:</span>
                            <span className="font-medium">
                              {analytics?.total_orders ? 
                                formatCurrency((analytics.total_discount_given || 0) / analytics.total_orders) : 
                                '₹0'
                              }
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-600">Usage Rate:</span>
                            <span className="font-medium">
                              {offer.usage_limit ? 
                                `${Math.round(((analytics?.total_usage || 0) / offer.usage_limit) * 100)}%` : 
                                'Unlimited'
                              }
                            </span>
                          </div>
                        </div>
                      </div>

                      <div>
                        <h5 className="font-medium text-gray-900 mb-2">Financial Impact</h5>
                        <div className="space-y-2 text-sm">
                          <div className="flex justify-between">
                            <span className="text-gray-600">Total Order Value:</span>
                            <span className="font-medium">
                              {formatCurrency((analytics?.revenue_impact || 0) + (analytics?.total_discount_given || 0))}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-600">Discount Given:</span>
                            <span className="font-medium text-red-600">
                              -{formatCurrency(analytics?.total_discount_given || 0)}
                            </span>
                          </div>
                          <div className="flex justify-between border-t pt-2">
                            <span className="text-gray-600 font-medium">Net Revenue:</span>
                            <span className="font-bold text-green-600">
                              {formatCurrency(analytics?.revenue_impact || 0)}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Recommendations */}
                    <div className="mt-6 p-4 bg-blue-50 rounded-lg">
                      <h5 className="font-medium text-blue-900 mb-2">Recommendations</h5>
                      <div className="text-sm text-blue-800 space-y-1">
                        {analytics?.total_usage === 0 && (
                          <p>• Consider promoting this offer more actively to increase usage</p>
                        )}
                        {analytics && analytics.total_usage > 0 && analytics.average_order_value > 0 && (
                          <p>• Average order value is ₹{Math.round(analytics.average_order_value)}, consider adjusting minimum order requirements</p>
                        )}
                        {offer.usage_limit && analytics && (analytics.total_usage / offer.usage_limit) > 0.8 && (
                          <p>• This offer is nearing its usage limit, consider extending or creating a similar offer</p>
                        )}
                        {analytics && analytics.revenue_impact > analytics.total_discount_given && (
                          <p>• This offer is generating positive ROI - consider similar offers in the future</p>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}

          {/* Actions */}
          <div className="flex justify-end pt-4 border-t mt-6">
            <Button
              onClick={onClose}
              className="bg-gray-600 hover:bg-gray-700 text-white"
            >
              Close
            </Button>
          </div>
        </div>
      </motion.div>
    </div>
  )
}