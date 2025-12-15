'use client'

import { useEffect, useState } from 'react'
import { useWaiterOrders } from '@/hooks/useWaiterOrders'
import EditOrderModal from './EditOrderModal'
import { Edit, Lock } from 'lucide-react'

export default function OrdersTab() {
  const { orders, isLoading, fetchOrders } = useWaiterOrders()
  const [searchQuery, setSearchQuery] = useState<string>('')
  const [selectedOrder, setSelectedOrder] = useState<any>(null)
  const [showEditModal, setShowEditModal] = useState(false)

  useEffect(() => {
    fetchOrders()
  }, [])

  // Filter orders based on search query
  const filteredOrders = orders.filter(order => {
    if (!searchQuery) return true
    const query = searchQuery.toLowerCase()
    return (
      order.customer_name.toLowerCase().includes(query) ||
      order.customer_phone.toLowerCase().includes(query) ||
      order.unique_order_id.toLowerCase().includes(query)
    )
  })



  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-yellow-100 text-yellow-800'
      case 'preparing': return 'bg-blue-100 text-blue-800'
      case 'ready': return 'bg-green-100 text-green-800'
      case 'served': return 'bg-gray-100 text-gray-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  const getPaymentStatusColor = (status: string) => {
    return status === 'completed' 
      ? 'bg-green-100 text-green-800' 
      : 'bg-red-100 text-red-800'
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4" />
          <p className="text-gray-600">Loading orders...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="p-4 space-y-4">
      {/* Search Bar */}
      <div className="relative">
        <input
          type="text"
          placeholder="Search by name, phone, or order ID..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
        />
        <svg 
          className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" 
          fill="none" 
          stroke="currentColor" 
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
        {searchQuery && (
          <button
            onClick={() => setSearchQuery('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}
      </div>

      {/* Orders List */}
      <div className="space-y-3">
        {filteredOrders.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-500">
              {searchQuery ? 'No orders found matching your search' : 'No orders yet'}
            </p>
          </div>
        ) : (
          filteredOrders.map(order => (
          <div key={order.id} className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
            <div className="flex items-start justify-between mb-3">
              <div>
                <h3 className="font-bold text-lg text-gray-900">#{order.unique_order_id}</h3>
                <p className="text-sm text-gray-600">{order.customer_name}</p>
                <p className="text-sm text-gray-600">Table {order.table_number}</p>
              </div>
              <div className="text-right">
                <span className={`inline-block px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(order.status)}`}>
                  {order.status}
                </span>
                <p className="text-lg font-bold text-gray-900 mt-1">₹{order.total_amount}</p>
              </div>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-gray-200">
              <span className={`inline-block px-2 py-1 rounded-full text-xs font-medium ${getPaymentStatusColor(order.payment_status)}`}>
                {order.payment_status === 'completed' ? '✓ Paid' : 'Payment Pending'}
              </span>
              
              <div className="flex gap-2">
                {/* Edit Button - Only show if order is not locked */}
                {!order.is_locked && ['pending', 'in_progress', 'completed', 'served'].includes(order.status) && (
                  <button
                    onClick={() => {
                      setSelectedOrder(order)
                      setShowEditModal(true)
                    }}
                    className="px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition flex items-center gap-1"
                  >
                    <Edit className="w-4 h-4" />
                    <span>Edit</span>
                  </button>
                )}
                
                {/* Show locked indicator */}
                {order.is_locked && (
                  <span className="px-3 py-2 bg-gray-100 text-gray-600 text-sm font-medium rounded-lg flex items-center gap-1">
                    <Lock className="w-4 h-4" />
                    <span>Locked</span>
                  </span>
                )}
              </div>
            </div>

            <p className="text-xs text-gray-500 mt-2">
              {new Date(order.created_at).toLocaleString()}
            </p>
          </div>
          ))
        )}
      </div>

      {orders.length === 0 && (
        <div className="text-center py-12">
          <svg className="w-16 h-16 text-gray-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
          </svg>
          <p className="text-gray-500">No orders found</p>
        </div>
      )}

      {/* Edit Order Modal */}
      {showEditModal && selectedOrder && (
        <EditOrderModal
          order={selectedOrder}
          onClose={() => {
            setShowEditModal(false)
            setSelectedOrder(null)
          }}
          onSuccess={() => {
            fetchOrders()
          }}
        />
      )}
    </div>
  )
}
