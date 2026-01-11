import { SessionManager } from './session-manager'

export interface ApiError {
  success: false
  error: string
  code?: string
}

export interface ApiResponse<T = any> {
  success: boolean
  data?: T
  error?: string
  code?: string
}

/**
 * Enhanced fetch wrapper that handles session conflicts and API errors
 */
export async function apiRequest<T = any>(
  url: string, 
  options: RequestInit = {}
): Promise<ApiResponse<T>> {
  try {
    const response = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
    })

    const data = await response.json()

    // Handle session conflicts
    if (data.code === 'SESSION_CONFLICT' || data.code === 'SESSION_CONTAMINATION') {
      console.warn('🔄 Session conflict detected, clearing sessions and retrying...')
      
      // Clear all sessions
      SessionManager.clearAllSessions()
      
      // Show user-friendly message
      throw new Error('Session conflict detected. Please refresh the page and try again.')
    }

    // Handle unauthorized access
    if (data.error?.includes('Unauthorized access')) {
      console.warn('🚫 Unauthorized access detected, clearing sessions...')
      
      // Clear all sessions
      SessionManager.clearAllSessions()
      
      // Show user-friendly message
      throw new Error('Access denied. Please refresh the page and try again.')
    }

    if (!response.ok) {
      throw new Error(data.error || `HTTP error! status: ${response.status}`)
    }

    return data
  } catch (error) {
    console.error('API request failed:', error)
    
    return {
      success: false,
      error: error instanceof Error ? error.message : 'An unexpected error occurred'
    }
  }
}

/**
 * Specific wrapper for customer order API calls
 */
export async function createCustomerOrder(orderData: any): Promise<ApiResponse> {
  // Ensure clean session before order creation
  const currentSession = SessionManager.getSessionType()
  if (currentSession && currentSession !== 'customer') {
    console.log('🧹 Clearing incompatible session before order creation')
    SessionManager.clearAllSessions()
  }

  return apiRequest('/api/create-cash-order', {
    method: 'POST',
    body: JSON.stringify(orderData),
  })
}

/**
 * Handle API errors with user-friendly messages
 */
export function handleApiError(error: any): string {
  if (typeof error === 'string') {
    return error
  }

  if (error?.code === 'SESSION_CONFLICT') {
    return 'Session conflict detected. Please refresh the page and try again.'
  }

  if (error?.code === 'SESSION_CONTAMINATION') {
    return 'Invalid session detected. Please refresh the page and try again.'
  }

  if (error?.error?.includes('Unauthorized access')) {
    return 'Access denied. Please refresh the page and try again.'
  }

  return error?.error || error?.message || 'An unexpected error occurred. Please try again.'
}