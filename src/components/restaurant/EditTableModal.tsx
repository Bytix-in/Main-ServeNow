'use client'

import { useState } from 'react'
import { X } from 'lucide-react'
import { RestaurantTable, UpdateTableRequest } from '@/types/table.types'

interface EditTableModalProps {
  table: RestaurantTable
  onClose: () => void
  onUpdate: (tableId: string, data: UpdateTableRequest) => Promise<{ success: boolean; error?: string }>
}

export default function EditTableModal({
  table,
  onClose,
  onUpdate
}: EditTableModalProps) {
  const [tableNumber, setTableNumber] = useState(table.table_number)
  const [seatingCapacity, setSeatingCapacity] = useState(table.seating_capacity.toString())
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    const capacity = parseInt(seatingCapacity)
    if (isNaN(capacity) || capacity < 1 || capacity > 50) {
      setError('Seating capacity must be between 1 and 50')
      return
    }

    setIsSubmitting(true)
    try {
      const result = await onUpdate(table.id, {
        table_number: tableNumber,
        seating_capacity: capacity
      })
      
      if (result.success) {
        onClose()
      } else {
        setError(result.error || 'Failed to update table')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update table')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg max-w-md w-full">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b">
          <h2 className="text-xl font-bold text-gray-900">Edit Table</h2>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-sm text-red-600">{error}</p>
            </div>
          )}

          {table.status === 'reserved' && (
            <div className="p-3 bg-orange-50 border border-orange-200 rounded-lg">
              <p className="text-sm text-orange-700">
                This table is currently reserved. You can still edit its details.
              </p>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Table Number *
            </label>
            <input
              type="text"
              value={tableNumber}
              onChange={(e) => setTableNumber(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
              placeholder="e.g., 1, A1, VIP-1"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Seating Capacity *
            </label>
            <input
              type="number"
              value={seatingCapacity}
              onChange={(e) => setSeatingCapacity(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
              placeholder="e.g., 4"
              min="1"
              max="50"
              required
            />
            <p className="text-xs text-gray-500 mt-1">
              Number of people this table can accommodate (1-50)
            </p>
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmitting ? 'Updating...' : 'Update Table'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
