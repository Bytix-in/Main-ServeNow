'use client'

import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { CreditCard, Settings, Eye, EyeOff, CheckCircle, XCircle } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Label } from '@/components/ui/Label'
import { useRestaurant } from '@/hooks/useRestaurant'
import { supabase } from '@/lib/supabase'

const paymentSettingsSchema = z.object({
  razorpay_test_key_id: z.string().optional(),
  razorpay_test_key_secret: z.string().optional(),
  razorpay_live_key_id: z.string().optional(),
  razorpay_live_key_secret: z.string().optional(),
  payment_mode: z.enum(['test', 'live']).default('test')
}).refine((data) => {
  // At least one set of credentials must be provided
  const hasTestCreds = data.razorpay_test_key_id && data.razorpay_test_key_secret
  const hasLiveCreds = data.razorpay_live_key_id && data.razorpay_live_key_secret
  return hasTestCreds || hasLiveCreds
}, {
  message: 'Please provide at least test or live credentials'
})

type PaymentSettingsFormValues = z.infer<typeof paymentSettingsSchema>

type PaymentSettings = {
  id?: string
  restaurant_id: string
  razorpay_test_key_id?: string | null
  razorpay_live_key_id?: string | null
  payment_mode?: string
  payment_gateway: string
  is_payment_enabled: boolean
  cash_payment_enabled?: boolean
}

export default function PaymentSettingsPage() {
  const [showSecret, setShowSecret] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [paymentSettings, setPaymentSettings] = useState<PaymentSettings | null>(null)
  const [testingConnection, setTestingConnection] = useState(false)
  const [connectionStatus, setConnectionStatus] = useState<'success' | 'error' | null>(null)

  const { restaurant, loading: restaurantLoading, error: restaurantError } = useRestaurant()

  const [paymentMode, setPaymentMode] = useState<'test' | 'live'>('test')

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isSubmitting }
  } = useForm<PaymentSettingsFormValues>({
    resolver: zodResolver(paymentSettingsSchema),
    defaultValues: {
      razorpay_test_key_id: '',
      razorpay_test_key_secret: '',
      razorpay_live_key_id: '',
      razorpay_live_key_secret: '',
      payment_mode: 'test'
    }
  })

  const watchedMode = watch('payment_mode')

  // Load existing payment settings
  useEffect(() => {
    if (!restaurant?.id) return

    const loadPaymentSettings = async () => {
      try {
        setLoading(true)
        
        const { data, error } = await supabase
          .from('payment_settings')
          .select('*')
          .eq('restaurant_id', restaurant.id)
          .single()

        if (error && error.code !== 'PGRST116') {
          console.error('Error loading payment settings:', error)
          return
        }

        if (data) {
          setPaymentSettings(data)
          setPaymentMode((data.payment_mode as 'test' | 'live') || 'test')
          reset({
            razorpay_test_key_id: data.razorpay_test_key_id || '',
            razorpay_test_key_secret: '', // Don't populate secret for security
            razorpay_live_key_id: data.razorpay_live_key_id || '',
            razorpay_live_key_secret: '', // Don't populate secret for security
            payment_mode: (data.payment_mode as 'test' | 'live') || 'test'
          })
        }
      } catch (error) {
        console.error('Error loading payment settings:', error)
      } finally {
        setLoading(false)
      }
    }

    loadPaymentSettings()
  }, [restaurant?.id, reset])

  const onSubmit = async (data: PaymentSettingsFormValues) => {
    if (!restaurant?.id) return

    try {
      setSaving(true)

      // Call API to save payment settings
      const response = await fetch('/api/payment-settings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          restaurant_id: restaurant.id,
          ...data
        })
      })

      if (!response.ok) {
        throw new Error('Failed to save payment settings')
      }

      const result = await response.json()
      setPaymentSettings(result.data)
      
      alert('Payment settings saved successfully!')
      
      // Clear the secret field for security
      reset({
        ...data,
        razorpay_key_secret: ''
      })

    } catch (error) {
      console.error('Error saving payment settings:', error)
      alert('Failed to save payment settings. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  const testConnection = async () => {
    if (!paymentSettings?.razorpay_key_id) {
      alert('Please save your payment settings first')
      return
    }

    try {
      setTestingConnection(true)
      setConnectionStatus(null)

      const response = await fetch('/api/test-payment-connection', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          restaurant_id: restaurant?.id
        })
      })

      const result = await response.json()

      if (result.success) {
        setConnectionStatus('success')
      } else {
        setConnectionStatus('error')
      }

    } catch (error) {
      console.error('Error testing connection:', error)
      setConnectionStatus('error')
    } finally {
      setTestingConnection(false)
    }
  }

  const togglePaymentStatus = async () => {
    if (!paymentSettings?.id) return

    try {
      const newStatus = !paymentSettings.is_payment_enabled

      const { error } = await supabase
        .from('payment_settings')
        .update({ 
          is_payment_enabled: newStatus,
          updated_at: new Date().toISOString()
        })
        .eq('id', paymentSettings.id)

      if (error) throw error

      setPaymentSettings(prev => prev ? { ...prev, is_payment_enabled: newStatus } : null)
      
      alert(`Online payments ${newStatus ? 'enabled' : 'disabled'} successfully!`)

    } catch (error) {
      console.error('Error updating payment status:', error)
      alert('Failed to update payment status')
    }
  }

  const toggleCashPaymentStatus = async () => {
    if (!paymentSettings?.id) return

    try {
      const newStatus = !paymentSettings.cash_payment_enabled

      const { error } = await supabase
        .from('payment_settings')
        .update({ 
          cash_payment_enabled: newStatus,
          updated_at: new Date().toISOString()
        })
        .eq('id', paymentSettings.id)

      if (error) throw error

      setPaymentSettings(prev => prev ? { ...prev, cash_payment_enabled: newStatus } : null)
      
      alert(`Cash payments ${newStatus ? 'enabled' : 'disabled'} successfully!`)

    } catch (error) {
      console.error('Error updating cash payment status:', error)
      alert('Failed to update cash payment status')
    }
  }

  if (restaurantLoading || loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading payment settings...</p>
        </div>
      </div>
    )
  }

  if (restaurantError) {
    const isAuthError = restaurantError?.includes('logged in') || restaurantError?.includes('session')
    
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-red-600 mb-2">
            {isAuthError ? 'Authentication Required' : 'Error'}
          </h1>
          <p className="text-gray-600">{restaurantError}</p>
          <div className="mt-4 space-x-4">
            {isAuthError ? (
              <Button onClick={() => window.location.href = '/auth/restaurant-login'}>
                Go to Login
              </Button>
            ) : (
              <Button onClick={() => window.location.reload()}>
                Retry
              </Button>
            )}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center gap-3 mb-8">
          <CreditCard className="w-8 h-8 text-blue-600" />
          <h1 className="text-3xl font-bold">Payment Settings</h1>
        </div>

        {/* Payment Status Card */}
        {!paymentSettings ? (
          <div className="bg-yellow-50 border border-yellow-200 p-6 rounded-lg mb-6">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-yellow-100 rounded-full flex items-center justify-center">
                <CreditCard className="w-6 h-6 text-yellow-600" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-yellow-800 mb-1">Payment Setup Required</h3>
                <p className="text-yellow-700">
                  You need to configure your Razorpay credentials to accept payments from customers.
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-6 mb-6">
            {/* Online Payment Status */}
            <div className="bg-white p-6 rounded-lg shadow-md">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-semibold mb-2">Online Payment Status</h3>
                  <p className="text-gray-600">
                    Online payments are currently {paymentSettings.is_payment_enabled ? 'enabled' : 'disabled'} for your restaurant
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  {paymentSettings.is_payment_enabled ? (
                    <CheckCircle className="w-6 h-6 text-green-500" />
                  ) : (
                    <XCircle className="w-6 h-6 text-red-500" />
                  )}
                  <Button
                    onClick={togglePaymentStatus}
                    variant={paymentSettings.is_payment_enabled ? "outline" : "default"}
                    size="sm"
                  >
                    {paymentSettings.is_payment_enabled ? 'Disable' : 'Enable'} Online Payments
                  </Button>
                </div>
              </div>
            </div>

            {/* Cash Payment Status */}
            <div className="bg-white p-6 rounded-lg shadow-md">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-semibold mb-2">Cash Payment Option</h3>
                  <p className="text-gray-600">
                    Cash payment option is currently {paymentSettings.cash_payment_enabled ? 'enabled' : 'disabled'} for your restaurant
                  </p>
                  <p className="text-sm text-gray-500 mt-1">
                    When enabled, customers can choose to pay with cash and place orders without online payment
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  {paymentSettings.cash_payment_enabled ? (
                    <CheckCircle className="w-6 h-6 text-green-500" />
                  ) : (
                    <XCircle className="w-6 h-6 text-red-500" />
                  )}
                  <Button
                    onClick={toggleCashPaymentStatus}
                    variant={paymentSettings.cash_payment_enabled ? "outline" : "default"}
                    size="sm"
                  >
                    {paymentSettings.cash_payment_enabled ? 'Disable' : 'Enable'} Cash Payments
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Razorpay Configuration */}
        <div className="bg-white p-6 rounded-lg shadow-md">
          <div className="flex items-center gap-2 mb-6">
            <Settings className="w-5 h-5" />
            <h2 className="text-xl font-semibold">Razorpay Configuration</h2>
          </div>

          <div className="bg-blue-50 p-4 rounded-lg mb-6">
            <h3 className="font-medium text-blue-900 mb-2">How to get your Razorpay credentials:</h3>
            <ol className="text-sm text-blue-800 space-y-1">
              <li>1. Sign up at <a href="https://razorpay.com" target="_blank" rel="noopener noreferrer" className="underline">razorpay.com</a></li>
              <li>2. Complete your KYC verification</li>
              <li>3. Go to Settings → API Keys in your Razorpay dashboard</li>
              <li>4. Generate or copy your Key ID and Key Secret</li>
              <li>5. Test mode is automatically enabled for new accounts</li>
            </ol>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            {/* Mode Selection */}
            <div className="bg-gray-50 p-4 rounded-lg border">
              <Label className="text-base font-semibold mb-3 block">Payment Mode</Label>
              <div className="flex gap-4">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    value="test"
                    {...register('payment_mode')}
                    className="w-4 h-4 text-blue-600"
                  />
                  <span className="text-sm font-medium">
                    Test Mode
                    <span className="block text-xs text-gray-500">For testing with test cards</span>
                  </span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    value="live"
                    {...register('payment_mode')}
                    className="w-4 h-4 text-green-600"
                  />
                  <span className="text-sm font-medium">
                    Live Mode
                    <span className="block text-xs text-gray-500">For real transactions (KYC required)</span>
                  </span>
                </label>
              </div>
            </div>

            {/* Test Credentials */}
            <div className={`space-y-4 p-4 rounded-lg border-2 ${watchedMode === 'test' ? 'border-blue-500 bg-blue-50' : 'border-gray-200 bg-gray-50'}`}>
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-lg">Test Credentials</h3>
                {watchedMode === 'test' && (
                  <span className="text-xs bg-blue-600 text-white px-2 py-1 rounded">ACTIVE</span>
                )}
              </div>
              
              <div>
                <Label htmlFor="razorpay_test_key_id">Test Key ID</Label>
                <Input
                  id="razorpay_test_key_id"
                  type="text"
                  placeholder="rzp_test_..."
                  {...register('razorpay_test_key_id')}
                  className={errors.razorpay_test_key_id ? 'border-red-500' : ''}
                />
                {errors.razorpay_test_key_id && (
                  <p className="text-red-500 text-sm mt-1">{errors.razorpay_test_key_id.message}</p>
                )}
              </div>

              <div>
                <Label htmlFor="razorpay_test_key_secret">Test Key Secret</Label>
                <div className="relative">
                  <Input
                    id="razorpay_test_key_secret"
                    type={showSecret ? 'text' : 'password'}
                    placeholder="Enter test key secret"
                    {...register('razorpay_test_key_secret')}
                    className={errors.razorpay_test_key_secret ? 'border-red-500 pr-10' : 'pr-10'}
                  />
                  <button
                    type="button"
                    onClick={() => setShowSecret(!showSecret)}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    {showSecret ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {errors.razorpay_test_key_secret && (
                  <p className="text-red-500 text-sm mt-1">{errors.razorpay_test_key_secret.message}</p>
                )}
              </div>
            </div>

            {/* Live Credentials */}
            <div className={`space-y-4 p-4 rounded-lg border-2 ${watchedMode === 'live' ? 'border-green-500 bg-green-50' : 'border-gray-200 bg-gray-50'}`}>
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-lg">Live Credentials</h3>
                {watchedMode === 'live' && (
                  <span className="text-xs bg-green-600 text-white px-2 py-1 rounded">ACTIVE</span>
                )}
              </div>
              
              <div className="bg-yellow-50 border border-yellow-200 p-3 rounded text-sm text-yellow-800">
                ⚠️ <strong>Important:</strong> Complete KYC verification before using live mode
              </div>

              <div>
                <Label htmlFor="razorpay_live_key_id">Live Key ID</Label>
                <Input
                  id="razorpay_live_key_id"
                  type="text"
                  placeholder="rzp_live_..."
                  {...register('razorpay_live_key_id')}
                  className={errors.razorpay_live_key_id ? 'border-red-500' : ''}
                />
                {errors.razorpay_live_key_id && (
                  <p className="text-red-500 text-sm mt-1">{errors.razorpay_live_key_id.message}</p>
                )}
              </div>

              <div>
                <Label htmlFor="razorpay_live_key_secret">Live Key Secret</Label>
                <div className="relative">
                  <Input
                    id="razorpay_live_key_secret"
                    type={showSecret ? 'text' : 'password'}
                    placeholder="Enter live key secret"
                    {...register('razorpay_live_key_secret')}
                    className={errors.razorpay_live_key_secret ? 'border-red-500 pr-10' : 'pr-10'}
                  />
                  <button
                    type="button"
                    onClick={() => setShowSecret(!showSecret)}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    {showSecret ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {errors.razorpay_live_key_secret && (
                  <p className="text-red-500 text-sm mt-1">{errors.razorpay_live_key_secret.message}</p>
                )}
              </div>
            </div>

            <p className="text-sm text-gray-500 text-center">
              Your secrets are encrypted and stored securely
            </p>

            {/* Save Button */}
            <Button
              type="submit"
              disabled={isSubmitting || saving}
              className="w-full"
            >
              {saving ? 'Saving...' : 'Save Payment Settings'}
            </Button>
          </form>

          {/* Test Connection */}
          {(paymentSettings?.razorpay_test_key_id || paymentSettings?.razorpay_live_key_id) && (
            <div className="mt-6 pt-6 border-t border-gray-200">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-medium">Test Connection</h3>
                  <p className="text-sm text-gray-600">Verify your Razorpay credentials</p>
                </div>
                <div className="flex items-center gap-3">
                  {connectionStatus === 'success' && (
                    <div className="flex items-center gap-2 text-green-600">
                      <CheckCircle className="w-4 h-4" />
                      <span className="text-sm">Connected</span>
                    </div>
                  )}
                  {connectionStatus === 'error' && (
                    <div className="flex items-center gap-2 text-red-600">
                      <XCircle className="w-4 h-4" />
                      <span className="text-sm">Failed</span>
                    </div>
                  )}
                  <Button
                    onClick={testConnection}
                    disabled={testingConnection}
                    variant="outline"
                    size="sm"
                  >
                    {testingConnection ? 'Testing...' : 'Test Connection'}
                  </Button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
