'use client'

import { useState, useEffect } from 'react'
import { useWaiterAuth } from '@/contexts/WaiterAuthContext'

interface MenuItem {
  id: string
  name: string
  price: number
  description: string
  is_available: boolean
  dish_type: string
  preparation_time: number
  has_quantity_options: boolean
  image_url: string | null
  quantity_options: Array<{
    id: string
    label: string
    price: number
  }>
}

export function useWaiterMenu(restaurantId: string) {
  const { sessionToken } = useWaiterAuth()
  const [menuItems, setMenuItems] = useState<MenuItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!sessionToken || !restaurantId) {
      setIsLoading(false)
      return
    }

    fetchMenu()
  }, [sessionToken, restaurantId])

  const fetchMenu = async () => {
    try {
      setIsLoading(true)
      setError(null)

      const response = await fetch(
        `/api/waiter/menu?restaurant_id=${restaurantId}`,
        {
          headers: {
            Authorization: `Bearer ${sessionToken}`
          }
        }
      )

      const data = await response.json()

      if (!data.success) {
        throw new Error(data.error || 'Failed to fetch menu')
      }

      setMenuItems(data.menu_items)
    } catch (err) {
      console.error('Menu fetch error:', err)
      setError(err instanceof Error ? err.message : 'Failed to fetch menu')
    } finally {
      setIsLoading(false)
    }
  }

  const refetch = () => {
    fetchMenu()
  }

  return {
    menuItems,
    isLoading,
    error,
    refetch
  }
}
