'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Gift, Percent, Tag, Clock, X } from 'lucide-react'
import type { Offer } from '@/types/offers'

interface OfferBannerProps {
  restaurantId: string
  cartItems?: any[]
  subtotal?: number
}

export default function OfferBanner({ restaurantId, cartItems = [], subtotal = 0 }: OfferBannerProps) {
  const [offers, setOffers] = useState<Offer[]>([])
  const [currentOfferIndex, setCurrentOfferIndex] = useState(0)
  const [isVisible, setIsVisible] = useState(true)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchActiveOffers()
  }, [restaurantId])

  useEffect(() => {
    if (offers.length > 1) {
      const interval = setInterval(() => {
        setCurrentOfferIndex((prev) => (prev + 1) % offers.length)
      }, 5000) // Change offer every 5 seconds

      return () => clearInterval(interval)
    }
  }, [offers.length])

  const fetchActiveOffers = async () => {
    try {
      const response = await fetch(`/api/offers?restaurant_id=${restaurantId}&status=active`)
      const data = await response.json()

      if (data.success) {
        // Filter offers that are currently valid
        const now = new Date()
        const validOffers = data.offers.filter((offer: Offer) => {
          const startDate = new Date(offer.start_date)
          const endDate = new Date(offer.end_date)
          return now >= startDate && now <= endDate && offer.status === 'active'
        })
        
        setOffers(validOffers)
      }
    } catch (error) {
      console.error('Error fetching offers:', error)
    } finally {
      setLoading(false)
    }
  }

  const getOfferIcon = (discountType: string) => {
    switch (discountType) {
      case 'percentage':
        return <Percent className="w-5 h-5" />
      case 'fixed_amount':
        return <Tag className="w-5 h-5" />
      case 'bogo':
        return <Gift className="w-5 h-5" />
      case 'combo':
        return <Gift className="w-5 h-5" />
      default:
        return <Gift className="w-5 h-5" />
    }
  }

  const getOfferText = (offer: Offer) => {
    switch (offer.discount_type) {
      case 'percentage':
        return `${offer.discount_value}% OFF`
      case 'fixed_amount':
        return `₹${offer.discount_value} OFF`
      case 'bogo':
        return 'Buy 1 Get 1 FREE'
      case 'combo':
        return `${offer.discount_value}% OFF Combo`
      default:
        return 'Special Offer'
    }
  }

  const getOfferDescription = (offer: Offer) => {
    let description = offer.title
    
    if (offer.minimum_order_value > 0) {
      description += ` • Min order ₹${offer.minimum_order_value}`
    }
    
    if (offer.applies_to === 'items') {
      description += ' • On selected items'
    }

    return description
  }

  const isOfferApplicable = (offer: Offer) => {
    if (subtotal < offer.minimum_order_value) {
      return false
    }

    if (offer.applies_to === 'items' && cartItems.length > 0) {
      // Check if any cart items match the offer items
      const offerItemIds = offer.applicable_items?.map(item => item.menu_item_id) || []
      return cartItems.some(cartItem => offerItemIds.includes(cartItem.menu_item_id))
    }

    return true
  }

  if (loading || offers.length === 0 || !isVisible) {
    return null
  }

  const currentOffer = offers[currentOfferIndex]
  const applicable = isOfferApplicable(currentOffer)

  return (
    <motion.div
      className={`relative overflow-hidden rounded-lg p-4 mb-4 ${
        applicable 
          ? 'bg-gradient-to-r from-green-500 to-green-600 text-white' 
          : 'bg-gradient-to-r from-blue-500 to-blue-600 text-white'
      }`}
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
    >
      {/* Background Pattern */}
      <div className="absolute inset-0 opacity-10">
        <div className="absolute inset-0 bg-repeat" style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.1'%3E%3Ccircle cx='30' cy='30' r='2'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
          backgroundSize: '30px 30px'
        }} />
      </div>

      <div className="relative flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="flex-shrink-0">
            {getOfferIcon(currentOffer.discount_type)}
          </div>
          
          <div className="flex-1 min-w-0">
            <div className="flex items-center space-x-2">
              <span className="font-bold text-lg">
                {getOfferText(currentOffer)}
              </span>
              {currentOffer.type === 'coupon' && currentOffer.code && (
                <span className="px-2 py-1 bg-white bg-opacity-20 rounded text-xs font-mono">
                  {currentOffer.code}
                </span>
              )}
              {applicable && (
                <span className="px-2 py-1 bg-white bg-opacity-20 rounded text-xs font-medium">
                  APPLICABLE
                </span>
              )}
            </div>
            <p className="text-sm opacity-90 mt-1">
              {getOfferDescription(currentOffer)}
            </p>
            
            {!applicable && subtotal > 0 && currentOffer.minimum_order_value > subtotal && (
              <p className="text-xs opacity-75 mt-1">
                Add ₹{currentOffer.minimum_order_value - subtotal} more to unlock this offer
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center space-x-2">
          {offers.length > 1 && (
            <div className="flex space-x-1">
              {offers.map((_, index) => (
                <button
                  key={index}
                  onClick={() => setCurrentOfferIndex(index)}
                  className={`w-2 h-2 rounded-full transition-all ${
                    index === currentOfferIndex 
                      ? 'bg-white' 
                      : 'bg-white bg-opacity-50'
                  }`}
                />
              ))}
            </div>
          )}
          
          <button
            onClick={() => setIsVisible(false)}
            className="text-white hover:text-gray-200 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Countdown Timer (if offer expires soon) */}
      {(() => {
        const endDate = new Date(currentOffer.end_date)
        const now = new Date()
        const hoursLeft = Math.floor((endDate.getTime() - now.getTime()) / (1000 * 60 * 60))
        
        if (hoursLeft <= 24 && hoursLeft > 0) {
          return (
            <div className="flex items-center mt-2 text-xs opacity-90">
              <Clock className="w-3 h-3 mr-1" />
              <span>Expires in {hoursLeft} hours</span>
            </div>
          )
        }
        return null
      })()}
    </motion.div>
  )
}