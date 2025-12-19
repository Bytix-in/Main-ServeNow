'use client'

import { TableSeat } from '@/types/seat.types'
import { Users, CheckCircle, XCircle } from 'lucide-react'

interface SeatMapVisualizationProps {
  seats: TableSeat[]
  tableNumber: string
  onSeatClick?: (seat: TableSeat) => void
  selectedSeats?: string[]
  showOrderInfo?: boolean
}

export default function SeatMapVisualization({
  seats,
  tableNumber,
  onSeatClick,
  selectedSeats = [],
  showOrderInfo = false
}: SeatMapVisualizationProps) {
  const availableSeats = seats.filter(s => s.status === 'AVAILABLE')
  const reservedSeats = seats.filter(s => s.status === 'RESERVED')

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900">
          Table {tableNumber} - Seat Map
        </h3>
        <div className="flex items-center gap-4 text-sm">
          <div className="flex items-center gap-1">
            <div className="w-3 h-3 bg-green-500 rounded-full"></div>
            <span className="text-gray-600">{availableSeats.length} Available</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-3 h-3 bg-red-500 rounded-full"></div>
            <span className="text-gray-600">{reservedSeats.length} Reserved</span>
          </div>
        </div>
      </div>

      {/* Seat Grid */}
      <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-3">
        {seats.map((seat) => {
          const isSelected = selectedSeats.includes(seat.id)
          const isAvailable = seat.status === 'AVAILABLE'
          const isReserved = seat.status === 'RESERVED'
          const isClickable = onSeatClick && isAvailable

          return (
            <button
              key={seat.id}
              onClick={() => isClickable && onSeatClick(seat)}
              disabled={!isClickable}
              className={`
                relative aspect-square rounded-lg border-2 transition-all
                flex flex-col items-center justify-center p-2
                ${isAvailable && !isSelected
                  ? 'bg-green-50 border-green-300 hover:bg-green-100 hover:border-green-400 cursor-pointer'
                  : isSelected
                  ? 'bg-blue-100 border-blue-500 ring-2 ring-blue-300'
                  : isReserved
                  ? 'bg-red-50 border-red-300 cursor-not-allowed opacity-75'
                  : 'bg-gray-50 border-gray-300 cursor-not-allowed'
                }
              `}
              title={
                isReserved
                  ? `Seat ${seat.seat_number} - Reserved`
                  : `Seat ${seat.seat_number} - Available`
              }
            >
              {/* Seat Number */}
              <div className={`text-lg font-bold ${
                isAvailable && !isSelected
                  ? 'text-green-700'
                  : isSelected
                  ? 'text-blue-700'
                  : 'text-red-700'
              }`}>
                {seat.seat_number}
              </div>

              {/* Status Icon */}
              <div className="mt-1">
                {isSelected ? (
                  <CheckCircle className="w-4 h-4 text-blue-600" />
                ) : isAvailable ? (
                  <Users className="w-4 h-4 text-green-600" />
                ) : (
                  <XCircle className="w-4 h-4 text-red-600" />
                )}
              </div>

              {/* Order Info Badge (if reserved and showOrderInfo) */}
              {isReserved && showOrderInfo && seat.current_order_id && (
                <div className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 rounded-full flex items-center justify-center">
                  <span className="text-xs text-white font-bold">!</span>
                </div>
              )}
            </button>
          )
        })}
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-4 text-xs text-gray-600 pt-2 border-t">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-green-50 border-2 border-green-300 rounded flex items-center justify-center">
            <Users className="w-4 h-4 text-green-600" />
          </div>
          <span>Available - Click to select</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-blue-100 border-2 border-blue-500 rounded flex items-center justify-center">
            <CheckCircle className="w-4 h-4 text-blue-600" />
          </div>
          <span>Selected</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-red-50 border-2 border-red-300 rounded flex items-center justify-center">
            <XCircle className="w-4 h-4 text-red-600" />
          </div>
          <span>Reserved - Not available</span>
        </div>
      </div>
    </div>
  )
}
