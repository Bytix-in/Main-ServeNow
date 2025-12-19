'use client'

import { useEffect, useState } from 'react'
import { useWaiterAuth } from '@/contexts/WaiterAuthContext'
import { useWaiterOrders } from '@/hooks/useWaiterOrders'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'

export default function ProfileTab() {
  const { waiter, logout } = useWaiterAuth()
  const { orders, fetchOrders } = useWaiterOrders()
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [displayStartDate, setDisplayStartDate] = useState('')
  const [displayEndDate, setDisplayEndDate] = useState('')
  const [showStartCalendar, setShowStartCalendar] = useState(false)
  const [showEndCalendar, setShowEndCalendar] = useState(false)
  const [stats, setStats] = useState({
    orders: 0,
    collected: 0,
    pending: 0,
    total: 0
  })
  const [chartData, setChartData] = useState<any[]>([])

  // Initialize with today's date
  useEffect(() => {
    const today = new Date()
    const yyyy = today.getFullYear()
    const mm = String(today.getMonth() + 1).padStart(2, '0')
    const dd = String(today.getDate()).padStart(2, '0')
    
    const isoDate = `${yyyy}-${mm}-${dd}`
    const displayDate = `${dd}/${mm}/${yyyy}`
    
    setStartDate(isoDate)
    setEndDate(isoDate)
    setDisplayStartDate(displayDate)
    setDisplayEndDate(displayDate)
  }, [])

  const handleStartDateChange = (value: string) => {
    // Convert DD/MM/YYYY to YYYY-MM-DD
    const parts = value.replace(/\D/g, '')
    if (parts.length >= 8) {
      const dd = parts.substring(0, 2)
      const mm = parts.substring(2, 4)
      const yyyy = parts.substring(4, 8)
      const isoDate = `${yyyy}-${mm}-${dd}`
      setStartDate(isoDate)
      setDisplayStartDate(`${dd}/${mm}/${yyyy}`)
    } else {
      setDisplayStartDate(value)
    }
  }

  const handleEndDateChange = (value: string) => {
    // Convert DD/MM/YYYY to YYYY-MM-DD
    const parts = value.replace(/\D/g, '')
    if (parts.length >= 8) {
      const dd = parts.substring(0, 2)
      const mm = parts.substring(2, 4)
      const yyyy = parts.substring(4, 8)
      const isoDate = `${yyyy}-${mm}-${dd}`
      setEndDate(isoDate)
      setDisplayEndDate(`${dd}/${mm}/${yyyy}`)
    } else {
      setDisplayEndDate(value)
    }
  }

  const handleCalendarStartDateChange = (isoDate: string) => {
    const date = new Date(isoDate)
    const dd = String(date.getDate()).padStart(2, '0')
    const mm = String(date.getMonth() + 1).padStart(2, '0')
    const yyyy = date.getFullYear()
    setStartDate(isoDate)
    setDisplayStartDate(`${dd}/${mm}/${yyyy}`)
    setShowStartCalendar(false)
  }

  const handleCalendarEndDateChange = (isoDate: string) => {
    const date = new Date(isoDate)
    const dd = String(date.getDate()).padStart(2, '0')
    const mm = String(date.getMonth() + 1).padStart(2, '0')
    const yyyy = date.getFullYear()
    setEndDate(isoDate)
    setDisplayEndDate(`${dd}/${mm}/${yyyy}`)
    setShowEndCalendar(false)
  }

  // Fetch all orders on mount and set up interval for continuous refresh
  useEffect(() => {
    fetchOrders()

    // Refresh every 30 seconds to ensure real-time data
    const interval = setInterval(() => {
      fetchOrders()
    }, 30000)

    return () => clearInterval(interval)
  }, [])

  // Calculate statistics and chart data whenever orders or dates change
  useEffect(() => {
    if (!startDate || !endDate) return

    const start = new Date(startDate)
    start.setHours(0, 0, 0, 0)
    const end = new Date(endDate)
    end.setHours(23, 59, 59, 999)

    // Calculate statistics
    const calculatedStats = { orders: 0, collected: 0, pending: 0, total: 0 }
    const dateMap = new Map<string, { orders: number; collected: number; pending: number }>()

    orders.forEach(order => {
      const orderDate = new Date(order.created_at)
      
      if (orderDate >= start && orderDate <= end) {
        calculatedStats.orders += 1
        
        // Revenue should only count locked or completed orders
        if (order.status === 'locked' || order.status === 'completed') {
          calculatedStats.total += order.total_amount
        }
        
        if (order.payment_status === 'completed') {
          calculatedStats.collected += order.total_amount
        } else {
          calculatedStats.pending += order.total_amount
        }

        // Group by date for chart (format: DD/MM/YYYY)
        const day = String(orderDate.getDate()).padStart(2, '0')
        const month = String(orderDate.getMonth() + 1).padStart(2, '0')
        const year = orderDate.getFullYear()
        const dateKey = `${day}/${month}/${year}`
        
        if (!dateMap.has(dateKey)) {
          dateMap.set(dateKey, { orders: 0, collected: 0, pending: 0 })
        }
        const dayData = dateMap.get(dateKey)!
        dayData.orders += 1
        if (order.payment_status === 'completed') {
          dayData.collected += order.total_amount
        } else {
          dayData.pending += order.total_amount
        }
      }
    })

    setStats(calculatedStats)

    // Convert to chart data and sort by date
    const chartArray = Array.from(dateMap.entries())
      .sort((a, b) => {
        const [dayA, monthA, yearA] = a[0].split('/').map(Number)
        const [dayB, monthB, yearB] = b[0].split('/').map(Number)
        const dateA = new Date(yearA, monthA - 1, dayA)
        const dateB = new Date(yearB, monthB - 1, dayB)
        return dateA.getTime() - dateB.getTime()
      })
      .map(([name, data]) => ({
        name,
        Orders: data.orders,
        Collected: data.collected,
        Pending: data.pending
      }))

    setChartData(chartArray)
  }, [orders, startDate, endDate])

  const handleLogout = async () => {
    if (confirm('Are you sure you want to logout?')) {
      await logout()
    }
  }

  return (
    <div className="p-4 space-y-4 pb-20">
      {/* Profile Header */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-700 rounded-xl shadow-md p-5">
        <div className="flex items-center gap-3">
          <div className="w-14 h-14 bg-white/20 rounded-full flex items-center justify-center backdrop-blur-sm">
            <span className="text-xl font-bold text-white">
              {waiter?.waiter_name.charAt(0).toUpperCase()}
            </span>
          </div>
          <div className="flex-1">
            <h2 className="text-lg font-bold text-white">{waiter?.waiter_name}</h2>
            <p className="text-xs text-blue-100">ID: {waiter?.waiter_id}</p>
          </div>
        </div>
      </div>

      {/* Date Selector */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
        <h3 className="text-sm font-semibold text-gray-700 mb-3">Select Date Range</h3>
        <div className="grid grid-cols-2 gap-3">
          <div className="relative">
            <label className="text-xs text-gray-600 block mb-1.5">From (DD/MM/YYYY)</label>
            <div className="relative">
              <input
                type="text"
                value={displayStartDate}
                onChange={(e) => handleStartDateChange(e.target.value)}
                placeholder="DD/MM/YYYY"
                maxLength={10}
                className="w-full px-3 py-2.5 pr-10 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
              <button
                type="button"
                onClick={() => setShowStartCalendar(!showStartCalendar)}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-gray-500 hover:text-blue-600 transition"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              </button>
            </div>
            {showStartCalendar && (
              <div className="absolute z-10 mt-1 bg-white border border-gray-300 rounded-lg shadow-lg p-2">
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => handleCalendarStartDateChange(e.target.value)}
                  max={endDate || undefined}
                  className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm"
                />
              </div>
            )}
          </div>
          <div className="relative">
            <label className="text-xs text-gray-600 block mb-1.5">To (DD/MM/YYYY)</label>
            <div className="relative">
              <input
                type="text"
                value={displayEndDate}
                onChange={(e) => handleEndDateChange(e.target.value)}
                placeholder="DD/MM/YYYY"
                maxLength={10}
                className="w-full px-3 py-2.5 pr-10 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
              <button
                type="button"
                onClick={() => setShowEndCalendar(!showEndCalendar)}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-gray-500 hover:text-blue-600 transition"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              </button>
            </div>
            {showEndCalendar && (
              <div className="absolute z-10 mt-1 bg-white border border-gray-300 rounded-lg shadow-lg p-2">
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => handleCalendarEndDateChange(e.target.value)}
                  min={startDate || undefined}
                  className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm"
                />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
              <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
            </div>
            <span className="text-xs font-medium text-gray-600">Total Orders</span>
          </div>
          <p className="text-2xl font-bold text-gray-900">{stats.orders}</p>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
              <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <span className="text-xs font-medium text-gray-600">Total Revenue</span>
          </div>
          <p className="text-2xl font-bold text-gray-900">₹{stats.total.toFixed(0)}</p>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center">
              <svg className="w-4 h-4 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <span className="text-xs font-medium text-gray-600">Collected</span>
          </div>
          <p className="text-2xl font-bold text-green-600">₹{stats.collected.toFixed(0)}</p>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-8 h-8 bg-orange-100 rounded-lg flex items-center justify-center">
              <svg className="w-4 h-4 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <span className="text-xs font-medium text-gray-600">Pending</span>
          </div>
          <p className="text-2xl font-bold text-orange-600">₹{stats.pending.toFixed(0)}</p>
        </div>
      </div>

      {/* Chart */}
      {chartData.length > 0 && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
          <h3 className="text-sm font-semibold text-gray-700 mb-4">Daily Performance</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" vertical={false} />
              <XAxis 
                dataKey="name" 
                tick={{ fontSize: 11, fill: '#6b7280' }}
                axisLine={{ stroke: '#e5e7eb' }}
              />
              <YAxis 
                tick={{ fontSize: 11, fill: '#6b7280' }}
                axisLine={{ stroke: '#e5e7eb' }}
              />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: '#fff', 
                  border: '1px solid #e5e7eb',
                  borderRadius: '8px',
                  fontSize: '12px'
                }}
                formatter={(value: number) => `₹${value.toFixed(0)}`}
              />
              <Bar dataKey="Collected" fill="#10b981" radius={[6, 6, 0, 0]} name="Collected" />
              <Bar dataKey="Pending" fill="#f59e0b" radius={[6, 6, 0, 0]} name="Pending" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Performance Insights */}
      <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl shadow-sm border border-blue-100 p-4">
        <h3 className="text-sm font-semibold text-gray-700 mb-3">Performance Insights</h3>
        <div className="grid grid-cols-2 gap-4">
          <div className="text-center">
            <p className="text-2xl font-bold text-blue-600">
              ₹{stats.orders > 0 ? (stats.total / stats.orders).toFixed(0) : '0'}
            </p>
            <p className="text-xs text-gray-600 mt-1">Avg Order Value</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-blue-600">
              {stats.total > 0 ? ((stats.collected / stats.total) * 100).toFixed(0) : '0'}%
            </p>
            <p className="text-xs text-gray-600 mt-1">Collection Rate</p>
          </div>
        </div>
      </div>

      {/* Logout Button */}
      <button
        onClick={handleLogout}
        className="w-full py-3 px-4 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-xl transition-colors flex items-center justify-center gap-2 shadow-sm"
      >
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
        </svg>
        Logout
      </button>
    </div>
  )
}
