'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { Save, AlertCircle, CheckCircle, QrCode, Info, Shield } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import type { UPISettings } from '@/types/upi.types'
import UPIPinModal from '@/components/restaurant/UPIPinModal'
import UPIPinSetup from '@/components/restaurant/UPIPinSetup'
import UPIForgotPin from '@/components/restaurant/UPIForgotPin'

export default function UPISettingsPage() {
  const { user } = useAuth()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null)
  
  // PIN protection states
  const [pinStatus, setPinStatus] = useState<{ exists: boolean; isLocked: boolean } | null>(null)
  const [showPinModal, setShowPinModal] = useState(false)
  const [showPinSetup, setShowPinSetup] = useState(false)
  const [showForgotPin, setShowForgotPin] = useState(false)
  const [isPinVerified, setIsPinVerified] = useState(false)
  const [checkingPin, setCheckingPin] = useState(true)
  
  const [settings, setSettings] = useState<UPISettings>({
    upi_id: null,
    upi_payee_name: null,
    upi_enabled: false
  })

  // Check PIN status on mount
  useEffect(() => {
    if (user?.restaurantId) {
      checkPINStatus()
    }
  }, [user?.restaurantId])

  // Fetch settings only after PIN is verified
  useEffect(() => {
    if (isPinVerified && user?.restaurantId) {
      fetchSettings()
    }
  }, [isPinVerified, user?.restaurantId])

  const checkPINStatus = async () => {
    try {
      setCheckingPin(true)
      const response = await fetch('/api/restaurant/upi-security/check-pin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ restaurant_id: user?.restaurantId })
      })

      const data = await response.json()

      if (data.success) {
        setPinStatus(data.data)
        
        if (!data.data.exists) {
          // No PIN exists, show setup
          setShowPinSetup(true)
        } else {
          // PIN exists, show verification modal
          setShowPinModal(true)
        }
      }
    } catch (error) {
      console.error('Error checking PIN status:', error)
      setMessage({ type: 'error', text: 'Failed to check security status' })
    } finally {
      setCheckingPin(false)
    }
  }

  const handlePinVerify = async (pin: string) => {
    try {
      const response = await fetch('/api/restaurant/upi-security/verify-pin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ restaurant_id: user?.restaurantId, pin })
      })

      const data = await response.json()

      if (data.success) {
        setIsPinVerified(true)
        setShowPinModal(false)
        return { success: true }
      } else {
        return {
          success: false,
          error: data.error,
          locked: data.locked,
          lockedUntil: data.lockedUntil ? new Date(data.lockedUntil) : undefined,
          remainingAttempts: data.remainingAttempts
        }
      }
    } catch (error) {
      return { success: false, error: 'Failed to verify PIN' }
    }
  }

  const handlePinSetup = async (pin: string, confirmPin: string) => {
    try {
      const response = await fetch('/api/restaurant/upi-security/create-pin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          restaurant_id: user?.restaurantId,
          pin,
          confirm_pin: confirmPin
        })
      })

      const data = await response.json()

      if (data.success) {
        setIsPinVerified(true)
        setShowPinSetup(false)
        setMessage({ type: 'success', text: 'PIN created successfully!' })
        return { success: true }
      } else {
        return { success: false, error: data.error }
      }
    } catch (error) {
      return { success: false, error: 'Failed to create PIN' }
    }
  }

  const handleForgotPin = () => {
    setShowPinModal(false)
    setShowForgotPin(true)
  }

  const handleForgotPinSuccess = () => {
    setShowForgotPin(false)
    setIsPinVerified(true)
    setMessage({ type: 'success', text: 'PIN reset successfully!' })
  }

  const handleForgotPinBack = () => {
    setShowForgotPin(false)
    setShowPinModal(true)
  }

  const handlePinModalClose = () => {
    setShowPinModal(false)
    setShowPinSetup(false)
    setShowForgotPin(false)
    // Redirect back to dashboard or previous page
    window.history.back()
  }

  const fetchSettings = async () => {
    try {
      setLoading(true)
      console.log('Fetching UPI settings for restaurant:', user?.restaurantId)
      
      const response = await fetch(`/api/restaurant/upi-settings?restaurant_id=${user?.restaurantId}`)
      const data = await response.json()

      console.log('Fetched UPI settings:', data)

      if (data.success) {
        setSettings(data.data)
        console.log('Settings updated in state:', data.data)
      } else {
        throw new Error(data.error)
      }
    } catch (error) {
      console.error('Error fetching UPI settings:', error)
      setMessage({ 
        type: 'error', 
        text: 'Failed to load UPI settings' 
      })
    } finally {
      setLoading(false)
    }
  }

  const handleSave = async () => {
    try {
      setSaving(true)
      setMessage(null)

      console.log('Saving UPI settings:', settings)

      // Validate if enabling UPI
      if (settings.upi_enabled) {
        if (!settings.upi_id) {
          setMessage({ type: 'error', text: 'UPI ID is required' })
          return
        }
        if (!settings.upi_payee_name) {
          setMessage({ type: 'error', text: 'Payee name is required' })
          return
        }
      }

      const payload = {
        restaurant_id: user?.restaurantId,
        upi_id: settings.upi_id,
        upi_payee_name: settings.upi_payee_name,
        upi_enabled: settings.upi_enabled
      }

      console.log('Sending payload:', payload)

      const response = await fetch('/api/restaurant/upi-settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })

      const data = await response.json()
      console.log('Save response:', data)

      if (data.success) {
        setMessage({ type: 'success', text: 'UPI settings saved successfully!' })
        // Refresh settings from database to confirm save
        await fetchSettings()
      } else {
        throw new Error(data.details || data.error)
      }
    } catch (error) {
      console.error('Error saving UPI settings:', error)
      setMessage({ 
        type: 'error', 
        text: error instanceof Error ? error.message : 'Failed to save settings' 
      })
    } finally {
      setSaving(false)
    }
  }

  // Show loading while checking PIN
  if (checkingPin) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mb-4"></div>
        <p className="text-gray-600">Checking security...</p>
      </div>
    )
  }

  // Show PIN modals
  if (showPinSetup) {
    return <UPIPinSetup onSetupComplete={handlePinSetup} onClose={handlePinModalClose} />
  }

  if (showPinModal) {
    return <UPIPinModal onVerify={handlePinVerify} onForgotPin={handleForgotPin} onClose={handlePinModalClose} />
  }

  if (showForgotPin && user?.restaurantId) {
    return (
      <UPIForgotPin
        restaurantId={user.restaurantId}
        onSuccess={handleForgotPinSuccess}
        onBack={handleForgotPinBack}
      />
    )
  }

  // Show loading while fetching settings
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  // Only show settings if PIN is verified
  if (!isPinVerified) {
    return null
  }

  return (
    <div className="p-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <QrCode className="w-8 h-8 text-blue-600" />
              <h1 className="text-3xl font-bold text-gray-900">UPI Payment Settings</h1>
            </div>
            <p className="text-gray-600">
              Configure UPI QR code payments for your restaurant. Customers can scan and pay directly.
            </p>
          </div>
          <div className="flex items-center gap-2 text-green-600 bg-green-50 px-4 py-2 rounded-lg border border-green-200">
            <Shield className="w-5 h-5" />
            <span className="text-sm font-medium">PIN Protected</span>
          </div>
        </div>
      </div>

      {/* Status Banner - Show if UPI is not configured */}
      {!settings.upi_enabled && !settings.upi_id && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
          <div className="text-sm text-yellow-800">
            <p className="font-semibold mb-1">UPI Payments Not Configured</p>
            <p>Set up your UPI ID below to start accepting UPI payments from customers.</p>
          </div>
        </div>
      )}

      {/* Info Banner */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6 flex items-start gap-3">
        <Info className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
        <div className="text-sm text-blue-800">
          <p className="font-semibold mb-1">How UPI Payments Work:</p>
          <ul className="list-disc list-inside space-y-1">
            <li>Enter your UPI ID (e.g., restaurant@paytm)</li>
            <li>QR codes are automatically generated on invoices</li>
            <li>Customers scan and pay using any UPI app</li>
            <li>You manually confirm payment before closing the bill</li>
          </ul>
        </div>
      </div>

      {/* Message Display */}
      {message && (
        <div className={`mb-6 p-4 rounded-lg flex items-center gap-3 ${
          message.type === 'success' 
            ? 'bg-green-50 border border-green-200 text-green-800' 
            : 'bg-red-50 border border-red-200 text-red-800'
        }`}>
          {message.type === 'success' ? (
            <CheckCircle className="w-5 h-5 flex-shrink-0" />
          ) : (
            <AlertCircle className="w-5 h-5 flex-shrink-0" />
          )}
          <p>{message.text}</p>
        </div>
      )}

      {/* Settings Form */}
      <div className="bg-white rounded-lg shadow-md border border-gray-200 p-6 space-y-6">
        {/* Current Status Display */}
        {settings.upi_id && (
          <div className="bg-gray-50 rounded-lg p-4 border border-gray-200 mb-6">
            <h4 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-green-600" />
              Current Configuration
            </h4>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">Status:</span>
                <span className={`font-medium ${settings.upi_enabled ? 'text-green-600' : 'text-gray-500'}`}>
                  {settings.upi_enabled ? '✓ Active' : '○ Inactive'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">UPI ID:</span>
                <span className="font-mono text-gray-900">{settings.upi_id}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Payee Name:</span>
                <span className="font-medium text-gray-900">{settings.upi_payee_name}</span>
              </div>
            </div>
          </div>
        )}

        {/* Enable/Disable Toggle */}
        <div className="flex items-center justify-between pb-6 border-b">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">Enable UPI Payments</h3>
            <p className="text-sm text-gray-600 mt-1">
              Allow customers to pay via UPI QR code
            </p>
          </div>
          <button
            onClick={() => setSettings({ ...settings, upi_enabled: !settings.upi_enabled })}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
              settings.upi_enabled ? 'bg-blue-600' : 'bg-gray-300'
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                settings.upi_enabled ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        {/* UPI ID Input */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            UPI ID <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            value={settings.upi_id || ''}
            onChange={(e) => setSettings({ ...settings, upi_id: e.target.value })}
            placeholder="restaurant@paytm"
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            disabled={!settings.upi_enabled}
          />
          <p className="text-xs text-gray-500 mt-1">
            Example: yourname@paytm, yourname@ybl, yourname@oksbi
          </p>
        </div>

        {/* Payee Name Input */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Payee Name <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            value={settings.upi_payee_name || ''}
            onChange={(e) => setSettings({ ...settings, upi_payee_name: e.target.value })}
            placeholder="Your Restaurant Name"
            maxLength={50}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            disabled={!settings.upi_enabled}
          />
          <p className="text-xs text-gray-500 mt-1">
            This name will appear in customer's UPI app (max 50 characters)
          </p>
        </div>



        {/* Save Button */}
        <div className="pt-4 border-t">
          <Button
            onClick={handleSave}
            disabled={saving}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-lg font-semibold flex items-center justify-center gap-2"
          >
            {saving ? (
              <>
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                Saving...
              </>
            ) : (
              <>
                <Save className="w-5 h-5" />
                Save UPI Settings
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Help Section */}
      <div className="mt-6 bg-gray-50 rounded-lg p-4 border border-gray-200">
        <h4 className="text-sm font-semibold text-gray-700 mb-2">Need Help?</h4>
        <ul className="text-sm text-gray-600 space-y-1">
          <li>• Your UPI ID is linked to your bank account or payment app</li>
          <li>• Find your UPI ID in Google Pay, PhonePe, Paytm, or your banking app</li>
          <li>• Test the QR code after saving to ensure it works correctly</li>
          <li>• You can update these settings anytime</li>
        </ul>
      </div>
    </div>
  )
}
