'use client'

import { useState, useEffect } from 'react'
import { Bell } from 'lucide-react'
import { mobileNotificationService } from '@/utils/mobileNotificationService'

export default function NotificationToggle() {
  const [isEnabled, setIsEnabled] = useState(false)
  const [isEnabling, setIsEnabling] = useState(false)
  const [isChecking, setIsChecking] = useState(true)

  // Check notification status on mount
  useEffect(() => {
    const checkStatus = () => {
      if ('Notification' in window) {
        const state = mobileNotificationService.getState()
        setIsEnabled(state.fullyEnabled)
      }
      setIsChecking(false)
    }

    checkStatus()

    // Check every 5 seconds
    const interval = setInterval(checkStatus, 5000)

    return () => clearInterval(interval)
  }, [])

  const handleToggleClick = async () => {
    if (!('Notification' in window)) {
      alert('Notifications are not supported in your browser')
      return
    }

    if (isEnabled) {
      // Can't really "disable" notifications, but we can update the state
      // In a real implementation, you'd store this preference
      alert('To disable notifications, please change your browser settings')
      return
    }

    // Enable notifications
    setIsEnabling(true)
    try {
      const enabled = await mobileNotificationService.requestPermissions()
      
      if (enabled) {
        // Test notification
        await mobileNotificationService.showTestNotification()
        const newState = mobileNotificationService.getState()
        setIsEnabled(newState.fullyEnabled)
      } else {
        alert('Failed to enable notifications. Please check your browser settings.')
      }
    } catch (error) {
      console.error('Error enabling notifications:', error)
      alert('Failed to enable notifications. Please try again.')
    } finally {
      setIsEnabling(false)
    }
  }

  if (!('Notification' in window)) {
    return null // Don't show toggle if notifications aren't supported
  }

  if (isChecking) {
    return (
      <div className="flex items-center gap-1 lg:gap-3 px-2 lg:px-4 py-1 lg:py-2 bg-gray-50 rounded-lg border">
        <div className="flex items-center gap-1 lg:gap-2">
          <Bell className="w-3 h-3 lg:w-4 lg:h-4 text-gray-400 animate-pulse" />
          <span className="text-xs lg:text-sm font-medium text-gray-500 hidden sm:inline">Checking...</span>
        </div>
      </div>
    )
  }

  return (
    <div className="flex items-center gap-1 lg:gap-3 px-2 lg:px-4 py-1 lg:py-2 bg-gray-50 rounded-lg border">
      <div className="flex items-center gap-1 lg:gap-2">
        <Bell className="w-3 h-3 lg:w-4 lg:h-4 text-gray-600" />
        <span className="text-xs lg:text-sm font-medium text-gray-700 hidden sm:inline">Notifications</span>
      </div>
      <button
        onClick={handleToggleClick}
        disabled={isEnabling}
        className={`relative inline-flex h-5 w-9 lg:h-6 lg:w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
          isEnabled ? 'bg-blue-600' : 'bg-gray-300'
        } ${isEnabling ? 'opacity-50 cursor-not-allowed' : ''}`}
      >
        <span
          className={`inline-block h-3 w-3 lg:h-4 lg:w-4 transform rounded-full bg-white transition-transform ${
            isEnabled ? 'translate-x-5 lg:translate-x-6' : 'translate-x-1'
          }`}
        />
      </button>
      <span className={`text-xs font-medium ${isEnabled ? 'text-blue-600' : 'text-gray-500'}`}>
        {isEnabled ? 'ON' : 'OFF'}
      </span>
    </div>
  )
}
