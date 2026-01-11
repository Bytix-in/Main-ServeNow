'use client'

import { useEffect } from 'react'
import { SessionManager, SessionType } from '@/lib/session-manager'

interface SessionGuardProps {
  expectedSessionType: SessionType
  children: React.ReactNode
  onSessionCleared?: () => void
}

/**
 * SessionGuard component ensures session isolation between different user interfaces
 */
export default function SessionGuard({ 
  expectedSessionType, 
  children, 
  onSessionCleared 
}: SessionGuardProps) {
  useEffect(() => {
    // Initialize the correct session type and clear incompatible sessions
    switch (expectedSessionType) {
      case 'customer':
        SessionManager.initializeCustomerSession()
        break
      case 'waiter':
        SessionManager.initializeWaiterSession()
        break
      case 'admin':
        SessionManager.initializeAdminSession()
        break
      default:
        SessionManager.clearAllSessions()
    }
    
    // Notify parent component if session was cleared
    if (onSessionCleared) {
      const wasCleared = !SessionManager.isSessionCompatible(expectedSessionType)
      if (wasCleared) {
        onSessionCleared()
      }
    }
  }, [expectedSessionType, onSessionCleared])
  
  // Monitor session changes and clear incompatible sessions
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'session_type') {
        const newSessionType = e.newValue as SessionType
        if (newSessionType && newSessionType !== expectedSessionType) {
          console.log('Detected incompatible session change, clearing...')
          SessionManager.clearIncompatibleSessions(expectedSessionType)
        }
      }
    }
    
    window.addEventListener('storage', handleStorageChange)
    return () => window.removeEventListener('storage', handleStorageChange)
  }, [expectedSessionType])
  
  return <>{children}</>
}