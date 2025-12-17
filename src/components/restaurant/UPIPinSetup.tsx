'use client'

import { useState, useRef, useEffect } from 'react'
import { Lock, AlertCircle, CheckCircle, X } from 'lucide-react'

interface UPIPinSetupProps {
  onSetupComplete: (pin: string, confirmPin: string) => Promise<{ success: boolean; error?: string }>
  onClose: () => void
}

export default function UPIPinSetup({ onSetupComplete, onClose }: UPIPinSetupProps) {
  const [step, setStep] = useState<'enter' | 'confirm'>('enter')
  const [pin, setPin] = useState(['', '', '', ''])
  const [confirmPin, setConfirmPin] = useState(['', '', '', ''])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const inputRefs = useRef<(HTMLInputElement | null)[]>([])
  const confirmInputRefs = useRef<(HTMLInputElement | null)[]>([])

  useEffect(() => {
    // Focus first input on mount
    if (step === 'enter') {
      inputRefs.current[0]?.focus()
    } else {
      confirmInputRefs.current[0]?.focus()
    }
  }, [step])

  const handlePinChange = (index: number, value: string, isConfirm: boolean = false) => {
    if (!/^\d*$/.test(value)) return

    const currentPin = isConfirm ? confirmPin : pin
    const setCurrentPin = isConfirm ? setConfirmPin : setPin
    const refs = isConfirm ? confirmInputRefs : inputRefs

    const newPin = [...currentPin]
    newPin[index] = value.slice(-1)
    setCurrentPin(newPin)
    setError('')

    // Auto-focus next input
    if (value && index < 3) {
      refs.current[index + 1]?.focus()
    }

    // Auto-proceed when all 4 digits entered
    if (index === 3 && value) {
      if (!isConfirm) {
        setTimeout(() => setStep('confirm'), 300)
      } else {
        handleSubmit(pin.join(''), newPin.join(''))
      }
    }
  }

  const handleKeyDown = (index: number, e: React.KeyboardEvent, isConfirm: boolean = false) => {
    const currentPin = isConfirm ? confirmPin : pin
    const refs = isConfirm ? confirmInputRefs : inputRefs

    if (e.key === 'Backspace' && !currentPin[index] && index > 0) {
      refs.current[index - 1]?.focus()
    }
  }

  const handleSubmit = async (pinValue: string, confirmPinValue: string) => {
    if (pinValue.length !== 4 || confirmPinValue.length !== 4) {
      setError('Please enter complete PIN')
      return
    }

    if (pinValue !== confirmPinValue) {
      setError('PINs do not match')
      setConfirmPin(['', '', '', ''])
      confirmInputRefs.current[0]?.focus()
      return
    }

    setLoading(true)
    setError('')

    const result = await onSetupComplete(pinValue, confirmPinValue)

    if (!result.success) {
      setError(result.error || 'Failed to create PIN')
      setLoading(false)
    }
  }

  const handleBack = () => {
    setStep('enter')
    setConfirmPin(['', '', '', ''])
    setError('')
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl p-8 max-w-md w-full shadow-2xl relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="text-center mb-6">
          <div className="w-16 h-16 bg-gradient-to-br from-green-500 to-emerald-600 rounded-full flex items-center justify-center mx-auto mb-4">
            <Lock className="w-8 h-8 text-white" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">
            {step === 'enter' ? 'Create PIN' : 'Confirm PIN'}
          </h2>
          <p className="text-gray-600">
            {step === 'enter'
              ? 'Create a 4-digit PIN to secure your UPI Settings'
              : 'Re-enter your PIN to confirm'}
          </p>
        </div>

        {/* Progress indicator */}
        <div className="flex items-center justify-center gap-2 mb-6">
          <div className={`w-3 h-3 rounded-full ${step === 'enter' ? 'bg-green-500' : 'bg-green-500'}`} />
          <div className="w-8 h-0.5 bg-gray-300" />
          <div className={`w-3 h-3 rounded-full ${step === 'confirm' ? 'bg-green-500' : 'bg-gray-300'}`} />
        </div>

        {step === 'enter' ? (
          <div className="flex justify-center gap-3 mb-6">
            {pin.map((digit, index) => (
              <input
                key={index}
                ref={(el) => (inputRefs.current[index] = el)}
                type="password"
                inputMode="numeric"
                maxLength={1}
                value={digit}
                onChange={(e) => handlePinChange(index, e.target.value, false)}
                onKeyDown={(e) => handleKeyDown(index, e, false)}
                className="w-14 h-14 text-center text-2xl font-bold border-2 border-gray-300 rounded-xl focus:border-green-500 focus:outline-none transition"
                disabled={loading}
              />
            ))}
          </div>
        ) : (
          <div className="flex justify-center gap-3 mb-6">
            {confirmPin.map((digit, index) => (
              <input
                key={index}
                ref={(el) => (confirmInputRefs.current[index] = el)}
                type="password"
                inputMode="numeric"
                maxLength={1}
                value={digit}
                onChange={(e) => handlePinChange(index, e.target.value, true)}
                onKeyDown={(e) => handleKeyDown(index, e, true)}
                className="w-14 h-14 text-center text-2xl font-bold border-2 border-gray-300 rounded-xl focus:border-green-500 focus:outline-none transition"
                disabled={loading}
              />
            ))}
          </div>
        )}

        {error && (
          <div className="flex items-center gap-2 text-red-600 text-sm mb-4 bg-red-50 p-3 rounded-lg">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {step === 'confirm' && (
          <button
            onClick={handleBack}
            className="w-full text-gray-600 hover:text-gray-800 font-medium text-sm py-2 hover:bg-gray-50 rounded-lg transition"
            disabled={loading}
          >
            ← Back
          </button>
        )}

        <div className="mt-6 bg-blue-50 p-4 rounded-lg">
          <p className="text-xs text-blue-800">
            <strong>💡 Tip:</strong> Choose a PIN you can remember. You'll need it every time you access UPI Settings.
          </p>
        </div>
      </div>
    </div>
  )
}
