'use client'

import { useState } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { useRestaurantTables } from '@/hooks/useRestaurantTables'
import { Plus, Edit2, Trash2, Power, Users, CheckCircle, XCircle, Eye } from 'lucide-react'
import CreateTableModal from '@/components/restaurant/CreateTableModal'
import EditTableModal from '@/components/restaurant/EditTableModal'
import SeatSelectionModal from '@/components/waiter/SeatSelectionModal'
import { RestaurantTable } from '@/types/table.types'

export default function TablesPage() {
  const { user } = useAuth()
  const restaurantId = user?.restaurantId

  const {
    tables,
    loading,
    error,
    createTable,
    updateTable,
    deleteTable,
    toggleTableStatus
  } = useRestaurantTables(restaurantId || null)

  const [showCreateModal, setShowCreateModal] = useState(false)
  const [editingTable, setEditingTable] = useState<RestaurantTable | null>(null)
  const [viewingSeatsTable, setViewingSeatsTable] = useState<RestaurantTable | null>(null)
  const [deletingTableId, setDeletingTableId] = useState<string | null>(null)

  const handleDelete = async (tableId: string) => {
    if (!confirm('Are you sure you want to delete this table?')) return
    
    setDeletingTableId(tableId)
    try {
      await deleteTable(tableId)
    } finally {
      setDeletingTableId(null)
    }
  }

  const availableTables = tables.filter(t => t.status === 'AVAILABLE' && t.is_active)
  const reservedTables = tables.filter(t => ['RESERVED', 'PARTIALLY_OCCUPIED', 'FULLY_OCCUPIED'].includes(t.status))
  const inactiveTables = tables.filter(t => !t.is_active)

  // Show loading while data is being fetched
  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading tables...</p>
        </div>
      </div>
    )
  }

  // Show error if no restaurant ID
  if (!restaurantId) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <p className="text-red-600">Unable to load restaurant information</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Table Management</h1>
          <p className="text-gray-600 mt-1">Manage your restaurant tables and availability</p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
        >
          <Plus className="w-5 h-5" />
          Add Table
        </button>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-red-600">{error}</p>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total Tables</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">{tables.length}</p>
            </div>
            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
              <Users className="w-6 h-6 text-blue-600" />
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Available</p>
              <p className="text-2xl font-bold text-green-600 mt-1">{availableTables.length}</p>
            </div>
            <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
              <CheckCircle className="w-6 h-6 text-green-600" />
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Reserved</p>
              <p className="text-2xl font-bold text-orange-600 mt-1">{reservedTables.length}</p>
            </div>
            <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
              <Users className="w-6 h-6 text-orange-600" />
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Inactive</p>
              <p className="text-2xl font-bold text-gray-600 mt-1">{inactiveTables.length}</p>
            </div>
            <div className="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center">
              <XCircle className="w-6 h-6 text-gray-600" />
            </div>
          </div>
        </div>
      </div>

      {/* Tables Grid */}
      {tables.length === 0 ? (
        <div className="bg-white rounded-lg shadow-sm border p-12 text-center">
          <Users className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 mb-2">No tables yet</h3>
          <p className="text-gray-600 mb-6">Create your first table to start managing reservations</p>
          <button
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
          >
            <Plus className="w-5 h-5" />
            Add First Table
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {tables.map((table) => (
            <div
              key={table.id}
              className={`rounded-lg shadow-sm border p-6 transition ${
                table.status === 'AVAILABLE' && table.is_active
                  ? 'bg-green-100 border-green-300'
                  : table.status === 'PARTIALLY_OCCUPIED'
                  ? 'bg-yellow-50 border-yellow-200'
                  : table.status === 'FULLY_OCCUPIED'
                  ? 'bg-red-50 border-red-200'
                  : table.status === 'RESERVED'
                  ? 'bg-orange-50 border-orange-200'
                  : 'bg-gray-50 border-gray-200 opacity-60'
              }`}
            >
              {/* Status Badge */}
              <div className="flex items-center justify-between mb-4">
                <span
                  className={`px-3 py-1 rounded-full text-xs font-medium ${
                    table.status === 'AVAILABLE' && table.is_active
                      ? 'bg-green-100 text-green-700'
                      : table.status === 'PARTIALLY_OCCUPIED'
                      ? 'bg-yellow-100 text-yellow-700'
                      : table.status === 'FULLY_OCCUPIED'
                      ? 'bg-red-100 text-red-700'
                      : table.status === 'RESERVED'
                      ? 'bg-orange-100 text-orange-700'
                      : 'bg-gray-100 text-gray-700'
                  }`}
                >
                  {!table.is_active 
                    ? 'Inactive' 
                    : table.status === 'AVAILABLE' 
                    ? 'Available' 
                    : table.status === 'PARTIALLY_OCCUPIED'
                    ? 'Partially Occupied'
                    : table.status === 'FULLY_OCCUPIED'
                    ? 'Fully Occupied'
                    : 'Reserved'}
                </span>
                <button
                  onClick={() => toggleTableStatus(table.id)}
                  className={`p-1 rounded-lg transition ${
                    table.is_active
                      ? 'text-green-600 hover:bg-green-50'
                      : 'text-gray-400 hover:bg-gray-50'
                  }`}
                  title={table.is_active ? 'Deactivate' : 'Activate'}
                >
                  <Power className="w-4 h-4" />
                </button>
              </div>

              {/* Table Info */}
              <div className="mb-4">
                <h3 className={`text-xl font-bold mb-1 ${
                  table.status === 'AVAILABLE' && table.is_active
                    ? 'text-green-800'
                    : table.status === 'RESERVED' || table.status === 'PARTIALLY_OCCUPIED'
                    ? 'text-orange-900'
                    : table.status === 'FULLY_OCCUPIED'
                    ? 'text-red-900'
                    : 'text-gray-900'
                }`}>
                  Table {table.table_number}
                </h3>
                <div className={`flex items-center gap-2 text-sm ${
                  table.status === 'AVAILABLE' && table.is_active
                    ? 'text-green-800'
                    : table.status === 'RESERVED' || table.status === 'PARTIALLY_OCCUPIED'
                    ? 'text-orange-700'
                    : table.status === 'FULLY_OCCUPIED'
                    ? 'text-red-700'
                    : 'text-gray-600'
                }`}>
                  <Users className="w-4 h-4" />
                  <span>{table.seating_capacity} seats</span>
                </div>
                {/* Show available seats if seat-level data exists */}
                {(table.available_seats !== undefined || table.reserved_seats !== undefined) && (
                  <div className="mt-2 flex items-center gap-2 text-xs">
                    <span className="px-2 py-1 bg-green-100 text-green-700 rounded">
                      {table.available_seats || 0} available
                    </span>
                    {(table.reserved_seats || 0) > 0 && (
                      <span className="px-2 py-1 bg-orange-100 text-orange-700 rounded">
                        {table.reserved_seats} reserved
                      </span>
                    )}
                  </div>
                )}
              </div>
              {/* Reserved Info */}
              {table.status === 'RESERVED' && table.current_order_id && (
                <div className="mb-4 p-3 bg-orange-100 rounded-lg border border-orange-200">
                  <p className="text-xs text-orange-800 font-medium">Currently Reserved</p>
                  <p className="text-xs text-orange-700 mt-1 font-mono">
                    Order: #{table.order?.unique_order_id || table.current_order_id.slice(0, 8)}
                  </p>
                </div>
              )}

              {/* Actions */}
              <div className="grid grid-cols-3 gap-2">
                <button
                  onClick={() => setViewingSeatsTable(table)}
                  className="flex items-center justify-center gap-1 px-2 py-2 border border-blue-300 text-blue-700 bg-white hover:bg-blue-50 rounded-lg transition text-sm"
                  title="View Seat Map"
                >
                  <Eye className="w-4 h-4" />
                  <span className="hidden sm:inline">Seats</span>
                </button>
                <button
                  onClick={() => setEditingTable(table)}
                  className="flex items-center justify-center gap-1 px-2 py-2 border border-green-300 text-green-700 bg-white hover:bg-green-50 rounded-lg transition text-sm"
                  title="Edit Table"
                >
                  <Edit2 className="w-4 h-4" />
                  <span className="hidden sm:inline">Edit</span>
                </button>
                <button
                  onClick={() => handleDelete(table.id)}
                  disabled={table.status === 'RESERVED' || deletingTableId === table.id}
                  className="flex items-center justify-center gap-1 px-2 py-2 border border-red-300 text-red-600 bg-white hover:bg-red-50 rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                  title="Delete Table"
                >
                  <Trash2 className="w-4 h-4" />
                  <span className="hidden sm:inline">{deletingTableId === table.id ? 'Del...' : 'Delete'}</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modals */}
      {showCreateModal && (
        <CreateTableModal
          restaurantId={restaurantId!}
          onClose={() => setShowCreateModal(false)}
          onCreate={createTable}
        />
      )}

      {editingTable && (
        <EditTableModal
          table={editingTable}
          onClose={() => setEditingTable(null)}
          onUpdate={updateTable}
        />
      )}

      {viewingSeatsTable && (
        <SeatSelectionModal
          tableId={viewingSeatsTable.id}
          tableNumber={viewingSeatsTable.table_number}
          restaurantId={restaurantId!}
          onClose={() => setViewingSeatsTable(null)}
          onConfirm={() => setViewingSeatsTable(null)}
          minSeats={0}
        />
      )}
    </div>
  )
}
