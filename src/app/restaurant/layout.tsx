'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  Home,
  ShoppingBag,
  Utensils,
  MessageSquare,
  HelpCircle,
  CreditCard,
  Menu,
  BarChart3,
  X,
  Settings,
  Users,
  ChevronDown,
  ChevronRight
} from 'lucide-react'
import { RestaurantProtectedRoute } from '@/components/auth/RestaurantProtectedRoute'
import { useAuth } from '@/contexts/AuthContext'
import GlobalOrderNotifications from '@/components/restaurant/GlobalOrderNotifications'
import KOTAutoPrint from '@/components/restaurant/KOTAutoPrint'
import { RedirectCheck } from './redirect-check'

export default function RestaurantLayout({
  children,
}: {
  children: React.ReactNode
}) {
  // Immediate redirect for subdomain root - runs before anything else
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const hostname = window.location.hostname
      const pathname = window.location.pathname

      // If on restaurants subdomain at /restaurant path (which is root after rewrite)
      if (
        (hostname === 'restaurants.servenow.in' || hostname.startsWith('restaurants.localhost')) &&
        pathname === '/restaurant'
      ) {
        console.log('🔄 Layout redirect: restaurants subdomain /restaurant → /restaurants page')
        if (hostname.includes('servenow.in')) {
          window.location.replace('https://www.servenow.in/restaurants')
        } else {
          window.location.replace('http://localhost:3000/restaurants')
        }
      }
    }
  }, [])

  return (
    <>
      <RedirectCheck />
      <RestaurantProtectedRoute>
        <RestaurantLayoutContent>
          {children}
        </RestaurantLayoutContent>
        <GlobalOrderNotifications />
        <KOTAutoPrint />
      </RestaurantProtectedRoute>
    </>
  )
}

function RestaurantLayoutContent({
  children,
}: {
  children: React.ReactNode
}) {
  const pathname = usePathname()
  const { user, signOut } = useAuth()
  const [collapsed, setCollapsed] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [waitersDropdownOpen, setWaitersDropdownOpen] = useState(false)

  // Initialize sidebar state based on screen size
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 768) {
        setMobileMenuOpen(false)
        // Keep sidebar expanded by default on desktop
      } else {
        setCollapsed(false) // Reset collapsed state on mobile
      }
    }

    // Set initial state
    handleResize()

    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  // Close mobile menu when route changes
  useEffect(() => {
    setMobileMenuOpen(false)
  }, [pathname])



  return (
    <div className="flex min-h-screen bg-gray-100 font-sans">
      {/* Mobile Menu Button */}
      <button
        className="md:hidden fixed top-4 left-4 z-50 p-2 bg-white rounded-lg shadow-lg border"
        onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
        aria-label="Toggle mobile menu"
      >
        {mobileMenuOpen ? (
          <X className="w-6 h-6 text-gray-600" />
        ) : (
          <Menu className="w-6 h-6 text-gray-600" />
        )}
      </button>

      {/* Mobile Overlay */}
      {mobileMenuOpen && (
        <div
          className="md:hidden fixed inset-0 bg-black bg-opacity-50 z-40"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`
        fixed left-0 top-0 h-full transition-all duration-300 bg-white shadow-lg border-r flex flex-col z-40 rounded-r-3xl
        ${collapsed ? 'md:w-16' : 'md:w-56'}
        ${mobileMenuOpen ? 'w-64 translate-x-0' : 'w-64 -translate-x-full md:translate-x-0'}
      `}>
        <div className="p-6 border-b flex items-center gap-3">
          <button
            className="hidden md:block p-1 rounded-full hover:bg-gray-100 transition cursor-pointer"
            onClick={() => setCollapsed(!collapsed)}
            aria-label="Toggle sidebar"
            type="button"
          >
            <Menu className="w-6 h-6 text-gray-500" />
          </button>
          {(!collapsed || mobileMenuOpen) && (
            <img
              src="/Logo-White2.png"
              alt="ServeNow Logo"
              className="w-12 h-12"
            />
          )}
        </div>
        {/* User Profile */}
        <div className={`p-4 border-b flex items-center gap-2 ${collapsed && !mobileMenuOpen ? 'justify-center' : ''}`}>
          <div className="w-8 h-8 rounded-full bg-gray-200 overflow-hidden flex items-center justify-center">
            <span className="text-xs text-gray-600 font-semibold">
              {user?.restaurantName ? user.restaurantName.substring(0, 2).toUpperCase() : 'RM'}
            </span>
          </div>
          {(!collapsed || mobileMenuOpen) && (
            <div className="flex-1">
              <p className="text-sm font-medium">{user?.restaurantName || 'Restaurant'}</p>
              <p className="text-xs text-gray-500">Restaurant</p>
            </div>
          )}
        </div>
        {/* Navigation */}
        <nav className="flex-1 py-4">
          <div className="space-y-1 px-2">
            <Link
              href="/restaurant"
              className={`flex items-center gap-3 px-2 py-2 rounded-xl transition cursor-pointer ${pathname === '/restaurant' ? 'bg-gray-200 text-gray-900 shadow-sm' : 'text-gray-600 hover:bg-gray-100'} ${collapsed ? 'md:justify-center' : ''}`}
            >
              <Home className="w-5 h-5 flex-shrink-0" />
              {(!collapsed || mobileMenuOpen) && <span className="text-sm font-medium">Dashboard</span>}
            </Link>

            <Link
              href="/restaurant/orders"
              className={`flex items-center gap-3 px-2 py-2 rounded-xl transition cursor-pointer ${pathname === '/restaurant/orders' ? 'bg-gray-200 text-gray-900 shadow-sm' : 'text-gray-600 hover:bg-gray-100'} ${collapsed ? 'md:justify-center' : ''}`}
            >
              <ShoppingBag className="w-5 h-5 flex-shrink-0" />
              {(!collapsed || mobileMenuOpen) && <span className="text-sm font-medium">Orders</span>}
            </Link>

            <Link
              href="/restaurant/menu"
              className={`flex items-center gap-3 px-2 py-2 rounded-xl transition cursor-pointer ${pathname === '/restaurant/menu' ? 'bg-gray-200 text-gray-900 shadow-sm' : 'text-gray-600 hover:bg-gray-100'} ${collapsed ? 'md:justify-center' : ''}`}
            >
              <Utensils className="w-5 h-5 flex-shrink-0" />
              {(!collapsed || mobileMenuOpen) && <span className="text-sm font-medium">Food Menu</span>}
            </Link>

            <Link
              href="/restaurant/dish"
              className={`flex items-center gap-3 px-2 py-2 rounded-xl transition cursor-pointer ${pathname === '/restaurant/dish' ? 'bg-gray-200 text-gray-900 shadow-sm' : 'text-gray-600 hover:bg-gray-100'} ${collapsed ? 'md:justify-center' : ''}`}
            >
              <Utensils className="w-5 h-5 flex-shrink-0" />
              {(!collapsed || mobileMenuOpen) && <span className="text-sm font-medium">Dish</span>}
            </Link>

            <Link
              href="/restaurant/offers"
              className={`flex items-center gap-3 px-2 py-2 rounded-xl transition cursor-pointer ${pathname === '/restaurant/offers' ? 'bg-gray-200 text-gray-900 shadow-sm' : 'text-gray-600 hover:bg-gray-100'} ${collapsed ? 'md:justify-center' : ''}`}
            >
              <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
              </svg>
              {(!collapsed || mobileMenuOpen) && <span className="text-sm font-medium">Offers</span>}
            </Link>

            <Link
              href="/restaurant/inventory"
              className={`flex items-center gap-3 px-2 py-2 rounded-xl transition cursor-pointer ${pathname === '/restaurant/inventory' ? 'bg-gray-200 text-gray-900 shadow-sm' : 'text-gray-600 hover:bg-gray-100'} ${collapsed ? 'md:justify-center' : ''}`}
            >
              <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7h18M3 12h18M3 17h18" />
              </svg>
              {(!collapsed || mobileMenuOpen) && <span className="text-sm font-medium">Inventory</span>}
            </Link>

            <Link
              href="/restaurant/tables"
              className={`flex items-center gap-3 px-2 py-2 rounded-xl transition cursor-pointer ${pathname === '/restaurant/tables' ? 'bg-gray-200 text-gray-900 shadow-sm' : 'text-gray-600 hover:bg-gray-100'} ${collapsed ? 'md:justify-center' : ''}`}
            >
              <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M3 14h18m-9-4v8m-7 0h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
              {(!collapsed || mobileMenuOpen) && <span className="text-sm font-medium">Tables</span>}
            </Link>

            <Link
              href="/restaurant/upi-settings"
              className={`flex items-center gap-3 px-2 py-2 rounded-xl transition cursor-pointer ${pathname === '/restaurant/upi-settings' ? 'bg-gray-200 text-gray-900 shadow-sm' : 'text-gray-600 hover:bg-gray-100'} ${collapsed ? 'md:justify-center' : ''}`}
            >
              <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" />
              </svg>
              {(!collapsed || mobileMenuOpen) && <span className="text-sm font-medium">UPI Settings</span>}
            </Link>

            <Link
              href="/restaurant/analytics"
              className={`flex items-center gap-3 px-2 py-2 rounded-xl transition cursor-pointer ${pathname === '/restaurant/analytics' ? 'bg-gray-200 text-gray-900 shadow-sm' : 'text-gray-600 hover:bg-gray-100'} ${collapsed ? 'md:justify-center' : ''}`}
            >
              <BarChart3 className="w-5 h-5 flex-shrink-0" />
              {(!collapsed || mobileMenuOpen) && <span className="text-sm font-medium">Report</span>}
            </Link>

            {/* Waiters Section with Dropdown */}
            <div className="space-y-1">
              <button
                onClick={() => setWaitersDropdownOpen(!waitersDropdownOpen)}
                className={`flex items-center justify-between w-full px-2 py-2 rounded-xl transition cursor-pointer ${pathname?.startsWith('/restaurant/waiters') ? 'bg-gray-200 text-gray-900 shadow-sm' : 'text-gray-600 hover:bg-gray-100'} ${collapsed ? 'md:justify-center' : ''}`}
              >
                <div className="flex items-center gap-3">
                  <Users className="w-5 h-5 flex-shrink-0" />
                  {(!collapsed || mobileMenuOpen) && <span className="text-sm font-medium">Manage Waiters</span>}
                </div>
                {(!collapsed || mobileMenuOpen) && (
                  waitersDropdownOpen ?
                    <ChevronDown className="w-4 h-4 flex-shrink-0" /> :
                    <ChevronRight className="w-4 h-4 flex-shrink-0" />
                )}
              </button>

              {/* Dropdown Menu */}
              {waitersDropdownOpen && (!collapsed || mobileMenuOpen) && (
                <div className="ml-8 space-y-1">
                  <Link
                    href="/restaurant/waiters"
                    className={`flex items-center gap-3 px-2 py-2 rounded-xl transition cursor-pointer ${pathname === '/restaurant/waiters' ? 'bg-gray-200 text-gray-900 shadow-sm' : 'text-gray-600 hover:bg-gray-100'}`}
                  >
                    <Users className="w-4 h-4 flex-shrink-0" />
                    <span className="text-sm font-medium">Waiter List</span>
                  </Link>

                  <Link
                    href="/restaurant/waiters/analytics"
                    className={`flex items-center gap-3 px-2 py-2 rounded-xl transition cursor-pointer ${pathname === '/restaurant/waiters/analytics' ? 'bg-gray-200 text-gray-900 shadow-sm' : 'text-gray-600 hover:bg-gray-100'}`}
                  >
                    <BarChart3 className="w-4 h-4 flex-shrink-0" />
                    <span className="text-sm font-medium">Waiter Analytics</span>
                  </Link>
                </div>
              )}
            </div>

          </div>
          <div className={`mt-6 px-4 ${collapsed && !mobileMenuOpen ? 'hidden' : ''}`}>
            {(!collapsed || mobileMenuOpen) && (
              <p className="text-xs font-medium text-gray-500 mb-2">Others</p>
            )}
            <div className="space-y-1">
              <Link
                href="/restaurant/settings"
                className={`flex items-center gap-3 px-2 py-2 rounded-xl transition cursor-pointer ${pathname === '/restaurant/settings' ? 'bg-gray-200 text-gray-900 shadow-sm' : 'text-gray-600 hover:bg-gray-100'} ${collapsed ? 'md:justify-center' : ''}`}
              >
                <Settings className="w-5 h-5 flex-shrink-0" />
                {(!collapsed || mobileMenuOpen) && <span className="text-sm font-medium">Settings</span>}
              </Link>

              <Link
                href="/restaurant/support"
                className={`flex items-center gap-3 px-2 py-2 rounded-xl transition cursor-pointer ${pathname === '/restaurant/support' ? 'bg-gray-200 text-gray-900 shadow-sm' : 'text-gray-600 hover:bg-gray-100'} ${collapsed ? 'md:justify-center' : ''}`}
              >
                <HelpCircle className="w-5 h-5 flex-shrink-0" />
                {(!collapsed || mobileMenuOpen) && <span className="text-sm font-medium">Support</span>}
              </Link>

              <button
                onClick={signOut}
                className={`flex items-center gap-3 px-2 py-2 rounded-xl text-red-600 hover:bg-red-50 transition cursor-pointer w-full text-left ${collapsed ? 'md:justify-center' : ''}`}
              >
                <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                </svg>
                {(!collapsed || mobileMenuOpen) && <span className="text-sm font-medium">Logout</span>}
              </button>
            </div>
          </div>
        </nav>
      </aside>
      {/* Main Content */}
      <main className={`
        flex-1 flex flex-col transition-all duration-300 ml-0
        ${collapsed ? 'md:ml-16' : 'md:ml-56'}
      `}>
        {/* Page Content */}
        <section className="flex-1 p-2 pt-16 md:p-4 md:pt-4">
          {children}
        </section>
      </main>
    </div>
  )
}