'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import OffersManagement from '@/components/restaurant/OffersManagement'

export default function RestaurantOffersPage() {
  const { user, loading } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (!loading && (!user || user.role !== 'restaurant')) {
      router.push('/auth/restaurant-login')
    }
  }, [user, loading, router])

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  if (!user || user.role !== 'restaurant') {
    return null
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <OffersManagement />
    </div>
  )
}