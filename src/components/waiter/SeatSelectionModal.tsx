'use client'

import { useState, useEffect } from 'react'
import { X, Loader2, AlertCircle } from 'lucide-react'
import SeatMapVisualization from '../restaurant/SeatMapVisualization'
import type { TableSeat, SeatAvailabilityInfo } from '@/types/seat.types'

interface SeatSelectionModalProps {
  tableId: string
  tableNumber: string
  restaurantId: string
  onClose: () => void
  onConfirm: (selectedSeatIds: string[]) => void
  minSeats?: number
}

export default function SeatSelectionModal({
  tableId,
  tableNumber,
  restaurantId,
  onClose,
  onConfirm,
  minSeats = 1
}: SeatSelectionModalProps) {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [seatInfo, setSeatInfo] = useState<SeatAvailabilityInfo | null>(null)
  const [selectedSeats, setSelectedSeats] = useState<string[]>([])

  useEffect(() => {
    fetchSeatMap()
  }, [tableId])

  const fetchSeatMap = async () => {
    try {
      setLoading(true)
      setError(null)

      const response = await fetch(
        `/api/restaurant/tables/${tableId}/seats?seats_required=${minSeats}`
      )
      const data = await response.json()

      if (data.success) {
        setSeatInfo(data.availability)
      } else {
        setError(data.error || 'Failed to load seat map')
      }
    } catch (err) {
      setError('Failed to load seat map')
      console.error('Error fetching seat map:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleSeatClick = (seat: TableSeat) => {
    if (seat.status !== 'AVAILABLE') return

    setSelectedSeats(prev => {
      if (prev.includes(seat.id)) {
        return prev.filter(id => id !== seat.id)
      } else {
        return [...prev, seat.id]
      }
    })
  }

  const handleConfirm = () => {
    if (selectedSeats.length < minSeats) {
      setError(`Please select at least ${minSeats} seat(s)`)
      return
    }
    onConfirm(selectedSeats)
  }

  const handleAutoSelect = () => {
    if (!seatInfo) return

    const availableSeats = seatInfo.seats
      .filter(s => s.status === 'AVAILABLE')
      .slice(0, minSeats)
      .map(s => s.seat_id)

    setSelectedSeats(availableSeats)
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-white border-b p-6 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-gray-900">Select Seats</h2>
            <p className="text-sm text-gray-600 mt-1">
              Choose {minSeats} or more seat(s) for this order
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
            </div>
          ) : error ? (
            <div className="flex items-center gap-3 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
              <AlertCircle className="w-5 h-5 flex-shrink-0" />
              <p>{error}</p>
            </div>
          ) : seatInfo ? (
            <div className="space-y-6">
              {/* Selection Summary */}
              <div className="flex items-center justify-between p-4 bg-blue-50 border border-blue-200 rounded-lg">
                <div>
                  <p className="text-sm font-medium text-blue-900">
                    {selectedSeats.length} seat(s) selected
                  </p>
                  <p className="text-xs text-blue-700 mt-1">
                    {selectedSeats.length < minSeats
                      ? `Select ${minSeats - selectedSeats.length} more seat(s)`
                      : 'Ready to confirm'}
                  </p>
                </div>
                {seatInfo.available_seats >= minSeats && (
                  <button
                    onClick={handleAutoSelect}
                    className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
                  >
                    Auto-select {minSeats} seat(s)
                  </button>
                )}
              </div>

              {/* Seat Map */}
              {seatInfo.seats.length > 0 ? (
                <SeatMapVisualization
                  seats={seatInfo.seats.map(s => ({
                    id: s.seat_id,
                    table_id: tableId,
                    seat_number: s.seat_number,
                    status: s.status,
                    current_order_id: s.order_id,
                    reserved_at: null,
                    created_at: '',
                    updated_at: ''
                  }))}
                  tableNumber={tableNumber}
                  onSeatClick={handleSeatClick}
                  selectedSeats={selectedSeats}
                  showOrderInfo={true}
                />
              ) : (
                <div className="text-center py-8 text-gray-500">
                  No seats available for this table
                </div>
              )}
            </div>
          ) : null}
        </div>

        {/* Footer */}
        <div className="sticky bottom-0 bg-gray-50 border-t p-6 flex items-center justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition"
          >
            Cancel
          </button>
          <button
            onClick={handleConfirm}
            disabled={selectedSeats.length < minSeats}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Confirm Selection ({selectedSeats.length})
          </button>
        </div>
      </div>
    </div>
  )
}
