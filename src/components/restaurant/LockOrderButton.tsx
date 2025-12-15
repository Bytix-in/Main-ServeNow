'use client'

import { useState } from 'react'
import { Lock, AlertCircle } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'

interface LockOrderButtonProps {
  orderId: string
  orderNumber: string
  isLocked: boolean
  lockedAt?: string // Keep for future use
  onSuccess: () => void
}

export default function LockOrderButton({ 
  orderId, 
  orderNumber, 
  isLocked, 
  lockedAt,
  onSuccess 
}: LockOrderButtonProps) {
  const { user } = useAuth()
  const [isLoading, setIsLoading] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [showUnlockModal, setShowUnlockModal] = useState(false)
  const [unlockReason, setUnlockReason] = useState('')
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'upi' | 'card'>('cash')

  const handleLock = async () => {
    if (!user?.restaurantId) return

    try {
      setIsLoading(true)

      // Map UPI and Card to 'online' for database compatibility
      const dbPaymentMethod = paymentMethod === 'cash' ? 'cash' : 'online'

      const response = await fetch(`/api/restaurant/orders/${orderId}/lock`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          user_id: user.id,
          restaurant_id: user.restaurantId,
          payment_method: dbPaymentMethod
        })
      })

      const data = await response.json()

      if (data.success) {
        setShowConfirm(false)
        onSuccess()
        alert('Order locked successfully!')
      } else {
        alert(data.error || 'Failed to lock order')
      }
    } catch (error) {
      alert('Network error. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  const handleUnlock = async () => {
    if (!user?.restaurantId || !unlockReason.trim()) {
      alert('Please provide a reason for unlocking')
      return
    }

    try {
      setIsLoading(true)

      const response = await fetch(`/api/restaurant/orders/${orderId}/lock`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          user_id: user.id,
          restaurant_id: user.restaurantId,
          reason: unlockReason
        })
      })

      const data = await response.json()

      if (data.success) {
        setShowUnlockModal(false)
        setUnlockReason('')
        onSuccess()
        alert('Order unlocked successfully!')
      } else {
        alert(data.error || 'Failed to unlock order')
      }
    } catch (error) {
      alert('Network error. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  if (isLocked) {
    return (
      <>
        <button
          onClick={() => setShowUnlockModal(true)}
          className="px-3 py-1.5 bg-gray-100 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-200 transition flex items-center gap-1"
        >
          <Lock className="w-4 h-4" />
          <span>Locked</span>
        </button>

        {/* Unlock Modal */}
        {showUnlockModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-lg max-w-md w-full p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold text-gray-900">Unlock Order</h3>
                <button 
                  onClick={() => setShowUnlockModal(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  ×
                </button>
              </div>

              <div className="mb-4">
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 mb-4">
                  <div className="flex items-start gap-2">
                    <AlertCircle className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-medium text-yellow-900">Warning</p>
                      <p className="text-sm text-yellow-700 mt-1">
                        Unlocking allows waiters to edit this order again. Only unlock for refunds or corrections.
                      </p>
                    </div>
                  </div>
                </div>

                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Reason for Unlocking *
                </label>
                <textarea
                  value={unlockReason}
                  onChange={(e) => setUnlockReason(e.target.value)}
                  placeholder="e.g., Customer requested refund"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent outline-none"
                  rows={3}
                  required
                />
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => setShowUnlockModal(false)}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 font-medium rounded-lg hover:bg-gray-50 transition"
                  disabled={isLoading}
                >
                  Cancel
                </button>
                <button
                  onClick={handleUnlock}
                  className="flex-1 px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white font-medium rounded-lg transition disabled:opacity-50"
                  disabled={isLoading || !unlockReason.trim()}
                >
                  {isLoading ? 'Unlocking...' : 'Unlock Order'}
                </button>
              </div>
            </div>
          </div>
        )}
      </>
    )
  }

  return (
    <>
      <button
        onClick={() => setShowConfirm(true)}
        className="px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white text-sm font-medium rounded-lg transition flex items-center gap-1"
      >
        <Lock className="w-4 h-4" />
        <span>Complete Order</span>
      </button>

      {/* Confirm Lock Modal */}
      {showConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg max-w-md w-full p-6">
            <h3 className="text-lg font-bold text-gray-900 mb-4">Complete Order?</h3>
            
            <div className="mb-4">
              <p className="text-sm text-gray-600 mb-4">Order: #{orderNumber}</p>
              
              {/* Payment Method Selection */}
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Payment Method *
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(['cash', 'upi', 'card'] as const).map(method => (
                    <button
                      key={method}
                      type="button"
                      onClick={() => setPaymentMethod(method)}
                      className={`py-2 px-3 rounded-lg border-2 font-medium transition text-sm ${
                        paymentMethod === method
                          ? 'border-green-600 bg-green-50 text-green-700'
                          : 'border-gray-300 text-gray-700 hover:border-gray-400'
                      }`}
                    >
                      {method === 'cash' ? '💵 Cash' : method === 'upi' ? '📱 UPI' : '💳 Card'}
                    </button>
                  ))}
                </div>
                <p className="text-xs text-gray-500 mt-2">
                  Select how the customer paid for this order
                </p>
              </div>
              
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                <p className="text-sm text-blue-900">
                  <strong>This will:</strong>
                </p>
                <ul className="text-sm text-blue-800 mt-2 space-y-1 ml-4 list-disc">
                  <li>Lock the order (no further edits allowed)</li>
                  <li>Mark payment as completed ({paymentMethod === 'cash' ? 'Cash' : paymentMethod === 'upi' ? 'UPI' : 'Card'})</li>
                  <li>Trigger invoice generation</li>
                  <li>Mark order as completed</li>
                </ul>
              </div>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => setShowConfirm(false)}
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 font-medium rounded-lg hover:bg-gray-50 transition"
                disabled={isLoading}
              >
                Cancel
              </button>
              <button
                onClick={handleLock}
                className="flex-1 px-4 py-2 bg-green-600 hover:bg-green-700 text-white font-medium rounded-lg transition disabled:opacity-50"
                disabled={isLoading}
              >
                {isLoading ? 'Locking...' : 'Complete Order'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
