'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useWaiterAuth } from '@/contexts/WaiterAuthContext'

export default function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const { waiter, sessionToken, isLoading } = useWaiterAuth()

  useEffect(() => {
    if (!isLoading && (!waiter || !sessionToken)) {
      router.push('/waiter/login')
    }
  }, [waiter, sessionToken, isLoading, router])

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4" />
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    )
  }

  if (!waiter || !sessionToken) {
    return null
  }

  return <>{children}</>
}
