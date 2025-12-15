'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { UserCheck, Loader2, Eye, EyeOff } from 'lucide-react'
import { useWaiterAuth } from '@/contexts/WaiterAuthContext'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Label } from '@/components/ui/Label'
import Link from 'next/link'

export default function WaiterLoginPage() {
  const router = useRouter()
  const { login } = useWaiterAuth()
  
  const [waiterId, setWaiterId] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setIsLoading(true)

    try {
      const result = await login(waiterId, password)

      if (result.success) {
        // Redirect to dashboard
        router.push('/waiter/dashboard')
      } else {
        setError(result.error || 'Login failed')
      }
    } catch (err) {
      setError('An error occurred. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="max-w-md w-full space-y-8"
      >
        {/* Header */}
        <div className="text-center">
          <div className="flex justify-center mb-6">
            <div className="w-16 h-16 bg-green-600 rounded-2xl flex items-center justify-center">
              <UserCheck className="w-8 h-8 text-white" />
            </div>
          </div>
          <h2 className="text-3xl font-bold text-gray-900 mb-2">
            Waiter Login
          </h2>
          <p className="text-gray-600">
            Access your waiter portal with your credentials
          </p>
        </div>

        {/* Login Form */}
        <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-200">
          <form onSubmit={handleSubmit} className="space-y-6">
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
                {error}
              </div>
            )}

            <div>
              <Label htmlFor="waiterId">Waiter ID</Label>
              <Input
                id="waiterId"
                type="text"
                value={waiterId}
                onChange={(e) => setWaiterId(e.target.value)}
                placeholder="Enter your waiter ID"
                disabled={isLoading}
                required
                autoFocus
              />
            </div>

            <div>
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="pr-10"
                  disabled={isLoading}
                  required
                />
                <button
                  type="button"
                  className="absolute inset-y-0 right-0 pr-3 flex items-center"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4 text-gray-400" />
                  ) : (
                    <Eye className="h-4 w-4 text-gray-400" />
                  )}
                </button>
              </div>
            </div>

            <Button
              type="submit"
              disabled={isLoading}
              className="w-full bg-green-600 hover:bg-green-700 text-white"
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Signing in...
                </>
              ) : (
                'Sign In to Waiter Portal'
              )}
            </Button>
          </form>

          {/* Help Links */}
          <div className="mt-6 text-center space-y-2">
            <p className="text-sm text-gray-600">
              Don't have waiter credentials?{' '}
              <Link href="/contact" className="text-green-600 font-medium hover:underline">
                Contact Support
              </Link>
            </p>
            <p className="text-sm text-gray-600">
              <Link href="/access" className="text-green-600 font-medium hover:underline">
                ← Back to Access Portal
              </Link>
            </p>
          </div>
        </div>

        {/* Help Information */}
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
          <h3 className="text-sm font-medium text-gray-800 mb-2">Need Help?</h3>
          <div className="text-sm text-gray-700 space-y-1">
            <p>Contact your restaurant manager to get your waiter login credentials.</p>
            <p className="text-xs text-gray-600 mt-2">
              Your waiter ID and password are provided when your account is created by the restaurant.
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  )
}
