'use client'

import { useState, useEffect } from 'react'
import { useWaiterAuth } from '@/contexts/WaiterAuthContext'
import { WaiterCreateOrderRequest } from '@/types/waiter.types'
import { supabase } from '@/lib/supabase'

interface Order {
  id: string
  unique_order_id: string
  customer_name: string
  customer_phone: string
  table_number: string
  items: any[]
  total_amount: number
  status: string
  payment_status: string
  created_at: string
  is_locked?: boolean
  locked_at?: string | null
  locked_by?: string | null
}

export function useWaiterOrders() {
  const { sessionToken, waiter } = useWaiterAuth()
  const [orders, setOrders] = useState<Order[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0
  })
  const [currentFilters, setCurrentFilters] = useState<{
    status?: string
    date?: string
    page?: number
  }>({})

  const fetchOrders = async (filters?: {
    status?: string
    date?: string
    page?: number
  }) => {
    if (!sessionToken || !waiter) return

    try {
      setIsLoading(true)
      setError(null)

      // Store current filters for real-time refresh
      if (filters) {
        setCurrentFilters(filters)
      }

      const params = new URLSearchParams({
        waiter_id: waiter.id,
        page: (filters?.page || pagination.page).toString(),
        limit: pagination.limit.toString()
      })

      if (filters?.status) {
        params.append('status', filters.status)
      }

      if (filters?.date) {
        params.append('date', filters.date)
      }

      const response = await fetch(`/api/waiter/orders?${params}`, {
        headers: {
          Authorization: `Bearer ${sessionToken}`
        }
      })

      const data = await response.json()

      if (!data.success) {
        throw new Error(data.error || 'Failed to fetch orders')
      }

      setOrders(data.orders)
      setPagination(data.pagination)
    } catch (err) {
      console.error('Orders fetch error:', err)
      setError(err instanceof Error ? err.message : 'Failed to fetch orders')
    } finally {
      setIsLoading(false)
    }
  }

  const createOrder = async (orderData: WaiterCreateOrderRequest) => {
    if (!sessionToken) {
      throw new Error('Not authenticated')
    }

    try {
      const response = await fetch('/api/waiter/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${sessionToken}`
        },
        body: JSON.stringify(orderData)
      })

      const data = await response.json()

      if (!data.success) {
        throw new Error(data.error || 'Failed to create order')
      }

      // Refresh orders list
      await fetchOrders()

      return data.order
    } catch (err) {
      console.error('Create order error:', err)
      throw err
    }
  }

  const getOrderDetails = async (orderId: string) => {
    if (!sessionToken) {
      throw new Error('Not authenticated')
    }

    try {
      const response = await fetch(`/api/waiter/orders/${orderId}`, {
        headers: {
          Authorization: `Bearer ${sessionToken}`
        }
      })

      const data = await response.json()

      if (!data.success) {
        throw new Error(data.error || 'Failed to fetch order details')
      }

      return data.order
    } catch (err) {
      console.error('Order details error:', err)
      throw err
    }
  }

  const markPayment = async (
    orderId: string,
    paymentData: {
      payment_method: 'cash' | 'upi' | 'card'
      amount: number
      notes?: string
    }
  ) => {
    if (!sessionToken || !waiter) {
      throw new Error('Not authenticated')
    }

    try {
      const response = await fetch(`/api/waiter/orders/${orderId}/payment`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${sessionToken}`
        },
        body: JSON.stringify({
          waiter_id: waiter.id,
          payment_status: 'completed',
          ...paymentData
        })
      })

      const data = await response.json()

      if (!data.success) {
        throw new Error(data.error || 'Failed to mark payment')
      }

      // Refresh orders list
      await fetchOrders()

      return data
    } catch (err) {
      console.error('Mark payment error:', err)
      throw err
    }
  }

  // Set up real-time subscription for order updates
  useEffect(() => {
    if (!waiter?.id) return

    // Subscribe to changes in orders table for this waiter
    const channel = supabase
      .channel('waiter-orders-changes')
      .on(
        'postgres_changes',
        {
          event: '*', // Listen to all events (INSERT, UPDATE, DELETE)
          schema: 'public',
          table: 'orders',
          filter: `waiter_id=eq.${waiter.id}`
        },
        (payload) => {
          console.log('Order change detected:', payload)
          
          // Refresh orders with current filters when any change occurs
          fetchOrders(currentFilters)
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [waiter?.id, currentFilters])

  return {
    orders,
    isLoading,
    error,
    pagination,
    fetchOrders,
    createOrder,
    getOrderDetails,
    markPayment
  }
}
