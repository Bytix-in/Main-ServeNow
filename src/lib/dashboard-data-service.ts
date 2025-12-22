/**
 * Centralized Dashboard Data Service
 * Single source of truth for all dashboard data
 * Ensures consistency across all dashboard components
 */

import { supabase } from '@/lib/supabase'

export interface DashboardMetrics {
  totalOrders: number
  totalRevenue: number
  newCustomers: number
  pendingOrders: number
  completedOrders: number
  todayOrders: number
  todayRevenue: number
  averageOrderValue: number
}

export interface OrderData {
  id: string
  unique_order_id: string
  customer_name: string
  customer_phone: string
  table_number: string | null
  customer_address: string | null
  order_type: string
  total_amount: number
  status: string
  payment_status: string
  payment_method: string | null
  created_at: string
  items: any[]
}

export interface ChartDataPoint {
  day: string
  date: string
  orders: number
  revenue: number
  completedOrders: number
}

export interface PaymentMethodData {
  method: string
  amount: number
  count: number
  percentage: number
  color: string
}

/**
 * Fetch all orders for a restaurant within a date range
 * This is the single source of truth for order data
 */
export async function fetchRestaurantOrders(
  restaurantId: string,
  startDate?: Date,
  endDate?: Date
): Promise<OrderData[]> {
  let query = supabase
    .from('orders')
    .select('*')
    .eq('restaurant_id', restaurantId)
    .order('created_at', { ascending: false })

  if (startDate) {
    query = query.gte('created_at', startDate.toISOString())
  }

  if (endDate) {
    query = query.lte('created_at', endDate.toISOString())
  }

  const { data, error } = await query

  if (error) {
    console.error('Error fetching orders:', error)
    throw error
  }

  return data || []
}

/**
 * Calculate dashboard metrics from orders
 * Ensures consistent calculation logic across all components
 */
export function calculateDashboardMetrics(orders: OrderData[]): DashboardMetrics {
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const todayOrders = orders.filter(order =>
    new Date(order.created_at) >= today
  )

  const completedOrders = orders.filter(order =>
    order.payment_status === 'completed'
  )

  const todayCompletedOrders = todayOrders.filter(order =>
    order.payment_status === 'completed'
  )

  // Revenue should only count locked or completed orders
  const revenueOrders = orders.filter(order =>
    order.status === 'locked' || order.status === 'completed'
  )

  const todayRevenueOrders = todayOrders.filter(order =>
    order.status === 'locked' || order.status === 'completed'
  )

  const totalRevenue = revenueOrders.reduce((sum, order) => sum + order.total_amount, 0)
  const todayRevenue = todayRevenueOrders.reduce((sum, order) => sum + order.total_amount, 0)

  // Calculate unique customers (by phone number)
  const uniqueCustomers = new Set(orders.map(order => order.customer_phone))

  return {
    totalOrders: orders.length,
    totalRevenue,
    newCustomers: uniqueCustomers.size,
    pendingOrders: orders.filter(order => order.status === 'pending').length,
    completedOrders: completedOrders.length,
    todayOrders: todayOrders.length,
    todayRevenue,
    averageOrderValue: completedOrders.length > 0 ? totalRevenue / completedOrders.length : 0
  }
}

/**
 * Generate chart data from orders
 * Consistent chart data generation for all components
 */
export function generateChartData(
  orders: OrderData[],
  days: number
): ChartDataPoint[] {
  const chartData: ChartDataPoint[] = []

  for (let i = days - 1; i >= 0; i--) {
    const date = new Date()
    date.setDate(date.getDate() - i)
    date.setHours(0, 0, 0, 0)

    const nextDate = new Date(date)
    nextDate.setDate(nextDate.getDate() + 1)

    const dayOrders = orders.filter(order => {
      const orderDate = new Date(order.created_at)
      return orderDate >= date && orderDate < nextDate
    })

    const completedDayOrders = dayOrders.filter(order =>
      order.payment_status === 'completed'
    )

    // Revenue should only count locked or completed orders
    const revenueDayOrders = dayOrders.filter(order =>
      order.status === 'locked' || order.status === 'completed'
    )

    chartData.push({
      day: date.getDate().toString().padStart(2, '0'),
      date: date.toLocaleDateString('en-IN', {
        month: 'short',
        day: '2-digit'
      }),
      orders: dayOrders.length,
      revenue: revenueDayOrders.reduce((sum, order) => sum + order.total_amount, 0),
      completedOrders: completedDayOrders.length
    })
  }

  return chartData
}

/**
 * Calculate REAL payment method distribution from orders
 * No more hardcoded/simulated data
 */
export function calculatePaymentMethods(orders: OrderData[]): PaymentMethodData[] {
  // Only count completed orders for payment method analysis
  const completedOrders = orders.filter(order => order.payment_status === 'completed')
  
  const totalRevenue = completedOrders.reduce((sum, order) => sum + order.total_amount, 0)

  // Group by payment method
  const methodMap = new Map<string, { amount: number; count: number }>()

  completedOrders.forEach(order => {
    const method = normalizePaymentMethod(order.payment_method)
    const existing = methodMap.get(method) || { amount: 0, count: 0 }
    existing.amount += order.total_amount
    existing.count += 1
    methodMap.set(method, existing)
  })

  // Convert to array with colors
  const paymentMethods: PaymentMethodData[] = []
  const colorMap: Record<string, string> = {
    'Cash': '#10b981',
    'Online Payment': '#3b82f6',
    'UPI': '#8b5cf6',
    'Card': '#f59e0b',
    'Other': '#6b7280'
  }

  methodMap.forEach((data, method) => {
    paymentMethods.push({
      method,
      amount: data.amount,
      count: data.count,
      percentage: totalRevenue > 0 ? (data.amount / totalRevenue) * 100 : 0,
      color: colorMap[method] || '#6b7280'
    })
  })

  // Sort by amount descending
  return paymentMethods.sort((a, b) => b.amount - a.amount)
}

/**
 * Normalize payment method names for consistency
 */
function normalizePaymentMethod(method: string | null): string {
  if (!method) return 'Cash'
  
  const normalized = method.toLowerCase().trim()
  
  if (normalized === 'cash') return 'Cash'
  if (normalized === 'upi') return 'UPI'
  if (normalized === 'card' || normalized === 'credit_card' || normalized === 'debit_card') return 'Card'
  if (normalized === 'online' || normalized === 'online_payment') return 'Online Payment'
  
  return 'Other'
}

/**
 * Calculate hourly distribution from orders
 */
export function calculateHourlyData(orders: OrderData[]) {
  const hourlyRevenue = Array.from({ length: 24 }, (_, hour) => ({
    hour: `${hour.toString().padStart(2, '0')}:00`,
    revenue: 0,
    orders: 0
  }))

  // Only count locked or completed orders for revenue
  orders
    .filter(order => order.status === 'locked' || order.status === 'completed')
    .forEach(order => {
      const hour = new Date(order.created_at).getHours()
      hourlyRevenue[hour].revenue += order.total_amount
      hourlyRevenue[hour].orders += 1
    })

  return hourlyRevenue.filter(data => data.revenue > 0 || data.orders > 0)
}

/**
 * Calculate top dishes from orders
 */
export function calculateTopDishes(orders: OrderData[], limit: number = 10) {
  const dishMap = new Map<string, { quantity: number; revenue: number }>()

  orders.forEach(order => {
    if (order.items && Array.isArray(order.items)) {
      order.items.forEach((item: any) => {
        const dishName = item.dish_name || item.name || 'Unknown Dish'
        const quantity = parseInt(item.quantity) || 1
        const price = parseFloat(item.price) || parseFloat(item.total) || 0

        if (dishMap.has(dishName)) {
          const existing = dishMap.get(dishName)!
          dishMap.set(dishName, {
            quantity: existing.quantity + quantity,
            revenue: existing.revenue + (price * quantity)
          })
        } else {
          dishMap.set(dishName, {
            quantity,
            revenue: price * quantity
          })
        }
      })
    }
  })

  return Array.from(dishMap.entries())
    .map(([name, data]) => ({ name, ...data }))
    .sort((a, b) => b.quantity - a.quantity)
    .slice(0, limit)
}

/**
 * Subscribe to real-time order changes
 * Returns unsubscribe function
 */
export function subscribeToOrderChanges(
  restaurantId: string,
  callback: () => void
) {
  const subscription = supabase
    .channel(`restaurant-orders-${restaurantId}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'orders',
        filter: `restaurant_id=eq.${restaurantId}`
      },
      callback
    )
    .subscribe()

  return () => {
    subscription.unsubscribe()
  }
}

/**
 * Format currency consistently across all components
 */
export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR'
  }).format(amount)
}

/**
 * Format date consistently across all components
 */
export function formatDate(date: string | Date): string {
  return new Date(date).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  })
}

/**
 * Format datetime consistently across all components
 */
export function formatDateTime(timestamp: string | Date): string {
  return new Date(timestamp).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}
