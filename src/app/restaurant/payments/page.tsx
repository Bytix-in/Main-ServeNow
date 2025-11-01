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
  // If any credential is provided, validate completeness
  const hasTestKeyId = !!data.razorpay_test_key_id
  const hasTestSecret = !!data.razorpay_test_key_secret
  const hasLiveKeyId = !!data.razorpay_live_key_id
  const hasLiveSecret = !!data.razorpay_live_key_secret
  
  // If test credentials are partially provided, both must be present
  if (hasTestKeyId !== hasTestSecret) {
    return false
  }
  
  // If live credentials are partially provided, both must be present
  if (hasLiveKeyId !== hasLiveSecret) {
    return false
  }
  
  return true
}, {
  message: 'If providing credentials, both key ID and secret are required'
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
  const [showCredentialForm, setShowCredentialForm] = useState(false)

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
      
      // Hide the credential form after saving
      setShowCredentialForm(false)
      
      // Clear the secret fields for security
      reset({
        ...data,
        razorpay_test_key_secret: '',
        razorpay_live_key_secret: ''
      })

    } catch (error) {
      console.error('Error saving payment settings:', error)
      alert('Failed to save payment settings. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  const testConnection = async () => {
    if (!paymentSettings?.razorpay_test_key_id && !paymentSettings?.razorpay_live_key_id) {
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

  const handleModeChange = async (newMode: 'test' | 'live') => {
    if (!paymentSettings?.id) return

    try {
      const { error } = await supabase
        .from('payment_settings')
        .update({ 
          payment_mode: newMode,
          updated_at: new Date().toISOString()
        })
        .eq('id', paymentSettings.id)

      if (error) throw error

      setPaymentSettings(prev => prev ? { ...prev, payment_mode: newMode } : null)
      
      alert(`Switched to ${newMode} mode successfully!`)

    } catch (error) {
      console.error('Error updating payment mode:', error)
      alert('Failed to update payment mode')
    }
  }

  const toggleCashPaymentStatus = async () => {
    if (!restaurant?.id) return

    try {
      const newStatus = paymentSettings ? !paymentSettings.cash_payment_enabled : true

      // Use the dedicated API endpoint
      const response = await fetch('/api/enable-cash-payment', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          restaurant_id: restaurant.id,
          enabled: newStatus
        })
      })

      const result = await response.json()

      if (!result.success) {
        throw new Error(result.error || 'Failed to update cash payment status')
      }

      // Update local state
      if (paymentSettings) {
        setPaymentSettings(prev => prev ? { ...prev, cash_payment_enabled: newStatus } : null)
      } else {
        // If no payment settings existed, create them
        setPaymentSettings(result.data)
      }
      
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

        {/* Cash Payment Status - Always show this */}
        <div className="bg-white p-6 rounded-lg shadow-md mb-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold mb-2">Cash Payment Option</h3>
              <p className="text-gray-600">
                Cash payment option is currently {paymentSettings?.cash_payment_enabled ? 'enabled' : 'disabled'} for your restaurant
              </p>
              <p className="text-sm text-gray-500 mt-1">
                Enable this to allow customers to place orders and pay with cash on delivery/at table
              </p>
            </div>
            <div className="flex items-center gap-3">
              {paymentSettings?.cash_payment_enabled ? (
                <CheckCircle className="w-6 h-6 text-green-500" />
              ) : (
                <XCircle className="w-6 h-6 text-red-500" />
              )}
              <Button
                onClick={toggleCashPaymentStatus}
                variant={paymentSettings?.cash_payment_enabled ? "outline" : "default"}
                size="sm"
              >
                {paymentSettings?.cash_payment_enabled ? 'Disable' : 'Enable'} Cash Payments
              </Button>
            </div>
          </div>
        </div>

        {/* Payment Status Card */}
        {!paymentSettings || (!paymentSettings.razorpay_test_key_id && !paymentSettings.razorpay_live_key_id) ? (
          <div className="bg-blue-50 border border-blue-200 p-6 rounded-lg mb-6">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                <CreditCard className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-blue-800 mb-1">Online Payment Setup (Optional)</h3>
                <p className="text-blue-700">
                  Configure Razorpay credentials to accept online payments. Cash payments work without this setup.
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

          </div>
        )}

        {/* Razorpay Configuration */}
        <div className="bg-white p-6 rounded-lg shadow-md">
          <div className="flex items-center gap-2 mb-6">
            <Settings className="w-5 h-5" />
            <h2 className="text-xl font-semibold">Razorpay Configuration</h2>
          </div>



          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            {/* Active Mode Selection - Only shows after credentials are saved */}
            {paymentSettings && (paymentSettings.razorpay_test_key_id || paymentSettings.razorpay_live_key_id) && !showCredentialForm && (
              <div className="bg-gradient-to-r from-blue-50 to-green-50 p-5 rounded-lg border-2 border-gray-200">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex-1">
                    <Label htmlFor="payment_mode" className="text-base font-semibold mb-2 block">
                      Active Payment Mode
                    </Label>
                    <select
                      id="payment_mode"
                      {...register('payment_mode')}
                      onChange={(e) => handleModeChange(e.target.value as 'test' | 'live')}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white text-gray-900 font-medium"
                    >
                      <option value="test">🧪 Test Mode - For testing with test cards</option>
                      <option value="live">🔴 Live Mode - For real transactions</option>
                    </select>
                    <p className="text-sm text-gray-600 mt-2">
                      Switch between test and live modes. Customers will use the selected mode for payments.
                    </p>
                  </div>
                  
                  <div className="ml-6 flex flex-col items-end gap-2">
                    <Label className="text-sm font-medium text-gray-700">
                      Payment Status
                    </Label>
                    <Button
                      type="button"
                      onClick={togglePaymentStatus}
                      variant={paymentSettings.is_payment_enabled ? "default" : "outline"}
                      size="sm"
                      className={`min-w-[120px] ${
                        paymentSettings.is_payment_enabled 
                          ? 'bg-green-600 hover:bg-green-700' 
                          : 'border-gray-300 text-gray-700 hover:bg-gray-100'
                      }`}
                    >
                      {paymentSettings.is_payment_enabled ? (
                        <span className="flex items-center gap-2">
                          <CheckCircle className="w-4 h-4" />
                          Enabled
                        </span>
                      ) : (
                        <span className="flex items-center gap-2">
                          <XCircle className="w-4 h-4" />
                          Disabled
                        </span>
                      )}
                    </Button>
                  </div>
                </div>

                {/* Edit Credentials Button */}
                <div className="pt-4 border-t border-gray-200">
                  <Button
                    type="button"
                    onClick={() => setShowCredentialForm(true)}
                    variant="outline"
                    size="sm"
                    className="w-full"
                  >
                    <Settings className="w-4 h-4 mr-2" />
                    Edit Credentials
                  </Button>
                </div>
              </div>
            )}

            {/* Credential Form - Show when no credentials saved OR when editing */}
            {(!paymentSettings || !paymentSettings.razorpay_test_key_id || showCredentialForm) && (
              <>
            {/* Test Credentials Section */}
            <div className="space-y-4 p-6 rounded-lg border-2 border-blue-500 bg-blue-50">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-lg text-gray-900">Test Credentials</h3>
                {watchedMode === 'test' && paymentSettings?.razorpay_test_key_id && (
                  <span className="text-xs font-semibold px-3 py-1 rounded-full bg-blue-600 text-white">
                    ACTIVE MODE
                  </span>
                )}
              </div>
              
              <div>
                <Label htmlFor="razorpay_test_key_id" className="font-medium">
                  Test Key ID
                </Label>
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
                <Label htmlFor="razorpay_test_key_secret" className="font-medium">
                  Test Key Secret
                </Label>
                <div className="relative">
                  <Input
                    id="razorpay_test_key_secret"
                    type={showSecret ? 'text' : 'password'}
                    placeholder="Enter test key secret"
                    {...register('razorpay_test_key_secret')}
                    className={`pr-10 ${errors.razorpay_test_key_secret ? 'border-red-500' : ''}`}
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

            {/* Live Credentials Section */}
            <div className="space-y-4 p-6 rounded-lg border-2 border-green-500 bg-green-50">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-lg text-gray-900">Live Credentials</h3>
                {watchedMode === 'live' && paymentSettings?.razorpay_live_key_id && (
                  <span className="text-xs font-semibold px-3 py-1 rounded-full bg-green-600 text-white">
                    ACTIVE MODE
                  </span>
                )}
              </div>

              <div className="bg-yellow-50 border border-yellow-200 p-3 rounded-lg mb-4">
                <p className="text-sm text-yellow-800">
                  ⚠️ <strong>Important:</strong> Complete KYC verification before using live mode
                </p>
              </div>
              
              <div>
                <Label htmlFor="razorpay_live_key_id" className="font-medium">
                  Live Key ID
                </Label>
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
                <Label htmlFor="razorpay_live_key_secret" className="font-medium">
                  Live Key Secret
                </Label>
                <div className="relative">
                  <Input
                    id="razorpay_live_key_secret"
                    type={showSecret ? 'text' : 'password'}
                    placeholder="Enter live key secret"
                    {...register('razorpay_live_key_secret')}
                    className={`pr-10 ${errors.razorpay_live_key_secret ? 'border-red-500' : ''}`}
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

            {/* Security Notice */}
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 flex items-center gap-3">
              <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0">
                <svg className="w-4 h-4 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
              </div>
              <p className="text-sm text-gray-700">
                Your credentials are <strong className="font-semibold">encrypted with AES-256</strong> and stored securely
              </p>
            </div>

            {/* Save Button */}
            <div className="flex gap-3">
              {showCredentialForm && (
                <Button
                  type="button"
                  onClick={() => setShowCredentialForm(false)}
                  variant="outline"
                  className="flex-1"
                >
                  Cancel
                </Button>
              )}
              <Button
                type="submit"
                disabled={isSubmitting || saving}
                className={`h-12 text-base font-semibold ${showCredentialForm ? 'flex-1' : 'w-full'}`}
              >
                {saving ? (
                  <span className="flex items-center gap-2">
                    <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    Saving Settings...
                  </span>
                ) : (
                  'Save Payment Settings'
                )}
              </Button>
            </div>
            </>
            )}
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
