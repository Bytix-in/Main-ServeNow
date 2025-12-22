'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  User, 
  Phone, 
  X,
  RefreshCw,
  ShoppingBag,
  TrendingUp,
  Heart,
  Clock,
  Receipt,
  CheckCircle,
  Download,
  MapPin,
  ArrowRight,
  Loader2
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { supabase } from '@/lib/supabase'

interface UserDashboardModalProps {
  isOpen: boolean
  onClose: () => void
}

interface UserStats {
  totalOrders: number
  totalSpent: number
  favoriteRestaurants: number
  pendingOrders: number
  completedOrders: number
}

interface RecentOrder {
  id: string
  unique_order_id: string
  restaurant_name: string
  restaurant_address?: string
  items: any[]
  total_amount: number
  status: string
  payment_status: string
  created_at: string
  table_number: string
}

export default function UserDashboardModal({ isOpen, onClose }: UserDashboardModalProps) {
  const [isLoggedIn, setIsLoggedIn] = useState(false)
  const [phoneNumber, setPhoneNumber] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [userPhone, setUserPhone] = useState('')
  const [userName, setUserName] = useState('')
  const [userStats, setUserStats] = useState<UserStats>({
    totalOrders: 0,
    totalSpent: 0,
    favoriteRestaurants: 0,
    pendingOrders: 0,
    completedOrders: 0
  })
  const [recentOrders, setRecentOrders] = useState<RecentOrder[]>([])
  const [loading, setLoading] = useState(false)
  const [selectedOrder, setSelectedOrder] = useState<RecentOrder | null>(null)

  useEffect(() => {
    if (isOpen) {
      checkAuth()
    }
  }, [isOpen])

  const checkAuth = () => {
    const phone = localStorage.getItem('userPhone')
    const loggedIn = localStorage.getItem('userLoggedIn')
    
    if (phone && loggedIn === 'true') {
      setIsLoggedIn(true)
      setUserPhone(phone)
      const storedName = localStorage.getItem('userName')
      setUserName(storedName || `User ${phone.slice(-4)}`)
      fetchUserData(phone)
    } else {
      setIsLoggedIn(false)
    }
  }

  const fetchUserData = async (phone: string) => {
    try {
      setLoading(true)
      const cleanPhone = phone.replace(/\D/g, '')
      
      const { data: orders, error: ordersError } = await supabase
        .from('orders')
        .select(`
          *,
          restaurant:restaurants(name, address)
        `)
        .eq('customer_phone', cleanPhone)
        .order('created_at', { ascending: false })

      if (ordersError) throw ordersError

      const processedOrders: RecentOrder[] = orders?.map(order => ({
        id: order.id,
        unique_order_id: order.unique_order_id,
        restaurant_name: order.restaurant?.name || 'Unknown Restaurant',
        restaurant_address: order.restaurant?.address || null,
        items: order.items || [],
        total_amount: order.total_amount,
        status: order.status,
        payment_status: order.payment_status,
        created_at: order.created_at,
        table_number: order.table_number
      })) || []

      const completedOrders = processedOrders.filter(order => 
        order.payment_status === 'completed'
      )
      
      const totalSpent = completedOrders.reduce((sum, order) => 
        sum + order.total_amount, 0
      )

      const uniqueRestaurants = new Set(
        completedOrders.map(order => order.restaurant_name)
      ).size

      const pendingOrders = processedOrders.filter(order => 
        order.status === 'pending' || order.status === 'in_progress'
      ).length

      setUserStats({
        totalOrders: processedOrders.length,
        totalSpent,
        favoriteRestaurants: uniqueRestaurants,
        pendingOrders,
        completedOrders: completedOrders.length
      })
      setRecentOrders(processedOrders.slice(0, 5))
    } catch (error) {
      console.error('Error fetching user data:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    
    const cleanPhone = phoneNumber.replace(/\D/g, '')
    if (cleanPhone.length !== 10) {
      setError('Please enter a valid 10-digit phone number')
      return
    }

    setIsSubmitting(true)

    try {
      const { data: orders, error: dbError } = await supabase
        .from('orders')
        .select('customer_name, customer_phone')
        .eq('customer_phone', cleanPhone)
        .limit(1)

      if (dbError) throw dbError

      localStorage.setItem('userPhone', cleanPhone)
      localStorage.setItem('userLoggedIn', 'true')
      
      if (orders && orders.length > 0) {
        localStorage.setItem('userName', orders[0].customer_name || `User ${cleanPhone.slice(-4)}`)
      } else {
        localStorage.setItem('userName', `User ${cleanPhone.slice(-4)}`)
      }

      setIsLoggedIn(true)
      checkAuth()
    } catch (error) {
      console.error('Login error:', error)
      setError('Failed to login. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleLogout = () => {
    localStorage.removeItem('userPhone')
    localStorage.removeItem('userLoggedIn')
    localStorage.removeItem('userName')
    setIsLoggedIn(false)
    setPhoneNumber('')
    onClose()
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR'
    }).format(amount)
  }

  const formatDateTime = (timestamp: string) => {
    const now = new Date()
    const orderDate = new Date(timestamp)
    const diffInHours = Math.floor((now.getTime() - orderDate.getTime()) / (1000 * 60 * 60))
    
    if (diffInHours < 1) {
      const diffInMinutes = Math.floor((now.getTime() - orderDate.getTime()) / (1000 * 60))
      return `${diffInMinutes} minutes ago`
    } else if (diffInHours < 24) {
      return `${diffInHours} hours ago`
    } else {
      return orderDate.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short'
      })
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-orange-100 text-orange-700'
      case 'in_progress': return 'bg-blue-100 text-blue-700'
      case 'completed': return 'bg-green-100 text-green-700'
      case 'served': return 'bg-gray-100 text-gray-700'
      case 'cancelled': return 'bg-red-100 text-red-700'
      default: return 'bg-gray-100 text-gray-700'
    }
  }

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'pending': return 'New'
      case 'in_progress': return 'Preparing'
      case 'completed': return 'Ready'
      case 'served': return 'Delivered'
      case 'cancelled': return 'Cancelled'
      default: return status
    }
  }

  if (!isOpen) return null

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-black bg-opacity-50 backdrop-blur-sm"
        />

        {/* Modal Content */}
        <motion.div
          initial={{ opacity: 0, y: 100, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 100, scale: 0.95 }}
          transition={{ type: "spring", damping: 25, stiffness: 300 }}
          className="relative w-full sm:max-w-2xl bg-white rounded-t-3xl sm:rounded-2xl shadow-2xl max-h-[90vh] overflow-hidden flex flex-col"
        >
          {/* Close Button */}
          <button
            onClick={onClose}
            className="absolute top-4 right-4 z-10 w-8 h-8 bg-gray-100 hover:bg-gray-200 rounded-full flex items-center justify-center transition-colors"
          >
            <X className="w-5 h-5 text-gray-600" />
          </button>

          {/* Content */}
          <div className="flex-1 overflow-y-auto">
            {!isLoggedIn ? (
              // Login Form
              <div className="p-6 sm:p-8">
                <div className="w-16 h-16 bg-gradient-to-br from-purple-600 to-blue-600 rounded-full flex items-center justify-center mx-auto mb-4">
                  <User className="w-8 h-8 text-white" />
                </div>
                <h2 className="text-2xl font-bold text-center mb-2">Welcome Back</h2>
                <p className="text-gray-600 text-center mb-6">Enter your phone number to continue</p>

                <form onSubmit={handleLogin} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Phone Number
                    </label>
                    <div className="relative">
                      <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                      <input
                        type="tel"
                        value={phoneNumber}
                        onChange={(e) => setPhoneNumber(e.target.value)}
                        placeholder="Enter your phone number"
                        className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-transparent"
                        maxLength={10}
                        disabled={isSubmitting}
                      />
                    </div>
                  </div>

                  {error && (
                    <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-red-700">
                      {error}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={isSubmitting || phoneNumber.length < 10}
                    className="w-full bg-gradient-to-r from-purple-600 to-blue-600 text-white py-3 rounded-lg font-semibold hover:from-purple-700 hover:to-blue-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin" />
                        <span>Logging in...</span>
                      </>
                    ) : (
                      <>
                        <span>Continue</span>
                        <ArrowRight className="w-5 h-5" />
                      </>
                    )}
                  </button>
                </form>
              </div>
            ) : (
              // Dashboard Content
              <div className="p-4 sm:p-6">
                {/* Header */}
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-12 h-12 bg-purple-600 rounded-full flex items-center justify-center">
                    <User className="w-6 h-6 text-white" />
                  </div>
                  <div className="flex-1">
                    <h2 className="text-lg font-bold text-gray-900">{userName}</h2>
                    <p className="text-sm text-gray-600">+91 {userPhone}</p>
                  </div>
                  <button
                    onClick={handleLogout}
                    className="text-sm text-red-600 hover:text-red-700 font-medium"
                  >
                    Logout
                  </button>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-3 gap-3 mb-6">
                  <div className="bg-purple-50 rounded-xl p-3 text-center">
                    <ShoppingBag className="w-5 h-5 text-purple-600 mx-auto mb-1" />
                    <div className="text-xl font-bold text-purple-600">{userStats.totalOrders}</div>
                    <div className="text-xs text-gray-600">Orders</div>
                  </div>
                  <div className="bg-green-50 rounded-xl p-3 text-center">
                    <TrendingUp className="w-5 h-5 text-green-600 mx-auto mb-1" />
                    <div className="text-xl font-bold text-green-600">₹{(userStats.totalSpent / 1000).toFixed(1)}k</div>
                    <div className="text-xs text-gray-600">Spent</div>
                  </div>
                  <div className="bg-orange-50 rounded-xl p-3 text-center">
                    <Heart className="w-5 h-5 text-orange-600 mx-auto mb-1" />
                    <div className="text-xl font-bold text-orange-600">{userStats.favoriteRestaurants}</div>
                    <div className="text-xs text-gray-600">Places</div>
                  </div>
                </div>

                {/* Recent Orders */}
                <div>
                  <h3 className="font-semibold text-gray-900 mb-3">Recent Orders</h3>
                  {loading ? (
                    <div className="flex justify-center py-8">
                      <Loader2 className="w-6 h-6 animate-spin text-purple-600" />
                    </div>
                  ) : recentOrders.length === 0 ? (
                    <div className="text-center py-8 text-gray-500">
                      <ShoppingBag className="w-12 h-12 mx-auto mb-2 text-gray-300" />
                      <p>No orders yet</p>
                    </div>
                  ) : (
                    <div className="space-y-3 max-h-64 overflow-y-auto">
                      {recentOrders.map((order) => (
                        <div key={order.id} className="bg-gray-50 rounded-lg p-3">
                          <div className="flex justify-between items-start mb-2">
                            <div>
                              <h4 className="font-medium text-gray-900 text-sm">{order.restaurant_name}</h4>
                              <p className="text-xs text-gray-600">{formatDateTime(order.created_at)}</p>
                            </div>
                            <div className="text-right">
                              <p className="font-bold text-green-600 text-sm">{formatCurrency(order.total_amount)}</p>
                              <span className={`text-xs px-2 py-0.5 rounded-full ${getStatusColor(order.status)}`}>
                                {getStatusLabel(order.status)}
                              </span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  )
}
