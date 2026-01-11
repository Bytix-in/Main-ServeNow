import { NextRequest, NextResponse } from 'next/server'

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  const referer = request.headers.get('referer') || ''
  
  // Skip middleware for static files, Next.js internals, and specific paths
  if (
    pathname.startsWith('/_next/') ||
    pathname.startsWith('/api/_next/') ||
    pathname.startsWith('/favicon') ||
    pathname.startsWith('/public/') ||
    pathname.match(/\.(ico|png|jpg|jpeg|gif|svg|css|js|woff|woff2|ttf|eot)$/) ||
    pathname.includes('/auth/') ||
    pathname === '/waiter/login' ||
    pathname === '/admin/login'
  ) {
    return NextResponse.next()
  }
  
  // Only block waiter API calls from customer pages (main protection)
  if (pathname.startsWith('/api/waiter/')) {
    const isFromCustomerPage = referer.includes('/menu') || 
                              referer.includes('/customer') ||
                              referer.includes('[restaurant]')
    
    if (isFromCustomerPage) {
      console.warn('🚫 Blocked waiter API call from customer interface:', pathname)
      
      return NextResponse.json(
        { 
          success: false,
          error: 'Invalid API endpoint for customer interface. Please refresh the page and try again.',
          code: 'SESSION_CONTAMINATION'
        },
        { status: 403 }
      )
    }
  }
  
  // Clear incompatible sessions for customer pages only
  if (pathname.includes('/menu') || pathname.includes('/customer')) {
    const response = NextResponse.next()
    
    const sessionType = request.cookies.get('session_type')?.value
    
    // Only clear session_type cookie, not waiter tokens
    if (sessionType === 'waiter' || sessionType === 'admin') {
      console.log('🧹 Clearing session_type for customer page')
      response.cookies.delete('session_type')
    }
    
    return response
  }
  
  return NextResponse.next()
}

export const config = {
  matcher: [
    /*
     * Match all request paths except static files
     */
    '/((?!_next/static|_next/image|favicon.ico).*)',
  ],
}