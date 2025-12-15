'use client'

import { useState, useEffect } from 'react'
import { Plus, Search, Edit, Trash2, Eye, UserCheck, UserX } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { supabase } from '@/lib/supabase'

interface Waiter {
  id: string
  waiter_name: string
  waiter_id: string
  phone_number: string | null
  email: string | null
  is_active: boolean
  created_at: string
  last_login_at: string | null
}

export default function RestaurantWaitersPage() {
  const { user } = useAuth()
  const [waiters, setWaiters] = useState<Waiter[]>([])
  const [filteredWaiters, setFilteredWaiters] = useState<Waiter[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all')
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [restaurantId, setRestaurantId] = useState<string>('')
  const [error, setError] = useState<string>('')

  useEffect(() => {
    loadRestaurantId()
  }, [user])

  useEffect(() => {
    if (restaurantId) {
      fetchWaiters()
    }
  }, [restaurantId])

  useEffect(() => {
    filterWaiters()
  }, [waiters, searchQuery, statusFilter])

  const loadRestaurantId = async () => {
    try {
      if (!user) {
        setError('Not authenticated')
        setIsLoading(false)
        return
      }

      // Get restaurant ID from user context (already available)
      if (user.restaurantId) {
        setRestaurantId(user.restaurantId)
      } else {
        console.error('No restaurant ID in user context')
        setError('No restaurant found for your account.')
        setIsLoading(false)
      }
    } catch (error) {
      console.error('Failed to load restaurant ID:', error)
      setError('Failed to load restaurant data')
      setIsLoading(false)
    }
  }

  const fetchWaiters = async () => {
    try {
      setIsLoading(true)
      setError('')

      const response = await fetch(`/api/admin/waiters?restaurant_id=${restaurantId}`)
      const data = await response.json()

      if (data.success) {
        setWaiters(data.waiters || [])
      } else {
        setError(data.error || 'Failed to fetch waiters')
      }
    } catch (error) {
      console.error('Failed to fetch waiters:', error)
      setError('Network error while fetching waiters')
    } finally {
      setIsLoading(false)
    }
  }

  const filterWaiters = () => {
    let filtered = waiters

    if (statusFilter === 'active') {
      filtered = filtered.filter(w => w.is_active)
    } else if (statusFilter === 'inactive') {
      filtered = filtered.filter(w => !w.is_active)
    }

    if (searchQuery) {
      filtered = filtered.filter(w =>
        w.waiter_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        w.waiter_id.toLowerCase().includes(searchQuery.toLowerCase()) ||
        w.phone_number?.includes(searchQuery)
      )
    }

    setFilteredWaiters(filtered)
  }

  const handleToggleStatus = async (waiterId: string, currentStatus: boolean) => {
    if (!confirm(`Are you sure you want to ${currentStatus ? 'deactivate' : 'activate'} this waiter?`)) {
      return
    }

    try {
      const response = await fetch(`/api/admin/waiters/${waiterId}`, {
        method: currentStatus ? 'DELETE' : 'PATCH',
        headers: {
          'Content-Type': 'application/json'
        },
        body: !currentStatus ? JSON.stringify({ is_active: true }) : undefined
      })

      const data = await response.json()

      if (data.success) {
        fetchWaiters()
      } else {
        alert('Failed to update waiter status')
      }
    } catch (error) {
      console.error('Failed to toggle waiter status:', error)
      alert('Failed to update waiter status')
    }
  }

  if (isLoading) {
    return (
      <div className="p-8">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-600 mx-auto mb-4" />
            <p className="text-gray-600">Loading waiters...</p>
          </div>
        </div>
      </div>
    )
  }

  if (error && !restaurantId) {
    return (
      <div className="p-8">
        <div className="bg-red-50 border border-red-200 rounded-lg p-6">
          <h2 className="text-lg font-semibold text-red-900 mb-2">Error Loading Waiters</h2>
          <p className="text-red-600">{error}</p>
        </div>
      </div>
    )
  }

  return (
    <div className="p-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Waiter Management</h1>
        <p className="text-gray-600">Manage your restaurant staff and track their performance</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 mb-1">Total Waiters</p>
              <p className="text-3xl font-bold text-gray-900">{waiters.length}</p>
            </div>
            <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
              <UserCheck className="w-6 h-6 text-blue-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 mb-1">Active Waiters</p>
              <p className="text-3xl font-bold text-green-600">
                {waiters.filter(w => w.is_active).length}
              </p>
            </div>
            <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
              <UserCheck className="w-6 h-6 text-green-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 mb-1">Inactive Waiters</p>
              <p className="text-3xl font-bold text-red-600">
                {waiters.filter(w => !w.is_active).length}
              </p>
            </div>
            <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center">
              <UserX className="w-6 h-6 text-red-600" />
            </div>
          </div>
        </div>
      </div>

      {/* Filters and Actions */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
        <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
          {/* Search */}
          <div className="relative flex-1 w-full md:w-auto">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search by name, ID, or phone..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent outline-none"
            />
          </div>

          {/* Status Filter */}
          <div className="flex gap-2">
            {(['all', 'active', 'inactive'] as const).map(status => (
              <button
                key={status}
                onClick={() => setStatusFilter(status)}
                className={`px-4 py-2 rounded-lg font-medium transition ${
                  statusFilter === status
                    ? 'bg-orange-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {status.charAt(0).toUpperCase() + status.slice(1)}
              </button>
            ))}
          </div>

          {/* Add Waiter Button */}
          <button
            onClick={() => setShowCreateModal(true)}
            className="flex items-center gap-2 px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white font-medium rounded-lg transition"
          >
            <Plus className="w-5 h-5" />
            Add Waiter
          </button>
        </div>
      </div>

      {/* Waiters Table */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Waiter
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Waiter ID
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Contact
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Last Login
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {filteredWaiters.map(waiter => (
                <tr key={waiter.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div className="w-10 h-10 bg-orange-100 rounded-full flex items-center justify-center">
                        <span className="text-orange-600 font-semibold">
                          {waiter.waiter_name.charAt(0).toUpperCase()}
                        </span>
                      </div>
                      <div className="ml-4">
                        <div className="text-sm font-medium text-gray-900">{waiter.waiter_name}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="text-sm text-gray-900 font-mono">{waiter.waiter_id}</span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">{waiter.phone_number || '-'}</div>
                    <div className="text-sm text-gray-500">{waiter.email || '-'}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                      waiter.is_active
                        ? 'bg-green-100 text-green-800'
                        : 'bg-red-100 text-red-800'
                    }`}>
                      {waiter.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {waiter.last_login_at
                      ? new Date(waiter.last_login_at).toLocaleDateString()
                      : 'Never'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => window.location.href = `/restaurant/waiters/${waiter.id}`}
                        className="text-orange-600 hover:text-orange-900"
                        title="View Details"
                      >
                        <Eye className="w-5 h-5" />
                      </button>
                      <button
                        onClick={() => handleToggleStatus(waiter.id, waiter.is_active)}
                        className={waiter.is_active ? 'text-red-600 hover:text-red-900' : 'text-green-600 hover:text-green-900'}
                        title={waiter.is_active ? 'Deactivate' : 'Activate'}
                      >
                        {waiter.is_active ? <UserX className="w-5 h-5" /> : <UserCheck className="w-5 h-5" />}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {filteredWaiters.length === 0 && (
          <div className="text-center py-12">
            <UserX className="w-12 h-12 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500">No waiters found</p>
          </div>
        )}
      </div>

      {/* Create Waiter Modal */}
      {showCreateModal && (
        <CreateWaiterModal
          restaurantId={restaurantId}
          onClose={() => setShowCreateModal(false)}
          onSuccess={() => {
            setShowCreateModal(false)
            fetchWaiters()
          }}
        />
      )}
    </div>
  )
}

// Create Waiter Modal Component
function CreateWaiterModal({
  restaurantId,
  onClose,
  onSuccess
}: {
  restaurantId: string
  onClose: () => void
  onSuccess: () => void
}) {
  const [formData, setFormData] = useState({
    waiter_name: '',
    waiter_id: '',
    password: '',
    phone_number: '',
    email: ''
  })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setIsSubmitting(true)

    try {
      const response = await fetch(`/api/admin/waiters?restaurant_id=${restaurantId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          ...formData,
          restaurant_id: restaurantId
        })
      })

      const data = await response.json()

      if (data.success) {
        onSuccess()
      } else {
        setError(data.error || 'Failed to create waiter')
      }
    } catch (error) {
      setError('Failed to create waiter')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg max-w-md w-full p-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">Add New Waiter</h2>

        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-sm text-red-600">{error}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Waiter Name *
            </label>
            <input
              type="text"
              value={formData.waiter_name}
              onChange={(e) => setFormData({ ...formData, waiter_name: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent outline-none"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Waiter ID * (Login ID)
            </label>
            <input
              type="text"
              value={formData.waiter_id}
              onChange={(e) => setFormData({ ...formData, waiter_id: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent outline-none"
              placeholder="e.g., W001"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Password * (Min 8 characters)
            </label>
            <input
              type="password"
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent outline-none"
              minLength={8}
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Phone Number
            </label>
            <input
              type="tel"
              value={formData.phone_number}
              onChange={(e) => setFormData({ ...formData, phone_number: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Email
            </label>
            <input
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent outline-none"
            />
          </div>

          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 font-medium rounded-lg hover:bg-gray-50 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white font-medium rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmitting ? 'Creating...' : 'Create Waiter'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
