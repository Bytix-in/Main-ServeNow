// Hook for managing restaurant tables
import { useState, useEffect, useCallback } from 'react'
import { supabase } from '@/lib/supabase'
import type { RestaurantTable, CreateTableRequest, UpdateTableRequest } from '@/types/table.types'

export function useRestaurantTables(restaurantId: string | null) {
  const [tables, setTables] = useState<RestaurantTable[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Fetch tables
  const fetchTables = useCallback(async () => {
    if (!restaurantId) {
      setTables([])
      setLoading(false)
      return
    }

    try {
      setLoading(true)
      setError(null)

      const response = await fetch(`/api/restaurant/tables?restaurant_id=${restaurantId}`)
      const data = await response.json()

      if (data.success) {
        setTables(data.tables)
      } else {
        setError(data.error || 'Failed to fetch tables')
      }
    } catch (err) {
      setError('Failed to fetch tables')
      console.error('Error fetching tables:', err)
    } finally {
      setLoading(false)
    }
  }, [restaurantId])

  // Create table
  const createTable = async (tableData: CreateTableRequest) => {
    try {
      const response = await fetch('/api/restaurant/tables', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(tableData)
      })

      const data = await response.json()

      if (data.success) {
        await fetchTables() // Refresh list
        return { success: true, table: data.table }
      } else {
        return { success: false, error: data.error }
      }
    } catch (err) {
      console.error('Error creating table:', err)
      return { success: false, error: 'Failed to create table' }
    }
  }

  // Update table
  const updateTable = async (tableId: string, updates: UpdateTableRequest) => {
    try {
      const response = await fetch(`/api/restaurant/tables/${tableId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates)
      })

      const data = await response.json()

      if (data.success) {
        await fetchTables() // Refresh list
        return { success: true, table: data.table }
      } else {
        return { success: false, error: data.error }
      }
    } catch (err) {
      console.error('Error updating table:', err)
      return { success: false, error: 'Failed to update table' }
    }
  }

  // Delete table
  const deleteTable = async (tableId: string) => {
    try {
      const response = await fetch(`/api/restaurant/tables/${tableId}`, {
        method: 'DELETE'
      })

      const data = await response.json()

      if (data.success) {
        await fetchTables() // Refresh list
        return { success: true }
      } else {
        return { success: false, error: data.error }
      }
    } catch (err) {
      console.error('Error deleting table:', err)
      return { success: false, error: 'Failed to delete table' }
    }
  }

  // Toggle table active status
  const toggleTableStatus = async (tableId: string) => {
    try {
      const response = await fetch(`/api/restaurant/tables/${tableId}/toggle`, {
        method: 'PATCH'
      })

      const data = await response.json()

      if (data.success) {
        await fetchTables() // Refresh list
        return { success: true, table: data.table }
      } else {
        return { success: false, error: data.error }
      }
    } catch (err) {
      console.error('Error toggling table:', err)
      return { success: false, error: 'Failed to toggle table status' }
    }
  }

  // Real-time subscription
  useEffect(() => {
    if (!restaurantId) return

    fetchTables()

    // Subscribe to table changes (for table creation, updates, deletion)
    const tablesChannel = supabase
      .channel('restaurant-tables-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'restaurant_tables',
          filter: `restaurant_id=eq.${restaurantId}`
        },
        () => {
          fetchTables()
        }
      )
      .subscribe()

    // Subscribe to order changes (for table status updates when orders are placed/completed)
    const ordersChannel = supabase
      .channel('restaurant-orders-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'orders',
          filter: `restaurant_id=eq.${restaurantId}`
        },
        () => {
          fetchTables()
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(tablesChannel)
      supabase.removeChannel(ordersChannel)
    }
  }, [restaurantId, fetchTables])

  return {
    tables,
    loading,
    error,
    fetchTables,
    createTable,
    updateTable,
    deleteTable,
    toggleTableStatus
  }
}
