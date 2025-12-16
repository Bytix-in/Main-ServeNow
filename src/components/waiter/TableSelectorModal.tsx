'use client'

import { X, Users, CheckCircle } from 'lucide-react'
import { RestaurantTable } from '@/types/table.types'

interface TableSelectorModalProps {
  tables: RestaurantTable[]
  selectedTableId: string | null
  onSelect: (table: RestaurantTable) => void
  onClose: () => void
  loading?: boolean
}

export default function TableSelectorModal({
  tables,
  selectedTableId,
  onSelect,
  onClose,
  loading = false
}: TableSelectorModalProps) {
  const availableTables = tables.filter(t => t.status === 'available' && t.is_active)

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b">
          <div>
            <h2 className="text-xl font-bold text-gray-900">Select Table</h2>
            <p className="text-sm text-gray-600 mt-1">
              Choose an available table for this order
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
        <div className="flex-1 overflow-y-auto p-6">
          {loading ? (
            <div className="flex items-center justify-center h-64">
              <div className="text-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
                <p className="mt-4 text-gray-600">Loading tables...</p>
              </div>
            </div>
          ) : availableTables.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-64 text-center">
              <Users className="w-16 h-16 text-gray-400 mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                No Available Tables
              </h3>
              <p className="text-gray-600">
                All tables are currently reserved. Please wait for a table to become available.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {availableTables.map((table) => (
                <button
                  key={table.id}
                  onClick={() => onSelect(table)}
                  className={`relative p-6 rounded-lg border-2 transition hover:shadow-lg ${
                    selectedTableId === table.id
                      ? 'border-blue-600 bg-blue-50'
                      : 'border-gray-200 hover:border-blue-300'
                  }`}
                >
                  {/* Selected Indicator */}
                  {selectedTableId === table.id && (
                    <div className="absolute top-2 right-2">
                      <CheckCircle className="w-5 h-5 text-blue-600" />
                    </div>
                  )}

                  {/* Table Number */}
                  <div className="text-center mb-3">
                    <div className="text-2xl font-bold text-gray-900 mb-1">
                      {table.table_number}
                    </div>
                    <div className="text-xs text-gray-500">Table</div>
                  </div>

                  {/* Seating Capacity */}
                  <div className="flex items-center justify-center gap-1 text-sm text-gray-600">
                    <Users className="w-4 h-4" />
                    <span>{table.seating_capacity}</span>
                  </div>

                  {/* Available Badge */}
                  <div className="mt-3">
                    <span className="inline-block px-2 py-1 bg-green-100 text-green-700 text-xs font-medium rounded-full">
                      Available
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-6 border-t bg-gray-50">
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-600">
              {availableTables.length} table{availableTables.length !== 1 ? 's' : ''} available
            </p>
            <button
              onClick={onClose}
              className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-white transition"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
