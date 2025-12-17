'use client'

import { useState, useEffect, useRef } from 'react'
import { Lock, AlertCircle, X } from 'lucide-react'

interface UPIPinModalProps {
  onVerify: (pin: string) => Promise<{ success: boolean; error?: string; locked?: boolean; lockedUntil?: Date; remainingAttempts?: number }>
  onForgotPin: () => void
  onClose: () => void
}

export default function UPIPinModal({ onVerify, onForgotPin, onClose }: UPIPinModalProps) {
  const [pin, setPin] = useState(['', '', '', ''])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [isLocked, setIsLocked] = useState(false)
  const [lockedUntil, setLockedUntil] = useState<Date | null>(null)
  const [remainingAttempts, setRemainingAttempts] = useState<number | undefined>()
  const inputRefs = useRef<(HTMLInputElement | null)[]>([])

  useEffect(() => {
    // Focus first input on mount
    inputRefs.current[0]?.focus()
  }, [])

  useEffect(() => {
    // Update lock status every second
    if (isLocked && lockedUntil) {
      const interval = setInterval(() => {
        if (new Date() >= lockedUntil) {
          setIsLocked(false)
          setLockedUntil(null)
          setError('')
        }
      }, 1000)
      return () => clearInterval(interval)
    }
  }, [isLocked, lockedUntil])

  const handlePinChange = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return

    const newPin = [...pin]
    newPin[index] = value.slice(-1)
    setPin(newPin)
    setError('')

    // Auto-focus next input
    if (value && index < 3) {
      inputRefs.current[index + 1]?.focus()
    }

    // Auto-submit when all 4 digits entered
    if (index === 3 && value) {
      handleSubmit(newPin.join(''))
    }
  }

  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !pin[index] && index > 0) {
      inputRefs.current[index - 1]?.focus()
    }
  }

  const handleSubmit = async (pinValue?: string) => {
    const fullPin = pinValue || pin.join('')
    if (fullPin.length !== 4) {
      setError('Please enter 4-digit PIN')
      return
    }

    setLoading(true)
    setError('')

    const result = await onVerify(fullPin)

    if (!result.success) {
      if (result.locked && result.lockedUntil) {
        setIsLocked(true)
        setLockedUntil(result.lockedUntil)
        setError(result.error || 'Account locked')
      } else {
        setError(result.error || 'Incorrect PIN')
        setRemainingAttempts(result.remainingAttempts)
      }
      setPin(['', '', '', ''])
      inputRefs.current[0]?.focus()
    }

    setLoading(false)
  }

  const getRemainingTime = () => {
    if (!lockedUntil) return ''
    const diff = Math.ceil((lockedUntil.getTime() - Date.now()) / 60000)
    return `${diff} minute${diff !== 1 ? 's' : ''}`
  }

  if (isLocked && lockedUntil) {
    return (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-2xl p-8 max-w-md w-full shadow-2xl">
          <div className="text-center">
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Lock className="w-8 h-8 text-red-600" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Account Locked</h2>
            <p className="text-gray-600 mb-6">
              Too many failed attempts. Please try again in {getRemainingTime()}.
            </p>
            <button
              onClick={onForgotPin}
              className="w-full bg-blue-600 text-white py-3 rounded-lg hover:bg-blue-700 transition font-medium"
            >
              Reset PIN via Email
            </button>
            <button
              onClick={onClose}
              className="w-full mt-3 text-gray-600 hover:text-gray-800 py-2"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    )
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
          <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center mx-auto mb-4">
            <Lock className="w-8 h-8 text-white" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Enter PIN</h2>
          <p className="text-gray-600">Enter your 4-digit PIN to access UPI Settings</p>
        </div>

        <div className="flex justify-center gap-3 mb-6">
          {pin.map((digit, index) => (
            <input
              key={index}
              ref={(el) => (inputRefs.current[index] = el)}
              type="password"
              inputMode="numeric"
              maxLength={1}
              value={digit}
              onChange={(e) => handlePinChange(index, e.target.value)}
              onKeyDown={(e) => handleKeyDown(index, e)}
              className="w-14 h-14 text-center text-2xl font-bold border-2 border-gray-300 rounded-xl focus:border-blue-500 focus:outline-none transition"
              disabled={loading}
            />
          ))}
        </div>

        {error && (
          <div className="flex items-center gap-2 text-red-600 text-sm mb-4 bg-red-50 p-3 rounded-lg">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {remainingAttempts !== undefined && remainingAttempts < 3 && !error.includes('locked') && (
          <div className="text-center text-sm text-orange-600 mb-4 bg-orange-50 p-3 rounded-lg">
            ⚠️ {remainingAttempts} attempt{remainingAttempts !== 1 ? 's' : ''} remaining
          </div>
        )}

        <button
          onClick={onForgotPin}
          className="w-full text-blue-600 hover:text-blue-700 font-medium text-sm py-2 hover:bg-blue-50 rounded-lg transition"
        >
          Forgot PIN?
        </button>
      </div>
    </div>
  )
}
