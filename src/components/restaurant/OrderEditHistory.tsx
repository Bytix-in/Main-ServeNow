'use client'

import { useState } from 'react'
import { History, X, Clock, User } from 'lucide-react'

interface EditLog {
  id: string
  editor_name: string
  edit_type: string
  description: string
  timestamp: string
  old_value?: any
  new_value?: any
}

interface OrderEditHistoryProps {
  orderId: string
  orderNumber: string
}

export default function OrderEditHistory({ orderId, orderNumber }: OrderEditHistoryProps) {
  const [showModal, setShowModal] = useState(false)
  const [editHistory, setEditHistory] = useState<EditLog[]>([])
  const [isLoading, setIsLoading] = useState(false)

  const fetchEditHistory = async () => {
    try {
      setIsLoading(true)
      
      // Note: This endpoint needs to be created for restaurant owners
      const response = await fetch(`/api/restaurant/orders/${orderId}/history`)
      const data = await response.json()

      if (data.success) {
        setEditHistory(data.edit_history || [])
      }
    } catch (error) {
      console.error('Failed to fetch edit history:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleOpen = () => {
    setShowModal(true)
    fetchEditHistory()
  }

  const getEditTypeColor = (type: string) => {
    switch (type) {
      case 'add_item': return 'bg-green-100 text-green-800'
      case 'remove_item': return 'bg-red-100 text-red-800'
      case 'quantity_change': return 'bg-blue-100 text-blue-800'
      case 'status_change': return 'bg-purple-100 text-purple-800'
      case 'order_created': return 'bg-gray-100 text-gray-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  const getEditTypeLabel = (type: string) => {
    switch (type) {
      case 'add_item': return 'Item Added'
      case 'remove_item': return 'Item Removed'
      case 'quantity_change': return 'Quantity Changed'
      case 'status_change': return 'Status Changed'
      case 'order_created': return 'Order Created'
      default: return type
    }
  }

  return (
    <>
      <button
        onClick={handleOpen}
        className="px-3 py-1.5 bg-blue-50 text-blue-700 text-sm font-medium rounded-lg hover:bg-blue-100 transition flex items-center gap-1"
      >
        <History className="w-4 h-4" />
        <span>Edit History</span>
      </button>

      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[80vh] overflow-hidden flex flex-col">
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b">
              <div>
                <h3 className="text-lg font-bold text-gray-900">Order Edit History</h3>
                <p className="text-sm text-gray-600">#{orderNumber}</p>
              </div>
              <button 
                onClick={() => setShowModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-6">
              {isLoading ? (
                <div className="flex items-center justify-center py-12">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-600" />
                </div>
              ) : editHistory.length === 0 ? (
                <div className="text-center py-12">
                  <History className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-500">No edit history available</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {editHistory.map((log, index) => (
                    <div key={log.id} className="relative">
                      {/* Timeline line */}
                      {index < editHistory.length - 1 && (
                        <div className="absolute left-4 top-10 bottom-0 w-0.5 bg-gray-200" />
                      )}

                      <div className="flex gap-4">
                        {/* Icon */}
                        <div className="flex-shrink-0 w-8 h-8 bg-orange-100 rounded-full flex items-center justify-center relative z-10">
                          <User className="w-4 h-4 text-orange-600" />
                        </div>

                        {/* Content */}
                        <div className="flex-1 pb-6">
                          <div className="bg-gray-50 rounded-lg p-4">
                            <div className="flex items-start justify-between mb-2">
                              <div>
                                <p className="font-medium text-gray-900">{log.editor_name}</p>
                                <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium mt-1 ${getEditTypeColor(log.edit_type)}`}>
                                  {getEditTypeLabel(log.edit_type)}
                                </span>
                              </div>
                              <div className="flex items-center gap-1 text-xs text-gray-500">
                                <Clock className="w-3 h-3" />
                                <span>{new Date(log.timestamp).toLocaleString()}</span>
                              </div>
                            </div>

                            <p className="text-sm text-gray-700 mt-2">{log.description}</p>

                            {/* Show details if available */}
                            {(log.old_value || log.new_value) && (
                              <div className="mt-3 pt-3 border-t border-gray-200">
                                <div className="grid grid-cols-2 gap-4 text-xs">
                                  {log.old_value && (
                                    <div>
                                      <p className="text-gray-500 font-medium mb-1">Before:</p>
                                      <pre className="bg-white p-2 rounded border border-gray-200 overflow-x-auto">
                                        {JSON.stringify(log.old_value, null, 2)}
                                      </pre>
                                    </div>
                                  )}
                                  {log.new_value && (
                                    <div>
                                      <p className="text-gray-500 font-medium mb-1">After:</p>
                                      <pre className="bg-white p-2 rounded border border-gray-200 overflow-x-auto">
                                        {JSON.stringify(log.new_value, null, 2)}
                                      </pre>
                                    </div>
                                  )}
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="border-t p-4">
              <button
                onClick={() => setShowModal(false)}
                className="w-full px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white font-medium rounded-lg transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
