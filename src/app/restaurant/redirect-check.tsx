'use client'

import { useEffect } from 'react'

export function RedirectCheck() {
  useEffect(() => {
    // This runs as soon as possible
    const hostname = window.location.hostname
    const pathname = window.location.pathname
    
    console.log('🔍 Redirect check:', { hostname, pathname })
    
    // If on restaurants subdomain at root
    if (
      (hostname === 'restaurants.servenow.in' || hostname.startsWith('restaurants.localhost')) &&
      (pathname === '/' || pathname === '/restaurant')
    ) {
      console.log('🔄 REDIRECTING NOW!')
      const targetUrl = hostname.includes('servenow.in') 
        ? 'https://www.servenow.in/restaurants'
        : 'http://localhost:3000/restaurants'
      
      // Use replace to avoid back button issues
      window.location.replace(targetUrl)
    }
  }, [])

  return null
}
