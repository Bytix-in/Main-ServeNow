// Hook for managing table seats
import { useState, useEffect, useCallback } from 'react'
import { supabase } from '@/lib/supabase'
import type { TableSeat, SeatAvailabilityInfo } from '@/types/seat.types'

export function useTableSeats(tableId: string | null) {
  const [seats, setSeats] = useState<TableSeat[]>([])
  const [availability, setAvailability] = useState<SeatAvailabilityInfo | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchSeats = useCallback(async () => {
    if (!tableId) {
      setSeats([])
      setAvailability(null)
      setLoading(false)
      return
    }

    try {
      setLoading(true)
      setError(null)

      const response = await fetch(`/api/restaurant/tables/${tableId}/seats`)
      const data = await response.json()

      if (data.success) {
        setAvailability(data.availability)
        // Convert availability seats to TableSeat format
        const tableSeatsList: TableSeat[] = data.availability.seats.map((s: any) => ({
          id: s.seat_id,
          table_id: tableId,
          seat_number: s.seat_number,
          status: s.status,
          current_order_id: s.order_id,
          reserved_at: null,
          created_at: '',
          updated_at: ''
        }))
        setSeats(tableSeatsList)
      } else {
        setError(data.error || 'Failed to fetch seats')
      }
    } catch (err) {
      setError('Failed to fetch seats')
      console.error('Error fetching seats:', err)
    } finally {
      setLoading(false)
    }
  }, [tableId])

  // Real-time subscription
  useEffect(() => {
    if (!tableId) return

    fetchSeats()

    // Subscribe to seat changes for this table
    const channel = supabase
      .channel(`table-seats-${tableId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'table_seats',
          filter: `table_id=eq.${tableId}`
        },
        () => {
          fetchSeats()
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [tableId, fetchSeats])

  return {
    seats,
    availability,
    loading,
    error,
    refreshSeats: fetchSeats
  }
}
