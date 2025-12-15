'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { ArrowLeft, DollarSign, ShoppingBag, TrendingUp } from 'lucide-react'

interface WaiterDetails {
  id: string
  waiter_name: string
  waiter_id: string
  phone_number: string | null
  email: string | null
  is_active: boolean
  created_at: string
  last_login_at: string | null
}

interface OrderSummary {
  total_orders: number
  total_amount: number
  completed_orders: number
  pending_orders: number
}

interface PaymentSummary {
  total_orders: number
  total_collected: number
  cash_collected: number
  upi_collected: number
  card_collected: number
}

export default function RestaurantWaiterDetailsPage() {
  const params = useParams()
  const router = useRouter()
  const waiterId = params.waiterId as string

  const [waiter, setWaiter] = useState<WaiterDetails | null>(null)
  const [orderSummary, setOrderSummary] = useState<OrderSummary | null>(null)
  const [paymentSummary, setPaymentSummary] = useState<PaymentSummary | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [dateRange, setDateRange] = useState<'today' | 'week' | 'month' | 'all'>('today')

  useEffect(() => {
    fetchWaiterDetails()
    fetchOrderSummary()
    fetchPaymentSummary()
  }, [waiterId, dateRange])

  const getDateRange = () => {
    const end = new Date().toISOString().split('T')[0]
    let start = end

    switch (dateRange) {
      case 'today':
        start = end
        break
      case 'week':
        const weekAgo = new Date()
        weekAgo.setDate(weekAgo.getDate() - 7)
        start = weekAgo.toISOString().split('T')[0]
        break
      case 'month':
        const monthAgo = new Date()
        monthAgo.setMonth(monthAgo.getMonth() - 1)
        start = monthAgo.toISOString().split('T')[0]
        break
      case 'all':
        start = ''
        break
    }

    return { start, end }
  }

  const fetchWaiterDetails = async () => {
    try {
      const response = await fetch(`/api/admin/waiters/${waiterId}`)
      const data = await response.json()

      if (data.success) {
        setWaiter(data.waiter)
      }
    } catch (error) {
      console.error('Failed to fetch waiter details:', error)
    }
  }

  const fetchOrderSummary = async () => {
    try {
      const { start, end } = getDateRange()
      const params = new URLSearchParams()
      if (start) params.append('start_date', start)
      if (end) params.append('end_date', end)

      const response = await fetch(`/api/admin/waiters/${waiterId}/orders?${params}`)
      const data = await response.json()

      if (data.success) {
        setOrderSummary(data.summary)
      }
    } catch (error) {
      console.error('Failed to fetch order summary:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const fetchPaymentSummary = async () => {
    try {
      const { start, end } = getDateRange()
      const params = new URLSearchParams()
      if (start) params.append('start_date', start)
      if (end) params.append('end_date', end)

      const response = await fetch(`/api/admin/waiters/${waiterId}/payments?${params}`)
      const data = await response.json()

      if (data.success) {
        setPaymentSummary(data.summary)
      }
    } catch (error) {
      console.error('Failed to fetch payment summary:', error)
    }
  }

  if (isLoading || !waiter) {
    return (
      <div className="p-8">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-600 mx-auto mb-4" />
            <p className="text-gray-600">Loading waiter details...</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="p-8">
      {/* Header */}
      <div className="mb-8">
        <button
          onClick={() => router.back()}
          className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-4"
        >
          <ArrowLeft className="w-5 h-5" />
          Back to Waiters
        </button>

        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">{waiter.waiter_name}</h1>
            <p className="text-gray-600">Waiter ID: {waiter.waiter_id}</p>
          </div>
          <span className={`px-4 py-2 rounded-full text-sm font-semibold ${
            waiter.is_active
              ? 'bg-green-100 text-green-800'
              : 'bg-red-100 text-red-800'
          }`}>
            {waiter.is_active ? 'Active' : 'Inactive'}
          </span>
        </div>
      </div>

      {/* Waiter Info Card */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-8">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Contact Information</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <p className="text-sm text-gray-600 mb-1">Phone Number</p>
            <p className="text-gray-900 font-medium">{waiter.phone_number || 'Not provided'}</p>
          </div>
          <div>
            <p className="text-sm text-gray-600 mb-1">Email</p>
            <p className="text-gray-900 font-medium">{waiter.email || 'Not provided'}</p>
          </div>
          <div>
            <p className="text-sm text-gray-600 mb-1">Last Login</p>
            <p className="text-gray-900 font-medium">
              {waiter.last_login_at
                ? new Date(waiter.last_login_at).toLocaleString()
                : 'Never'}
            </p>
          </div>
        </div>
      </div>

      {/* Date Range Filter */}
      <div className="flex gap-2 mb-6">
        {(['today', 'week', 'month', 'all'] as const).map(range => (
          <button
            key={range}
            onClick={() => setDateRange(range)}
            className={`px-4 py-2 rounded-lg font-medium transition ${
              dateRange === range
                ? 'bg-orange-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            {range === 'today' ? 'Today' : range === 'week' ? 'Last 7 Days' : range === 'month' ? 'Last 30 Days' : 'All Time'}
          </button>
        ))}
      </div>

      {/* Performance Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm text-gray-600">Total Orders</p>
            <ShoppingBag className="w-5 h-5 text-orange-600" />
          </div>
          <p className="text-3xl font-bold text-gray-900">{orderSummary?.total_orders || 0}</p>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm text-gray-600">Total Sales</p>
            <TrendingUp className="w-5 h-5 text-green-600" />
          </div>
          <p className="text-3xl font-bold text-gray-900">₹{orderSummary?.total_amount.toFixed(0) || 0}</p>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm text-gray-600">Collected</p>
            <DollarSign className="w-5 h-5 text-green-600" />
          </div>
          <p className="text-3xl font-bold text-green-600">₹{paymentSummary?.total_collected.toFixed(0) || 0}</p>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm text-gray-600">Avg Order Value</p>
            <TrendingUp className="w-5 h-5 text-purple-600" />
          </div>
          <p className="text-3xl font-bold text-gray-900">
            ₹{orderSummary && orderSummary.total_orders > 0
              ? (orderSummary.total_amount / orderSummary.total_orders).toFixed(0)
              : 0}
          </p>
        </div>
      </div>

      {/* Payment Breakdown */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-8">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Payment Method Breakdown</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div>
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm text-gray-600">Cash</p>
              <p className="text-sm font-medium text-gray-900">
                {paymentSummary && paymentSummary.total_collected > 0
                  ? ((paymentSummary.cash_collected / paymentSummary.total_collected) * 100).toFixed(0)
                  : 0}%
              </p>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2 mb-2">
              <div
                className="bg-green-600 h-2 rounded-full"
                style={{
                  width: paymentSummary && paymentSummary.total_collected > 0
                    ? `${(paymentSummary.cash_collected / paymentSummary.total_collected) * 100}%`
                    : '0%'
                }}
              />
            </div>
            <p className="text-lg font-bold text-gray-900">₹{paymentSummary?.cash_collected.toFixed(0) || 0}</p>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm text-gray-600">UPI</p>
              <p className="text-sm font-medium text-gray-900">
                {paymentSummary && paymentSummary.total_collected > 0
                  ? ((paymentSummary.upi_collected / paymentSummary.total_collected) * 100).toFixed(0)
                  : 0}%
              </p>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2 mb-2">
              <div
                className="bg-blue-600 h-2 rounded-full"
                style={{
                  width: paymentSummary && paymentSummary.total_collected > 0
                    ? `${(paymentSummary.upi_collected / paymentSummary.total_collected) * 100}%`
                    : '0%'
                }}
              />
            </div>
            <p className="text-lg font-bold text-gray-900">₹{paymentSummary?.upi_collected.toFixed(0) || 0}</p>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm text-gray-600">Card</p>
              <p className="text-sm font-medium text-gray-900">
                {paymentSummary && paymentSummary.total_collected > 0
                  ? ((paymentSummary.card_collected / paymentSummary.total_collected) * 100).toFixed(0)
                  : 0}%
              </p>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2 mb-2">
              <div
                className="bg-purple-600 h-2 rounded-full"
                style={{
                  width: paymentSummary && paymentSummary.total_collected > 0
                    ? `${(paymentSummary.card_collected / paymentSummary.total_collected) * 100}%`
                    : '0%'
                }}
              />
            </div>
            <p className="text-lg font-bold text-gray-900">₹{paymentSummary?.card_collected.toFixed(0) || 0}</p>
          </div>
        </div>
      </div>

      {/* Order Status */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Order Status</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <p className="text-sm text-gray-600 mb-2">Completed Orders</p>
            <p className="text-2xl font-bold text-green-600">{orderSummary?.completed_orders || 0}</p>
          </div>
          <div>
            <p className="text-sm text-gray-600 mb-2">Pending Orders</p>
            <p className="text-2xl font-bold text-yellow-600">{orderSummary?.pending_orders || 0}</p>
          </div>
        </div>
      </div>
    </div>
  )
}
