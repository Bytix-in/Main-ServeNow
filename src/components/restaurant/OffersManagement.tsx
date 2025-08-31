'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import {
  Plus,
  Edit,
  Trash2,
  Eye,
  Calendar,
  Users,
  Percent,
  Gift,
  Tag,
  Clock,
  TrendingUp,
  AlertCircle,
  CheckCircle,
  XCircle
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { useAuth } from '@/contexts/AuthContext'
import type { Offer, OfferAnalytics } from '@/types/offers'
import CreateOfferModal from './CreateOfferModal'
import EditOfferModal from './EditOfferModal'
import OfferAnalyticsModal from './OfferAnalyticsModal'

export default function OffersManagement() {
  const { user } = useAuth()
  const [offers, setOffers] = useState<Offer[]>([])
  const [loading, setLoading] = useState(true)
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [isEditModalOpen, setIsEditModalOpen] = useState(false)
  const [isAnalyticsModalOpen, setIsAnalyticsModalOpen] = useState(false)
  const [selectedOffer, setSelectedOffer] = useState<Offer | null>(null)
  const [analytics, setAnalytics] = useState<OfferAnalytics[]>([])

  useEffect(() => {
    if (user?.restaurantId) {
      fetchOffers()
      fetchAnalytics()
    }
  }, [user?.restaurantId])

  const fetchOffers = async () => {
    if (!user?.restaurantId) return

    try {
      const response = await fetch(`/api/offers?restaurant_id=${user.restaurantId}&include_items=true`)
      const data = await response.json()

      if (data.success) {
        setOffers(data.offers)
      }
    } catch (error) {
      console.error('Error fetching offers:', error)
    } finally {
      setLoading(false)
    }
  }

  const fetchAnalytics = async () => {
    if (!user?.restaurantId) return

    try {
      const response = await fetch(`/api/offers/analytics?restaurant_id=${user.restaurantId}`)
      const data = await response.json()

      if (data.success) {
        setAnalytics(data.analytics)
      }
    } catch (error) {
      console.error('Error fetching analytics:', error)
    }
  }

  const handleCreateOffer = () => {
    setIsCreateModalOpen(true)
  }

  const handleEditOffer = (offer: Offer) => {
    setSelectedOffer(offer)
    setIsEditModalOpen(true)
  }

  const handleViewAnalytics = (offer: Offer) => {
    setSelectedOffer(offer)
    setIsAnalyticsModalOpen(true)
  }

  const handleDeleteOffer = async (offerId: string) => {
    if (!confirm('Are you sure you want to delete this offer?')) return

    try {
      const response = await fetch(`/api/offers?id=${offerId}`, {
        method: 'DELETE'
      })

      if (response.ok) {
        setOffers(offers.filter(offer => offer.id !== offerId))
      }
    } catch (error) {
      console.error('Error deleting offer:', error)
    }
  }

  const handleToggleStatus = async (offer: Offer) => {
    const newStatus = offer.status === 'active' ? 'inactive' : 'active'
    
    try {
      const response = await fetch('/api/offers', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          id: offer.id,
          status: newStatus
        })
      })

      if (response.ok) {
        setOffers(offers.map(o => 
          o.id === offer.id ? { ...o, status: newStatus } : o
        ))
      }
    } catch (error) {
      console.error('Error updating offer status:', error)
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'active':
        return <CheckCircle className="w-4 h-4 text-green-500" />
      case 'inactive':
        return <XCircle className="w-4 h-4 text-gray-500" />
      case 'expired':
        return <Clock className="w-4 h-4 text-red-500" />
      case 'exhausted':
        return <AlertCircle className="w-4 h-4 text-orange-500" />
      default:
        return <AlertCircle className="w-4 h-4 text-gray-500" />
    }
  }

  const getDiscountDisplay = (offer: Offer) => {
    switch (offer.discount_type) {
      case 'percentage':
        return `${offer.discount_value}% OFF`
      case 'fixed_amount':
        return `₹${offer.discount_value} OFF`
      case 'bogo':
        return 'Buy 1 Get 1'
      case 'combo':
        return `${offer.discount_value}% Combo`
      default:
        return 'Discount'
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    })
  }

  const isOfferActive = (offer: Offer) => {
    const now = new Date()
    const startDate = new Date(offer.start_date)
    const endDate = new Date(offer.end_date)
    
    return offer.status === 'active' && now >= startDate && now <= endDate
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Offers & Coupons</h1>
          <p className="text-gray-600 mt-1">Create and manage special offers for your customers</p>
        </div>
        <Button
          onClick={handleCreateOffer}
          className="bg-blue-600 hover:bg-blue-700 text-white"
        >
          <Plus className="w-4 h-4 mr-2" />
          Create Offer
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-lg border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total Offers</p>
              <p className="text-2xl font-bold text-gray-900">{offers.length}</p>
            </div>
            <Gift className="w-8 h-8 text-blue-500" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-lg border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Active Offers</p>
              <p className="text-2xl font-bold text-green-600">
                {offers.filter(offer => isOfferActive(offer)).length}
              </p>
            </div>
            <CheckCircle className="w-8 h-8 text-green-500" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-lg border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total Usage</p>
              <p className="text-2xl font-bold text-purple-600">
                {analytics.reduce((sum, a) => sum + a.total_usage, 0)}
              </p>
            </div>
            <Users className="w-8 h-8 text-purple-500" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-lg border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total Savings</p>
              <p className="text-2xl font-bold text-orange-600">
                ₹{Math.round(analytics.reduce((sum, a) => sum + a.total_discount_given, 0))}
              </p>
            </div>
            <TrendingUp className="w-8 h-8 text-orange-500" />
          </div>
        </div>
      </div>

      {/* Offers List */}
      <div className="bg-white rounded-lg border">
        <div className="p-4 border-b">
          <h2 className="text-lg font-semibold text-gray-900">All Offers</h2>
        </div>

        {offers.length === 0 ? (
          <div className="p-8 text-center">
            <Gift className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No offers yet</h3>
            <p className="text-gray-600 mb-4">Create your first offer to attract more customers</p>
            <Button
              onClick={handleCreateOffer}
              className="bg-blue-600 hover:bg-blue-700 text-white"
            >
              <Plus className="w-4 h-4 mr-2" />
              Create First Offer
            </Button>
          </div>
        ) : (
          <div className="divide-y">
            {offers.map((offer) => (
              <motion.div
                key={offer.id}
                className="p-4 hover:bg-gray-50 transition-colors"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
              >
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <div className="flex items-center gap-2">
                        {getStatusIcon(offer.status)}
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                          offer.type === 'coupon' 
                            ? 'bg-purple-100 text-purple-800' 
                            : 'bg-blue-100 text-blue-800'
                        }`}>
                          {offer.type === 'coupon' ? 'Coupon' : 'Offer'}
                        </span>
                        {offer.code && (
                          <span className="px-2 py-1 bg-gray-100 text-gray-800 rounded text-xs font-mono">
                            {offer.code}
                          </span>
                        )}
                      </div>
                      <div className={`px-2 py-1 rounded text-xs font-medium ${
                        offer.discount_type === 'percentage' ? 'bg-green-100 text-green-800' :
                        offer.discount_type === 'fixed_amount' ? 'bg-blue-100 text-blue-800' :
                        offer.discount_type === 'bogo' ? 'bg-orange-100 text-orange-800' :
                        'bg-purple-100 text-purple-800'
                      }`}>
                        {getDiscountDisplay(offer)}
                      </div>
                    </div>

                    <h3 className="font-medium text-gray-900 mb-1">{offer.title}</h3>
                    {offer.description && (
                      <p className="text-sm text-gray-600 mb-2">{offer.description}</p>
                    )}

                    <div className="flex items-center gap-4 text-xs text-gray-500">
                      <div className="flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        <span>{formatDate(offer.start_date)} - {formatDate(offer.end_date)}</span>
                      </div>
                      {offer.minimum_order_value > 0 && (
                        <div className="flex items-center gap-1">
                          <Tag className="w-3 h-3" />
                          <span>Min ₹{offer.minimum_order_value}</span>
                        </div>
                      )}
                      <div className="flex items-center gap-1">
                        <Users className="w-3 h-3" />
                        <span>
                          {offer.current_usage}
                          {offer.usage_limit ? `/${offer.usage_limit}` : ''} used
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Percent className="w-3 h-3" />
                        <span>
                          {offer.applies_to === 'order' ? 'Entire Order' : 
                           `${offer.applicable_items?.length || 0} Items`}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleViewAnalytics(offer)}
                    >
                      <Eye className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleEditOffer(offer)}
                    >
                      <Edit className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleToggleStatus(offer)}
                      className={offer.status === 'active' ? 'text-red-600' : 'text-green-600'}
                    >
                      {offer.status === 'active' ? 'Deactivate' : 'Activate'}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDeleteOffer(offer.id)}
                      className="text-red-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {/* Modals */}
      <CreateOfferModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSuccess={() => {
          fetchOffers()
          setIsCreateModalOpen(false)
        }}
      />

      {selectedOffer && (
        <>
          <EditOfferModal
            isOpen={isEditModalOpen}
            onClose={() => {
              setIsEditModalOpen(false)
              setSelectedOffer(null)
            }}
            offer={selectedOffer}
            onSuccess={() => {
              fetchOffers()
              setIsEditModalOpen(false)
              setSelectedOffer(null)
            }}
          />

          <OfferAnalyticsModal
            isOpen={isAnalyticsModalOpen}
            onClose={() => {
              setIsAnalyticsModalOpen(false)
              setSelectedOffer(null)
            }}
            offer={selectedOffer}
          />
        </>
      )}
    </div>
  )
}