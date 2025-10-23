'use client'

import { useEffect, useState, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Bell, X, ShoppingBag, DollarSign, Clock } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/contexts/AuthContext'

interface Order {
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
  created_at: string
}

interface NotificationItem {
  id: string
  order: Order
  type: 'new_order'
  timestamp: Date
}

export default function GlobalOrderNotifications() {
  const { user } = useAuth()
  const [notifications, setNotifications] = useState<NotificationItem[]>([])
  const [soundEnabled, setSoundEnabled] = useState(true)

  // Play notification sound
  const playNotificationSound = useCallback(() => {
    if (!soundEnabled) return
    
    try {
      // Create a simple beep sound using Web Audio API
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)()
      const oscillator = audioContext.createOscillator()
      const gainNode = audioContext.createGain()
      
      oscillator.connect(gainNode)
      gainNode.connect(audioContext.destination)
      
      oscillator.frequency.value = 800
      oscillator.type = 'sine'
      
      gainNode.gain.setValueAtTime(0.3, audioContext.currentTime)
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5)
      
      oscillator.start(audioContext.currentTime)
      oscillator.stop(audioContext.currentTime + 0.5)
    } catch (error) {
      console.error('Error playing notification sound:', error)
    }
  }, [soundEnabled])

  // Show browser notification
  const showBrowserNotification = useCallback((order: Order) => {
    if ('Notification' in window && Notification.permission === 'granted') {
      const title = '🔔 New Order Received!'
      const body = `Order #${order.unique_order_id || order.id.slice(-8)} from ${order.customer_name}\nTable: ${order.table_number || 'N/A'}\nAmount: ₹${order.total_amount}`

      const notification = new Notification(title, {
        body,
        icon: '/logo-black.png',
        badge: '/logo-black.png',
        tag: order.id,
        requireInteraction: true,
        vibrate: [200, 100, 200]
      })

      notification.onclick = () => {
        window.focus()
        notification.close()
      }
    }
  }, [])

  // Add notification to the list
  const addNotification = useCallback((order: Order) => {
    const newNotification: NotificationItem = {
      id: `${order.id}-new_order-${Date.now()}`,
      order,
      type: 'new_order',
      timestamp: new Date()
    }

    setNotifications(prev => [newNotification, ...prev].slice(0, 5)) // Keep only last 5
    playNotificationSound()
    showBrowserNotification(order)

    // Auto-remove after 10 seconds
    setTimeout(() => {
      removeNotification(newNotification.id)
    }, 10000)
  }, [playNotificationSound, showBrowserNotification])

  // Remove notification
  const removeNotification = useCallback((id: string) => {
    setNotifications(prev => prev.filter(n => n.id !== id))
  }, [])

  // Request notification permission on mount
  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission()
    }
  }, [])

  // Set up real-time subscription for new orders only
  useEffect(() => {
    if (!user?.restaurantId) return

    const subscription = supabase
      .channel(`global-notifications-${user.restaurantId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT', // Only listen for new orders
          schema: 'public',
          table: 'orders',
          filter: `restaurant_id=eq.${user.restaurantId}`
        },
        (payload) => {
          const newOrder = payload.new as Order
          addNotification(newOrder)
        }
      )
      .subscribe()

    return () => {
      subscription.unsubscribe()
    }
  }, [user?.restaurantId, addNotification])

  // Format currency
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR'
    }).format(amount)
  }

  return (
    <>
      {/* Sound Toggle Button - Fixed position */}
      <button
        onClick={() => setSoundEnabled(!soundEnabled)}
        className="fixed bottom-4 right-4 z-50 p-3 bg-white rounded-full shadow-lg border border-gray-200 hover:bg-gray-50 transition"
        title={soundEnabled ? 'Mute notifications' : 'Unmute notifications'}
      >
        {soundEnabled ? (
          <Bell className="w-5 h-5 text-blue-600" />
        ) : (
          <Bell className="w-5 h-5 text-gray-400" />
        )}
      </button>

      {/* Notifications Container - Fixed position */}
      <div className="fixed top-4 right-4 z-50 space-y-3 max-w-sm w-full pointer-events-none">
        <AnimatePresence>
          {notifications.map((notification) => (
            <motion.div
              key={notification.id}
              initial={{ opacity: 0, x: 100, scale: 0.8 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 100, scale: 0.8 }}
              transition={{ type: 'spring', stiffness: 300, damping: 30 }}
              className="pointer-events-auto"
            >
              <div className="bg-white rounded-2xl shadow-2xl border-2 border-gray-200 p-4">
                <div className="flex items-start gap-3">
                  {/* Icon */}
                  <div className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 bg-blue-100">
                    <ShoppingBag className="w-5 h-5 text-blue-600" />
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <h3 className="font-bold text-sm text-gray-900">
                        🔔 New Order!
                      </h3>
                      <button
                        onClick={() => removeNotification(notification.id)}
                        className="text-gray-400 hover:text-gray-600 transition"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="space-y-1 text-xs text-gray-600">
                      <p className="font-medium text-gray-900">
                        Order #{notification.order.unique_order_id || notification.order.id.slice(-8)}
                      </p>
                      <p>
                        <span className="font-medium">Customer:</span> {notification.order.customer_name}
                      </p>
                      {notification.order.table_number && (
                        <p>
                          <span className="font-medium">Table:</span> {notification.order.table_number}
                        </p>
                      )}
                      <p className="font-bold text-gray-900">
                        {formatCurrency(notification.order.total_amount)}
                      </p>
                    </div>

                    {/* Timestamp */}
                    <div className="flex items-center gap-1 mt-2 text-xs text-gray-400">
                      <Clock className="w-3 h-3" />
                      <span>{notification.timestamp.toLocaleTimeString()}</span>
                    </div>
                  </div>
                </div>

                {/* Progress bar for auto-dismiss */}
                <motion.div
                  className="h-1 rounded-full mt-3 bg-blue-500"
                  initial={{ width: '100%' }}
                  animate={{ width: '0%' }}
                  transition={{ duration: 10, ease: 'linear' }}
                />
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </>
  )
}
