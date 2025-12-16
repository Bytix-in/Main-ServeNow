'use client'

import { useState } from 'react'
import { useWaiterAuth } from '@/contexts/WaiterAuthContext'
import { useWaiterOrders } from '@/hooks/useWaiterOrders'
import { useAvailableTables } from '@/hooks/useAvailableTables'

interface CartItem {
  dish_id: string
  dish_name: string
  quantity: number
  price: number
  quantity_option_id?: string
}

interface CartSheetProps {
  cart: CartItem[]
  onClose: () => void
  onUpdateItem: (index: number, quantity: number) => void
  onRemoveItem: (index: number) => void
  onClearCart: () => void
}

export default function CartSheet({
  cart,
  onClose,
  onUpdateItem,
  onRemoveItem,
  onClearCart
}: CartSheetProps) {
  const { waiter } = useWaiterAuth()
  const { createOrder } = useWaiterOrders()
  const { availableTables, loading: tablesLoading } = useAvailableTables(waiter?.restaurant_id || '')
  
  const [customerName, setCustomerName] = useState('')
  const [customerPhone, setCustomerPhone] = useState('')
  const [selectedTableId, setSelectedTableId] = useState('')
  const [notes, setNotes] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')

  const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0)
  const total = subtotal

  const selectedTable = availableTables.find(t => t.id === selectedTableId)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (!selectedTable) {
      setError('Please select a table')
      return
    }

    setIsSubmitting(true)

    try {
      if (!waiter) {
        throw new Error('Not authenticated')
      }

      await createOrder({
        waiter_id: waiter.id,
        restaurant_id: waiter.restaurant_id,
        customer_name: customerName,
        customer_phone: customerPhone,
        table_number: selectedTable.table_number,
        table_id: selectedTable.id,
        customer_note: notes,
        items: cart,
        total_amount: total
      })

      // Success - clear cart and close
      onClearCart()
      setSelectedTableId('')
      onClose()
      
      // Show success message
      alert('Order placed successfully!')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to place order')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-end sm:items-center sm:justify-center">
      <div className="bg-white w-full sm:max-w-2xl sm:rounded-t-2xl rounded-t-2xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-200">
          <h2 className="text-xl font-bold text-gray-900">Review Order</h2>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-6">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-sm text-red-600">{error}</p>
            </div>
          )}

          {/* Cart Items */}
          <div className="space-y-3">
            <h3 className="font-semibold text-gray-900">Order Items</h3>
            {cart.map((item, index) => (
              <div key={index} className="flex items-center gap-3 bg-gray-50 rounded-lg p-3">
                <div className="flex-1">
                  <p className="font-medium text-gray-900">{item.dish_name}</p>
                  <p className="text-sm text-gray-600">₹{item.price} each</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => onUpdateItem(index, item.quantity - 1)}
                    className="w-8 h-8 rounded-full bg-white border border-gray-300 flex items-center justify-center hover:bg-gray-100"
                  >
                    -
                  </button>
                  <span className="w-8 text-center font-medium">{item.quantity}</span>
                  <button
                    onClick={() => onUpdateItem(index, item.quantity + 1)}
                    className="w-8 h-8 rounded-full bg-white border border-gray-300 flex items-center justify-center hover:bg-gray-100"
                  >
                    +
                  </button>
                </div>
                <button
                  onClick={() => onRemoveItem(index)}
                  className="text-red-600 hover:text-red-700"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
              </div>
            ))}
          </div>

          {/* Customer Details Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <h3 className="font-semibold text-gray-900">Customer Details</h3>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Customer Name *
              </label>
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Phone Number *
              </label>
              <input
                type="tel"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Table *
              </label>
              <select
                value={selectedTableId}
                onChange={(e) => setSelectedTableId(e.target.value)}
                disabled={tablesLoading || availableTables.length === 0}
                required
                className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition ${
                  availableTables.length === 0
                    ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                    : 'bg-white text-gray-900'
                }`}
              >
                <option value="">
                  {tablesLoading 
                    ? 'Loading tables...' 
                    : availableTables.length === 0 
                    ? 'No tables available' 
                    : 'Select a table'}
                </option>
                {availableTables.map((table) => (
                  <option key={table.id} value={table.id}>
                    Table {table.table_number} ({table.seating_capacity} seats)
                  </option>
                ))}
              </select>
              {availableTables.length === 0 && !tablesLoading ? (
                <p className="text-xs text-red-600 mt-1">
                  ⚠️ No tables found. Please ask the restaurant owner to create tables first.
                </p>
              ) : (
                <p className="text-xs text-gray-500 mt-1">
                  Select an available table for this order
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Special Instructions
              </label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={2}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none resize-none"
                placeholder="Any special requests..."
              />
            </div>

            {/* Order Summary */}
            <div className="bg-gray-50 rounded-lg p-4 space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Subtotal</span>
                <span className="font-medium">₹{subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-lg font-bold border-t border-gray-300 pt-2">
                <span>Total</span>
                <span className="text-blue-600">₹{total.toFixed(2)}</span>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-3 px-4 border border-gray-300 text-gray-700 font-medium rounded-lg hover:bg-gray-50 transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="flex-1 py-3 px-4 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSubmitting ? 'Placing Order...' : 'Place Order'}
              </button>
            </div>
          </form>
        </div>
      </div>

    </div>
  )
}
