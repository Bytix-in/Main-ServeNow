'use client'

import { ReactNode, useState, useEffect } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import Footer from '@/components/Footer'
import WhatsAppPopup from '@/components/WhatsAppPopup'
import { Menu, X } from 'lucide-react'

export default function PublicLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const [scrolled, setScrolled] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    let ticking = false
    const handleScroll = () => {
      if (!ticking) {
        requestAnimationFrame(() => {
          setScrolled(window.scrollY > 50)
          ticking = false
        })
        ticking = true
      }
    }
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Element
      if (mobileMenuOpen && !target.closest('header')) {
        setMobileMenuOpen(false)
      }
    }
    if (mobileMenuOpen) {
      document.addEventListener('click', handleClickOutside)
      return () => document.removeEventListener('click', handleClickOutside)
    }
  }, [mobileMenuOpen])

  const isActivePath = (path: string) => {
    return mounted && pathname === path
  }

  return (
    <div className="min-h-screen bg-white font-sans text-slate-900 selection:bg-blue-100 selection:text-blue-900">
      <header className="fixed top-0 left-0 right-0 z-50 transition-all duration-300 pointer-events-none">
        <div
          className={`mx-auto transition-all duration-500 ease-[cubic-bezier(0.19,1,0.22,1)] pointer-events-auto ${scrolled
            ? 'mt-4 max-w-6xl bg-white/80 backdrop-blur-xl rounded-full shadow-lg border border-white/40 ring-1 ring-black/5'
            : 'max-w-full bg-white/0 border-b border-transparent py-2'
            }`}
        >
          <div className={`px-4 sm:px-8 transition-all duration-300 ${scrolled ? 'py-2' : 'py-4'}`}>
            <nav className="flex items-center justify-between">
              {/* Logo */}
              <div className="flex items-center">
                <Link href="/" className="cursor-pointer flex items-center gap-2 group">
                  <div className="w-10 h-10 relative group-hover:rotate-12 transition-transform duration-300">
                    <Image
                      src="/Logo-White2.png"
                      alt="ServeNow Logo"
                      fill
                      className="object-contain"
                    />
                  </div>
                  <span className={`text-xl font-bold tracking-tight transition-colors duration-300 ${scrolled ? 'text-slate-900' : 'text-slate-900'}`}>ServeNow</span>
                </Link>
              </div>

              {/* Desktop Nav */}
              <div className="hidden md:flex items-center bg-slate-100/50 rounded-full px-2 py-1 border border-slate-200/50 backdrop-blur-sm">
                {['Home', 'Features', 'Pricing', 'Blogs', 'Contact'].map((item) => {
                  const path = item === 'Home' ? '/' : `/${item.toLowerCase()}`
                  const active = isActivePath(path)

                  return (
                    <Link
                      key={item}
                      href={path}
                      className={`px-5 py-2 rounded-full text-sm font-medium transition-all duration-300 ${active
                        ? 'bg-white text-slate-900 shadow-sm ring-1 ring-black/5'
                        : 'text-slate-500 hover:text-slate-900 hover:bg-white/50'
                        }`}
                    >
                      {item}
                    </Link>
                  )
                })}
              </div>

              {/* CTA Button */}
              <div className="hidden md:flex items-center gap-4">

                <Link
                  href="/access"
                  className="bg-slate-900 text-white px-5 py-2.5 rounded-full text-sm font-bold shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition-all duration-300 ring-4 ring-slate-100 ring-offset-2 ring-offset-white"
                >
                  Get Started
                </Link>
              </div>

              {/* Mobile Menu Toggle */}
              <div className="md:hidden">
                <button
                  onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                  className="p-2 text-slate-900 hover:bg-slate-100 rounded-full transition-colors"
                >
                  {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
                </button>
              </div>
            </nav>
          </div>
        </div>

        {/* Mobile Menu Overlay */}
        <div
          className={`md:hidden fixed inset-0 z-40 bg-white/95 backdrop-blur-2xl transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] ${mobileMenuOpen ? 'clip-path-full opacity-100' : 'clip-path-none opacity-0 pointer-events-none'
            }`}
          style={{ clipPath: mobileMenuOpen ? 'circle(150% at 100% 0)' : 'circle(0% at 100% 0)' }}
        >
          <div className="flex flex-col items-center justify-center h-full space-y-8 p-6">
            {['Home', 'Features', 'Pricing', 'Blogs', 'Contact'].map((item, i) => {
              const path = item === 'Home' ? '/' : `/${item.toLowerCase()}`
              return (
                <Link
                  key={item}
                  href={path}
                  onClick={() => setMobileMenuOpen(false)}
                  className="text-3xl font-bold text-slate-900 hover:text-blue-600 transition-colors"
                >
                  {item}
                </Link>
              )
            })}
            <div className="w-full max-w-xs pt-8 border-t border-slate-100">
              <Link
                href="/access"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center justify-center w-full bg-blue-600 text-white py-4 rounded-xl text-lg font-bold shadow-xl shadow-blue-500/30"
              >
                Get Started Now
              </Link>
            </div>
          </div>
        </div>
      </header>

      <main className="pt-0">{children}</main>

      <Footer />
      <WhatsAppPopup />
    </div>
  )
}