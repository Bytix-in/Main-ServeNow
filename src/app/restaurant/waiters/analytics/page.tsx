'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { TrendingUp, DollarSign, ShoppingBag, Users, Calendar, BarChart3 } from 'lucide-react'

interface WaiterAnalytics {
  waiter_id: string
  waiter_name: string
  total_orders: number
  total_sales: number
  total_collected: number
  cash_collected: number
  upi_collected: number
  card_collected: number
  avg_order_value: number
  completed_orders: number
  pending_orders: number
}

export default function WaiterAnalyticsPage() {
  const { user } = useAuth()
  const [analytics, setAnalytics] = useState<WaiterAnalytics[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [dateRange, setDateRange] = useState<'today' | 'week' | 'month' | 'all'>('today')
  const [restaurantId, setRestaurantId] = useState<string>('')
  const [error, setError] = useState<string>('')

  useEffect(() => {
    if (user?.restaurantId) {
      setRestaurantId(user.restaurantId)
    }
  }, [user])

  useEffect(() => {
    if (restaurantId) {
      fetchAnalytics()
    }
  }, [restaurantId, dateRange])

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

  const fetchAnalytics = async () => {
    try {
      setIsLoading(true)
      setError('')

      const { start, end } = getDateRange()
      const params = new URLSearchParams({ restaurant_id: restaurantId })
      if (start) params.append('start_date', start)
      if (end) params.append('end_date', end)

      const response = await fetch(`/api/admin/waiters/analytics?${params}`)
      const data = await response.json()

      if (data.success) {
        setAnalytics(data.waiters || [])
      } else {
        setError(data.error || 'Failed to fetch analytics')
      }
    } catch (error) {
      console.error('Failed to fetch analytics:', error)
      setError('Network error while fetching analytics')
    } finally {
      setIsLoading(false)
    }
  }

  // Calculate totals
  const totals = analytics.reduce(
    (acc, waiter) => ({
      orders: acc.orders + waiter.total_orders,
      sales: acc.sales + waiter.total_sales,
      collected: acc.collected + waiter.total_collected,
    }),
    { orders: 0, sales: 0, collected: 0 }
  )

  if (isLoading) {
    return (
      <div className="p-8">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-600 mx-auto mb-4" />
            <p className="text-gray-600">Loading analytics...</p>
          </div>
        </div>
      </div>
    )
  }

  if (error && !restaurantId) {
    return (
      <div className="p-8">
        <div className="bg-red-50 border border-red-200 rounded-lg p-6">
          <h2 className="text-lg font-semibold text-red-900 mb-2">Error Loading Analytics</h2>
          <p className="text-red-600">{error}</p>
        </div>
      </div>
    )
  }

  return (
    <div className="p-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Waiter Analytics</h1>
        <p className="text-gray-600">Track performance and sales across all waiters</p>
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

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm text-gray-600">Total Waiters</p>
            <Users className="w-5 h-5 text-blue-600" />
          </div>
          <p className="text-3xl font-bold text-gray-900">{analytics.length}</p>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm text-gray-600">Total Orders</p>
            <ShoppingBag className="w-5 h-5 text-orange-600" />
          </div>
          <p className="text-3xl font-bold text-gray-900">{totals.orders}</p>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm text-gray-600">Total Sales</p>
            <TrendingUp className="w-5 h-5 text-green-600" />
          </div>
          <p className="text-3xl font-bold text-gray-900">₹{totals.sales.toFixed(0)}</p>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm text-gray-600">Total Collected</p>
            <DollarSign className="w-5 h-5 text-green-600" />
          </div>
          <p className="text-3xl font-bold text-green-600">₹{totals.collected.toFixed(0)}</p>
        </div>
      </div>

      {/* Waiters Performance Table */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">Waiter Performance</h2>
          <p className="text-sm text-gray-600 mt-1">Detailed breakdown by waiter</p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Waiter
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Orders
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Total Sales
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Collected
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Avg Order
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Payment Methods
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {analytics.map(waiter => (
                <tr key={waiter.waiter_id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div className="w-10 h-10 bg-orange-100 rounded-full flex items-center justify-center">
                        <span className="text-orange-600 font-semibold">
                          {waiter.waiter_name.charAt(0).toUpperCase()}
                        </span>
                      </div>
                      <div className="ml-4">
                        <div className="text-sm font-medium text-gray-900">{waiter.waiter_name}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">{waiter.total_orders}</div>
                    <div className="text-xs text-gray-500">
                      {waiter.completed_orders} completed
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900">₹{waiter.total_sales.toFixed(0)}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-green-600">₹{waiter.total_collected.toFixed(0)}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">₹{waiter.avg_order_value.toFixed(0)}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex flex-col gap-1 text-xs">
                      <div className="flex items-center gap-2">
                        <span className="text-gray-600">Cash:</span>
                        <span className="font-medium">₹{waiter.cash_collected.toFixed(0)}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-gray-600">UPI:</span>
                        <span className="font-medium">₹{waiter.upi_collected.toFixed(0)}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-gray-600">Card:</span>
                        <span className="font-medium">₹{waiter.card_collected.toFixed(0)}</span>
                      </div>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {analytics.length === 0 && (
          <div className="text-center py-12">
            <BarChart3 className="w-12 h-12 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500">No analytics data available for this period</p>
          </div>
        )}
      </div>
    </div>
  )
}
