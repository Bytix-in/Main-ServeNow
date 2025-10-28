import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

export function middleware(request: NextRequest) {
  const hostname = request.headers.get('host') || ''
  const url = request.nextUrl.clone()

  // Handle restaurant subdomain (restaurants.servenow.in or restaurants.localhost)
  if (
    hostname === 'restaurants.servenow.in' ||
    hostname.startsWith('restaurants.localhost')
  ) {
    // If already on /restaurant path, continue
    if (url.pathname.startsWith('/restaurant')) {
      return NextResponse.next()
    }

    // Rewrite root to /restaurant
    if (url.pathname === '/') {
      url.pathname = '/restaurant'
      return NextResponse.rewrite(url)
    }

    // Rewrite other paths to /restaurant/*
    url.pathname = `/restaurant${url.pathname}`
    return NextResponse.rewrite(url)
  }

  // Handle main domain - redirect /restaurant to subdomain
  // Redirects: www.servenow.in/restaurant -> restaurants.servenow.in
  if (
    (hostname === 'www.servenow.in' || 
     hostname === 'servenow.in' || 
     hostname === 'localhost:3000' ||
     hostname === 'localhost') &&
    url.pathname.startsWith('/restaurant')
  ) {
    const restaurantUrl = new URL(url)
    
    // Set subdomain host (without www.)
    if (hostname.includes('servenow.in')) {
      restaurantUrl.host = 'restaurants.servenow.in'
    } else {
      // For localhost, use restaurants.localhost with same port
      const port = hostname.includes(':') ? hostname.split(':')[1] : '3000'
      restaurantUrl.host = `restaurants.localhost:${port}`
    }
    
    // Remove /restaurant from path
    restaurantUrl.pathname = url.pathname.replace('/restaurant', '') || '/'
    
    // Preserve query parameters
    restaurantUrl.search = url.search
    
    return NextResponse.redirect(restaurantUrl, 301) // 301 = Permanent redirect
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public files (images, etc)
     */
    '/((?!api|_next/static|_next/image|favicon.ico|.*\\..*|sw.js).*)',
  ],
}
