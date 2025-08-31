'use client'

import { useState, useEffect } from 'react'
import { Gift, Percent, Tag } from 'lucide-react'
import type { Offer } from '@/types/offers'

interface OfferBadgeProps {
  restaurantId: string
  menuItemId: string
  className?: string
}

export default function OfferBadge({ restaurantId, menuItemId, className = '' }: OfferBadgeProps) {
  const [offers, setOffers] = useState<Offer[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchItemOffers()
  }, [restaurantId, menuItemId])

  const fetchItemOffers = async () => {
    try {
      const response = await fetch(`/api/offers?restaurant_id=${restaurantId}&status=active&include_items=true`)
      const data = await response.json()

      if (data.success) {
        // Filter offers that apply to this specific item
        const now = new Date()
        const itemOffers = data.offers.filter((offer: Offer) => {
          const startDate = new Date(offer.start_date)
          const endDate = new Date(offer.end_date)
          const isActive = now >= startDate && now <= endDate && offer.status === 'active'
          
          if (!isActive) return false

          // Check if offer applies to this item
          if (offer.applies_to === 'order') {
            return true // Order-level offers apply to all items
          } else {
            // Item-specific offers
            return offer.applicable_items?.some(item => item.menu_item_id === menuItemId)
          }
        })
        
        setOffers(itemOffers)
      }
    } catch (error) {
      console.error('Error fetching item offers:', error)
    } finally {
      setLoading(false)
    }
  }

  const getBestOffer = () => {
    if (offers.length === 0) return null

    // Prioritize by discount value (percentage offers are compared as if they're 20% of average item price)
    return offers.reduce((best, current) => {
      const bestValue = best.discount_type === 'percentage' 
        ? best.discount_value * 2 // Rough estimate for comparison
        : best.discount_value

      const currentValue = current.discount_type === 'percentage'
        ? current.discount_value * 2
        : current.discount_value

      return currentValue > bestValue ? current : best
    })
  }

  const getOfferText = (offer: Offer) => {
    switch (offer.discount_type) {
      case 'percentage':
        return `${offer.discount_value}% OFF`
      case 'fixed_amount':
        return `₹${offer.discount_value} OFF`
      case 'bogo':
        return 'BOGO'
      case 'combo':
        return 'COMBO'
      default:
        return 'OFFER'
    }
  }

  const getOfferIcon = (discountType: string) => {
    switch (discountType) {
      case 'percentage':
        return <Percent className="w-3 h-3" />
      case 'fixed_amount':
        return <Tag className="w-3 h-3" />
      case 'bogo':
      case 'combo':
        return <Gift className="w-3 h-3" />
      default:
        return <Gift className="w-3 h-3" />
    }
  }

  const getOfferColor = (discountType: string) => {
    switch (discountType) {
      case 'percentage':
        return 'bg-green-500 text-white'
      case 'fixed_amount':
        return 'bg-blue-500 text-white'
      case 'bogo':
        return 'bg-orange-500 text-white'
      case 'combo':
        return 'bg-purple-500 text-white'
      default:
        return 'bg-red-500 text-white'
    }
  }

  if (loading || offers.length === 0) {
    return null
  }

  const bestOffer = getBestOffer()
  if (!bestOffer) return null

  return (
    <div className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-bold ${getOfferColor(bestOffer.discount_type)} ${className}`}>
      {getOfferIcon(bestOffer.discount_type)}
      <span>{getOfferText(bestOffer)}</span>
      {offers.length > 1 && (
        <span className="ml-1 opacity-75">+{offers.length - 1}</span>
      )}
    </div>
  )
}