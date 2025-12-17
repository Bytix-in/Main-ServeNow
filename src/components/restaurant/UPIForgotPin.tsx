'use client'

import { useState, useRef, useEffect } from 'react'
import { Mail, AlertCircle, CheckCircle, X, Loader2 } from 'lucide-react'

interface UPIForgotPinProps {
  restaurantId: string
  onSuccess: () => void
  onBack: () => void
}

export default function UPIForgotPin({ restaurantId, onSuccess, onBack }: UPIForgotPinProps) {
  const [step, setStep] = useState<'request' | 'verify' | 'reset'>('request')
  const [otp, setOtp] = useState(['', '', '', '', '', ''])
  const [newPin, setNewPin] = useState(['', '', '', ''])
  const [confirmPin, setConfirmPin] = useState(['', '', '', ''])
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)
  const [maskedEmail, setMaskedEmail] = useState('')
  const [resendCooldown, setResendCooldown] = useState(0)

  const otpRefs = useRef<(HTMLInputElement | null)[]>([])
  const newPinRefs = useRef<(HTMLInputElement | null)[]>([])
  const confirmPinRefs = useRef<(HTMLInputElement | null)[]>([])

  useEffect(() => {
    if (step === 'verify') {
      otpRefs.current[0]?.focus()
    } else if (step === 'reset') {
      newPinRefs.current[0]?.focus()
    }
  }, [step])

  useEffect(() => {
    if (resendCooldown > 0) {
      const timer = setTimeout(() => setResendCooldown(resendCooldown - 1), 1000)
      return () => clearTimeout(timer)
    }
  }, [resendCooldown])

  const handleRequestOTP = async () => {
    setLoading(true)
    setError('')

    try {
      const response = await fetch('/api/restaurant/upi-security/forgot-pin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ restaurant_id: restaurantId })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to send OTP')
      }

      setMaskedEmail(data.email)
      setSuccess('OTP sent successfully!')
      setStep('verify')
      setResendCooldown(60)
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleOtpChange = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return

    const newOtp = [...otp]
    newOtp[index] = value.slice(-1)
    setOtp(newOtp)
    setError('')

    if (value && index < 5) {
      otpRefs.current[index + 1]?.focus()
    }

    if (index === 5 && value) {
      // Auto-proceed to reset step
      setTimeout(() => setStep('reset'), 300)
    }
  }

  const handlePinChange = (index: number, value: string, isConfirm: boolean = false) => {
    if (!/^\d*$/.test(value)) return

    const currentPin = isConfirm ? confirmPin : newPin
    const setCurrentPin = isConfirm ? setConfirmPin : setNewPin
    const refs = isConfirm ? confirmPinRefs : newPinRefs

    const newPinArray = [...currentPin]
    newPinArray[index] = value.slice(-1)
    setCurrentPin(newPinArray)
    setError('')

    if (value && index < 3) {
      refs.current[index + 1]?.focus()
    }

    if (index === 3 && value && isConfirm) {
      handleResetPin(newPin.join(''), newPinArray.join(''))
    }
  }

  const handleKeyDown = (index: number, e: React.KeyboardEvent, refs: React.MutableRefObject<(HTMLInputElement | null)[]>, currentArray: string[]) => {
    if (e.key === 'Backspace' && !currentArray[index] && index > 0) {
      refs.current[index - 1]?.focus()
    }
  }

  const handleResetPin = async (newPinValue: string, confirmPinValue: string) => {
    if (newPinValue.length !== 4 || confirmPinValue.length !== 4) {
      setError('Please enter complete PIN')
      return
    }

    if (newPinValue !== confirmPinValue) {
      setError('PINs do not match')
      setConfirmPin(['', '', '', ''])
      confirmPinRefs.current[0]?.focus()
      return
    }

    setLoading(true)
    setError('')

    try {
      const response = await fetch('/api/restaurant/upi-security/reset-pin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          restaurant_id: restaurantId,
          otp: otp.join(''),
          new_pin: newPinValue,
          confirm_pin: confirmPinValue
        })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to reset PIN')
      }

      setSuccess('PIN reset successfully!')
      setTimeout(() => onSuccess(), 1500)
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl p-8 max-w-md w-full shadow-2xl relative">
        <button
          onClick={onBack}
          className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="text-center mb-6">
          <div className="w-16 h-16 bg-gradient-to-br from-orange-500 to-red-600 rounded-full flex items-center justify-center mx-auto mb-4">
            <Mail className="w-8 h-8 text-white" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">
            {step === 'request' && 'Reset PIN'}
            {step === 'verify' && 'Enter OTP'}
            {step === 'reset' && 'Create New PIN'}
          </h2>
          <p className="text-gray-600">
            {step === 'request' && 'We\'ll send an OTP to your registered email'}
            {step === 'verify' && `Enter the 6-digit OTP sent to ${maskedEmail}`}
            {step === 'reset' && 'Enter your new 4-digit PIN'}
          </p>
        </div>

        {/* Progress indicator */}
        <div className="flex items-center justify-center gap-2 mb-6">
          <div className={`w-3 h-3 rounded-full ${step === 'request' ? 'bg-orange-500' : 'bg-orange-500'}`} />
          <div className="w-8 h-0.5 bg-gray-300" />
          <div className={`w-3 h-3 rounded-full ${step === 'verify' ? 'bg-orange-500' : step === 'reset' ? 'bg-orange-500' : 'bg-gray-300'}`} />
          <div className="w-8 h-0.5 bg-gray-300" />
          <div className={`w-3 h-3 rounded-full ${step === 'reset' ? 'bg-orange-500' : 'bg-gray-300'}`} />
        </div>

        {step === 'request' && (
          <div>
            <button
              onClick={handleRequestOTP}
              disabled={loading}
              className="w-full bg-orange-600 text-white py-3 rounded-lg hover:bg-orange-700 transition font-medium disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Sending OTP...
                </>
              ) : (
                'Send OTP'
              )}
            </button>
          </div>
        )}

        {step === 'verify' && (
          <div>
            <div className="flex justify-center gap-2 mb-6">
              {otp.map((digit, index) => (
                <input
                  key={index}
                  ref={(el) => (otpRefs.current[index] = el)}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handleOtpChange(index, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(index, e, otpRefs, otp)}
                  className="w-12 h-12 text-center text-xl font-bold border-2 border-gray-300 rounded-lg focus:border-orange-500 focus:outline-none transition"
                />
              ))}
            </div>

            <button
              onClick={handleRequestOTP}
              disabled={resendCooldown > 0}
              className="w-full text-orange-600 hover:text-orange-700 font-medium text-sm py-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {resendCooldown > 0 ? `Resend OTP in ${resendCooldown}s` : 'Resend OTP'}
            </button>
          </div>
        )}

        {step === 'reset' && (
          <div>
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">New PIN</label>
              <div className="flex justify-center gap-3">
                {newPin.map((digit, index) => (
                  <input
                    key={index}
                    ref={(el) => (newPinRefs.current[index] = el)}
                    type="password"
                    inputMode="numeric"
                    maxLength={1}
                    value={digit}
                    onChange={(e) => handlePinChange(index, e.target.value, false)}
                    onKeyDown={(e) => handleKeyDown(index, e, newPinRefs, newPin)}
                    className="w-14 h-14 text-center text-2xl font-bold border-2 border-gray-300 rounded-xl focus:border-orange-500 focus:outline-none transition"
                  />
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Confirm PIN</label>
              <div className="flex justify-center gap-3">
                {confirmPin.map((digit, index) => (
                  <input
                    key={index}
                    ref={(el) => (confirmPinRefs.current[index] = el)}
                    type="password"
                    inputMode="numeric"
                    maxLength={1}
                    value={digit}
                    onChange={(e) => handlePinChange(index, e.target.value, true)}
                    onKeyDown={(e) => handleKeyDown(index, e, confirmPinRefs, confirmPin)}
                    className="w-14 h-14 text-center text-2xl font-bold border-2 border-gray-300 rounded-xl focus:border-orange-500 focus:outline-none transition"
                  />
                ))}
              </div>
            </div>
          </div>
        )}

        {error && (
          <div className="flex items-center gap-2 text-red-600 text-sm mt-4 bg-red-50 p-3 rounded-lg">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="flex items-center gap-2 text-green-600 text-sm mt-4 bg-green-50 p-3 rounded-lg">
            <CheckCircle className="w-4 h-4 flex-shrink-0" />
            <span>{success}</span>
          </div>
        )}
      </div>
    </div>
  )
}
