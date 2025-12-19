// Hook for getting available tables (for waiter order creation)
import { useState, useEffect, useCallback } from 'react'
import { supabase } from '@/lib/supabase'
import type { RestaurantTable } from '@/types/table.types'

export function useAvailableTables(restaurantId: string | null) {
  const [availableTables, setAvailableTables] = useState<RestaurantTable[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Fetch available tables
  const fetchAvailableTables = useCallback(async () => {
    if (!restaurantId) {
      setAvailableTables([])
      setLoading(false)
      return
    }

    try {
      setLoading(true)
      setError(null)

      const response = await fetch(`/api/restaurant/tables/available?restaurant_id=${restaurantId}`)
      const data = await response.json()

      if (data.success) {
        setAvailableTables(data.tables)
      } else {
        setError(data.error || 'Failed to fetch available tables')
      }
    } catch (err) {
      setError('Failed to fetch available tables')
      console.error('Error fetching available tables:', err)
    } finally {
      setLoading(false)
    }
  }, [restaurantId])

  // Real-time subscription for table changes
  useEffect(() => {
    if (!restaurantId) return

    fetchAvailableTables()

    // Subscribe to table changes (for table creation, updates, deletion)
    const tablesChannel = supabase
      .channel('available-tables-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'restaurant_tables',
          filter: `restaurant_id=eq.${restaurantId}`
        },
        () => {
          fetchAvailableTables()
        }
      )
      .subscribe()

    // Subscribe to order changes (for table availability when orders are placed/completed)
    const ordersChannel = supabase
      .channel('available-orders-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'orders',
          filter: `restaurant_id=eq.${restaurantId}`
        },
        () => {
          fetchAvailableTables()
        }
      )
      .subscribe()

    // Subscribe to seat changes (for real-time seat reservations/releases)
    const seatsChannel = supabase
      .channel('table-seats-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'table_seats'
        },
        () => {
          fetchAvailableTables()
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(tablesChannel)
      supabase.removeChannel(ordersChannel)
      supabase.removeChannel(seatsChannel)
    }
  }, [restaurantId, fetchAvailableTables])

  return {
    availableTables,
    loading,
    error,
    refreshTables: fetchAvailableTables
  }
}
