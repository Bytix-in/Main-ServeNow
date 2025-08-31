'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Gift, Percent, Tag, Clock, Utensils, Coffee, Zap } from 'lucide-react'
import type { Offer } from '@/types/offers'

interface PromotionsSectionProps {
  restaurantId: string
  cartItems?: any[]
  subtotal?: number
}

export default function PromotionsSection({ restaurantId, cartItems = [], subtotal = 0 }: PromotionsSectionProps) {
  const [offers, setOffers] = useState<Offer[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchActiveOffers()
  }, [restaurantId])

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

  const getOfferIcon = (discountType: string, index: number) => {
    const icons = [
      { icon: Gift, color: 'text-yellow-300' },
      { icon: Utensils, color: 'text-pink-300' },
      { icon: Coffee, color: 'text-orange-300' },
      { icon: Zap, color: 'text-blue-300' }
    ]
    
    switch (discountType) {
      case 'percentage':
        return { icon: Percent, color: 'text-green-300' }
      case 'fixed_amount':
        return { icon: Tag, color: 'text-blue-300' }
      case 'bogo':
        return { icon: Gift, color: 'text-yellow-300' }
      case 'combo':
        return { icon: Utensils, color: 'text-pink-300' }
      default:
        return icons[index % icons.length]
    }
  }

  const getOfferTitle = (offer: Offer) => {
    switch (offer.discount_type) {
      case 'percentage':
        return `${offer.discount_value}% OFF`
      case 'fixed_amount':
        return `₹${offer.discount_value} OFF`
      case 'bogo':
        return 'Buy 2 Get 1'
      case 'combo':
        return `${offer.discount_value}% Combo`
      default:
        return offer.title
    }
  }

  const getOfferSubtitle = (offer: Offer) => {
    if (offer.minimum_order_value > 0) {
      return `on orders above ₹${offer.minimum_order_value}`
    }
    
    switch (offer.discount_type) {
      case 'percentage':
        return 'on all orders'
      case 'fixed_amount':
        return 'instant discount'
      case 'bogo':
        return 'on selected items'
      case 'combo':
        return 'on combo meals'
      default:
        return offer.description || 'special offer'
    }
  }

  const getGradientColors = (index: number) => {
    const gradients = [
      'from-purple-500 to-purple-600',
      'from-blue-500 to-blue-600', 
      'from-pink-500 to-pink-600',
      'from-indigo-500 to-indigo-600',
      'from-green-500 to-green-600',
      'from-orange-500 to-orange-600'
    ]
    return gradients[index % gradients.length]
  }

  const isOfferApplicable = (offer: Offer) => {
    if (subtotal < offer.minimum_order_value) {
      return false
    }

    if (offer.applies_to === 'items' && cartItems.length > 0) {
      const offerItemIds = offer.applicable_items?.map(item => item.menu_item_id) || []
      return cartItems.some(cartItem => offerItemIds.includes(cartItem.menu_item_id))
    }

    return true
  }

  if (loading || offers.length === 0) {
    return null
  }

  return (
    <div className="mb-6">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">Promotions</h3>
      
      <div className="flex gap-4 overflow-x-auto pb-2" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
        <style jsx>{`
          div::-webkit-scrollbar {
            display: none;
          }
        `}</style>
        
        {offers.map((offer, index) => {
          const { icon: IconComponent, color } = getOfferIcon(offer.discount_type, index)
          const gradient = getGradientColors(index)
          const applicable = isOfferApplicable(offer)
          
          return (
            <motion.div
              key={offer.id}
              className={`flex-shrink-0 w-56 h-24 bg-gradient-to-r ${gradient} rounded-2xl p-4 text-white relative overflow-hidden cursor-pointer`}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.1 }}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              {/* Background Pattern */}
              <div className="absolute inset-0 opacity-10">
                <div className="absolute inset-0 bg-repeat" style={{
                  backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.1'%3E%3Ccircle cx='30' cy='30' r='2'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
                  backgroundSize: '30px 30px'
                }} />
              </div>

              {/* Content */}
              <div className="relative z-10 flex items-center justify-between h-full">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-medium opacity-90">
                      {offer.type === 'coupon' ? 'Coupon' : "Today's Offer"}
                    </span>
                    {applicable && (
                      <span className="px-1.5 py-0.5 bg-white bg-opacity-20 rounded text-xs font-medium">
                        APPLICABLE
                      </span>
                    )}
                  </div>
                  
                  <h4 className="font-bold text-lg leading-tight mb-1">
                    {getOfferTitle(offer)}
                  </h4>
                  
                  <p className="text-xs opacity-90 leading-tight">
                    {getOfferSubtitle(offer)}
                  </p>
                  
                  {offer.type === 'coupon' && offer.code && (
                    <div className="mt-1">
                      <span className="text-xs font-mono bg-white bg-opacity-20 px-2 py-0.5 rounded">
                        {offer.code}
                      </span>
                    </div>
                  )}
                </div>

                {/* Icon */}
                <div className="flex-shrink-0 ml-3">
                  <div className="w-12 h-12 bg-white bg-opacity-20 rounded-full flex items-center justify-center">
                    <IconComponent className={`w-6 h-6 ${color}`} />
                  </div>
                </div>
              </div>

              {/* Countdown Timer (if offer expires soon) */}
              {(() => {
                const endDate = new Date(offer.end_date)
                const now = new Date()
                const hoursLeft = Math.floor((endDate.getTime() - now.getTime()) / (1000 * 60 * 60))
                
                if (hoursLeft <= 24 && hoursLeft > 0) {
                  return (
                    <div className="absolute top-2 right-2">
                      <div className="flex items-center bg-white bg-opacity-20 rounded-full px-2 py-1">
                        <Clock className="w-3 h-3 mr-1" />
                        <span className="text-xs font-medium">{hoursLeft}h left</span>
                      </div>
                    </div>
                  )
                }
                return null
              })()}

              {/* Not Applicable Overlay */}
              {!applicable && subtotal > 0 && (
                <div className="absolute inset-0 bg-black bg-opacity-30 rounded-2xl flex items-center justify-center">
                  <div className="text-center">
                    <p className="text-xs font-medium">
                      Add ₹{offer.minimum_order_value - subtotal} more
                    </p>
                  </div>
                </div>
              )}
            </motion.div>
          )
        })}
      </div>
    </div>
  )
}