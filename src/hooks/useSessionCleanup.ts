'use client'

import { useEffect } from 'react'
import { SessionManager } from '@/lib/session-manager'

/**
 * Hook to automatically clean up incompatible sessions
 */
export function useSessionCleanup(expectedSessionType: 'customer' | 'waiter' | 'admin' | null = 'customer') {
  useEffect(() => {
    // Clean up incompatible sessions on mount
    if (expectedSessionType === 'customer') {
      SessionManager.initializeCustomerSession()
    }
    
    // Listen for session cleared header from middleware
    const handleSessionCleared = () => {
      if (document.querySelector('meta[name="session-cleared"]')) {
        console.log('🧹 Session cleared by middleware, cleaning up client-side')
        SessionManager.clearAllSessions()
        
        // Remove the meta tag
        const meta = document.querySelector('meta[name="session-cleared"]')
        if (meta) {
          meta.remove()
        }
      }
    }
    
    // Check for session cleared header
    handleSessionCleared()
    
    // Monitor for navigation events that might indicate session issues
    const handleBeforeUnload = () => {
      // Clean up any pending session data
      if (expectedSessionType === 'customer') {
        const currentSession = SessionManager.getSessionType()
        if (currentSession && currentSession !== 'customer') {
          SessionManager.clearAllSessions()
        }
      }
    }
    
    window.addEventListener('beforeunload', handleBeforeUnload)
    
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload)
    }
  }, [expectedSessionType])
  
  // Return cleanup function for manual use
  return {
    clearSessions: () => SessionManager.clearAllSessions(),
    isSessionCompatible: (type: 'customer' | 'waiter' | 'admin' | null) => 
      SessionManager.isSessionCompatible(type)
  }
}