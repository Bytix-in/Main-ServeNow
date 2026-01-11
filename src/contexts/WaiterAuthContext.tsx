'use client'

import React, { createContext, useContext, useState, useEffect } from 'react'
import { WaiterAuthContextType } from '@/types/waiter.types'
import { WaiterAccount } from '@/types/waiter.types'

const WaiterAuthContext = createContext<WaiterAuthContextType | undefined>(undefined)

export function WaiterAuthProvider({ children }: { children: React.ReactNode }) {
  const [waiter, setWaiter] = useState<WaiterAccount | null>(null)
  const [sessionToken, setSessionToken] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  // Load session from localStorage on mount
  useEffect(() => {
    const loadSession = async () => {
      try {
        const storedToken = localStorage.getItem('waiter_session_token')
        const storedWaiter = localStorage.getItem('waiter_data')

        if (storedToken && storedWaiter) {
          // Set the stored data first
          setSessionToken(storedToken)
          setWaiter(JSON.parse(storedWaiter))
          
          // Verify session is still valid
          const isValid = await verifySession()
          
          if (!isValid) {
            // Clear invalid session
            setSessionToken(null)
            setWaiter(null)
            localStorage.removeItem('waiter_session_token')
            localStorage.removeItem('waiter_data')
          }
        }
      } catch (error) {
        console.error('Session load error:', error)
        // Clear corrupted session data
        setSessionToken(null)
        setWaiter(null)
        localStorage.removeItem('waiter_session_token')
        localStorage.removeItem('waiter_data')
      } finally {
        setIsLoading(false)
      }
    }

    loadSession()
  }, [])

  const login = async (waiterId: string, password: string) => {
    try {
      const response = await fetch('/api/auth/waiter', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          action: 'login',
          waiter_id: waiterId,
          password
        })
      })

      const data = await response.json()

      if (!data.success) {
        return {
          success: false,
          error: data.error || 'Login failed'
        }
      }

      // Store session
      setSessionToken(data.session_token)
      setWaiter(data.waiter)
      localStorage.setItem('waiter_session_token', data.session_token)
      localStorage.setItem('waiter_data', JSON.stringify(data.waiter))

      return {
        success: true,
        waiter: data.waiter,
        session_token: data.session_token,
        expires_at: data.expires_at
      }
    } catch (error) {
      console.error('Login error:', error)
      return {
        success: false,
        error: 'Network error. Please try again.'
      }
    }
  }

  const logout = async () => {
    try {
      if (sessionToken) {
        await fetch('/api/auth/waiter', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            action: 'logout',
            session_token: sessionToken
          })
        })
      }
    } catch (error) {
      console.error('Logout error:', error)
    } finally {
      // Clear local state
      setWaiter(null)
      setSessionToken(null)
      localStorage.removeItem('waiter_session_token')
      localStorage.removeItem('waiter_data')
    }
  }

  const verifySession = async (): Promise<boolean> => {
    try {
      const storedToken = sessionToken || localStorage.getItem('waiter_session_token')
      
      if (!storedToken) {
        return false
      }

      const response = await fetch(`/api/auth/waiter?session=${storedToken}`)
      const data = await response.json()

      if (data.success) {
        setSessionToken(storedToken)
        setWaiter(data.waiter)
        localStorage.setItem('waiter_data', JSON.stringify(data.waiter))
        return true
      }

      return false
    } catch (error) {
      console.error('Session verification error:', error)
      return false
    }
  }

  const value: WaiterAuthContextType = {
    waiter,
    sessionToken,
    isLoading,
    login,
    logout,
    verifySession
  }

  return (
    <WaiterAuthContext.Provider value={value}>
      {children}
    </WaiterAuthContext.Provider>
  )
}

export function useWaiterAuth() {
  const context = useContext(WaiterAuthContext)
  if (context === undefined) {
    throw new Error('useWaiterAuth must be used within a WaiterAuthProvider')
  }
  return context
}
