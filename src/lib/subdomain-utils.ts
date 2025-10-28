/**
 * Subdomain utility functions for handling restaurant subdomain URLs
 */

/**
 * Get the restaurant dashboard URL
 * Returns subdomain URL in production, regular path in development
 */
export function getRestaurantUrl(path: string = ''): string {
  const restaurantUrl = process.env.NEXT_PUBLIC_RESTAURANT_URL || 'http://localhost:3000/restaurant'
  
  // Remove leading slash from path if present
  const cleanPath = path.startsWith('/') ? path.slice(1) : path
  
  // Combine URL and path
  return cleanPath ? `${restaurantUrl}${cleanPath}` : restaurantUrl
}

/**
 * Get the main app URL
 */
export function getMainAppUrl(path: string = ''): string {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
  
  // Remove leading slash from path if present
  const cleanPath = path.startsWith('/') ? path.slice(1) : path
  
  // Combine URL and path
  return cleanPath ? `${appUrl}/${cleanPath}` : appUrl
}

/**
 * Check if current hostname is the restaurant subdomain
 */
export function isRestaurantSubdomain(): boolean {
  if (typeof window === 'undefined') return false
  
  const hostname = window.location.hostname
  return hostname === 'restaurants.servenow.in' || hostname === 'restaurants.localhost'
}

/**
 * Check if current hostname is the main domain
 */
export function isMainDomain(): boolean {
  if (typeof window === 'undefined') return false
  
  const hostname = window.location.hostname
  return hostname === 'www.servenow.in' || 
         hostname === 'servenow.in' || 
         hostname === 'localhost'
}

/**
 * Get the current domain type
 */
export function getCurrentDomain(): 'restaurant' | 'main' | 'unknown' {
  if (isRestaurantSubdomain()) return 'restaurant'
  if (isMainDomain()) return 'main'
  return 'unknown'
}

/**
 * Redirect to restaurant subdomain
 */
export function redirectToRestaurantDashboard(path: string = ''): void {
  if (typeof window === 'undefined') return
  
  const url = getRestaurantUrl(path)
  window.location.href = url
}

/**
 * Redirect to main domain
 */
export function redirectToMainDomain(path: string = ''): void {
  if (typeof window === 'undefined') return
  
  const url = getMainAppUrl(path)
  window.location.href = url
}
