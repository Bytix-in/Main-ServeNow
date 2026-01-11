// Session Manager - Handles session isolation between different user types

export type SessionType = 'customer' | 'waiter' | 'admin' | null

export class SessionManager {
  private static readonly SESSION_TYPE_KEY = 'session_type'
  private static readonly SUPABASE_AUTH_KEY = 'supabase-auth-token'
  
  /**
   * Set the current session type
   */
  static setSessionType(type: SessionType): void {
    if (typeof window === 'undefined') return
    
    if (type) {
      localStorage.setItem(this.SESSION_TYPE_KEY, type)
      document.cookie = `session_type=${type}; path=/; max-age=86400` // 24 hours
    } else {
      localStorage.removeItem(this.SESSION_TYPE_KEY)
      document.cookie = `session_type=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT`
    }
  }
  
  /**
   * Get the current session type
   */
  static getSessionType(): SessionType {
    if (typeof window === 'undefined') return null
    
    // Check localStorage first
    const stored = localStorage.getItem(this.SESSION_TYPE_KEY) as SessionType
    if (stored) return stored
    
    // Check cookies as fallback
    const cookies = document.cookie.split(';')
    const sessionCookie = cookies.find(c => c.trim().startsWith('session_type='))
    if (sessionCookie) {
      const value = sessionCookie.split('=')[1] as SessionType
      return value || null
    }
    
    return null
  }
  
  /**
   * Clear all session data
   */
  static clearAllSessions(): void {
    if (typeof window === 'undefined') return
    
    // Clear localStorage (but preserve waiter session data)
    const waiterToken = localStorage.getItem('waiter_session_token')
    const waiterData = localStorage.getItem('waiter_data')
    
    localStorage.removeItem(this.SESSION_TYPE_KEY)
    localStorage.removeItem('admin_session')
    localStorage.removeItem('supabase.auth.token')
    
    // Clear sessionStorage
    sessionStorage.clear()
    
    // Clear cookies
    const cookiesToClear = [
      'session_type',
      'supabase-auth-token',
      'sb-access-token',
      'sb-refresh-token',
      'supabase-auth-token-code-verifier'
    ]
    
    cookiesToClear.forEach(cookieName => {
      document.cookie = `${cookieName}=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT`
      document.cookie = `${cookieName}=; path=/; domain=${window.location.hostname}; expires=Thu, 01 Jan 1970 00:00:00 GMT`
    })
    
    // Restore waiter session data if it existed
    if (waiterToken) {
      localStorage.setItem('waiter_session_token', waiterToken)
    }
    if (waiterData) {
      localStorage.setItem('waiter_data', waiterData)
    }
  }
  
  /**
   * Clear sessions that are incompatible with the current context
   */
  static clearIncompatibleSessions(currentContext: SessionType): void {
    if (typeof window === 'undefined') return
    
    const currentSession = this.getSessionType()
    
    if (currentSession && currentSession !== currentContext) {
      console.log(`Clearing incompatible session: ${currentSession} (expected: ${currentContext})`)
      this.clearAllSessions()
      this.setSessionType(currentContext)
    }
  }
  
  /**
   * Validate if current session is compatible with the given context
   */
  static isSessionCompatible(expectedContext: SessionType): boolean {
    const currentSession = this.getSessionType()
    
    // No session is always compatible with customer context
    if (expectedContext === 'customer' && !currentSession) {
      return true
    }
    
    // Exact match required for waiter/admin contexts
    return currentSession === expectedContext
  }
  
  /**
   * Initialize session for customer interface
   */
  static initializeCustomerSession(): void {
    this.clearIncompatibleSessions('customer')
    // Don't set session type for customers (they don't need authentication)
  }
  
  /**
   * Initialize session for waiter interface
   */
  static initializeWaiterSession(): void {
    // Don't clear waiter sessions - they use their own authentication system
    // Just ensure we don't have conflicting customer sessions
    const currentSession = this.getSessionType()
    if (currentSession === 'customer') {
      this.clearAllSessions()
    }
    // Don't set session_type for waiters - they use their own token system
  }
  
  /**
   * Initialize session for admin interface
   */
  static initializeAdminSession(): void {
    this.clearIncompatibleSessions('admin')
    this.setSessionType('admin')
  }
}