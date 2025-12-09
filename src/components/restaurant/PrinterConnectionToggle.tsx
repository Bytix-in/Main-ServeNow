'use client'

import { useState, useEffect } from 'react'
import { Printer, X } from 'lucide-react'
import ThermalPrinterManager from './ThermalPrinterManager'
import { thermalPrinter } from '@/lib/thermalPrinter'

export default function PrinterConnectionToggle() {
  const [isConnected, setIsConnected] = useState(false)
  const [showConnectOverlay, setShowConnectOverlay] = useState(false)
  const [isChecking, setIsChecking] = useState(true)
  const [needsReconnect, setNeedsReconnect] = useState(false)

  // Check printer connection status on mount and periodically
  useEffect(() => {
    const checkConnection = () => {
      const connected = thermalPrinter.isConnected()
      setIsConnected(connected)
      setIsChecking(false)
      
      // Check if printer needs reconnection
      const needsReconnectFlag = localStorage.getItem('printer_needs_reconnect')
      setNeedsReconnect(needsReconnectFlag === 'true' && !connected)
      
      // Store connection state in localStorage for reference
      if (connected) {
        localStorage.setItem('printer_was_connected', 'true')
        localStorage.removeItem('printer_needs_reconnect')
      } else {
        const wasConnected = localStorage.getItem('printer_was_connected')
        if (wasConnected === 'true') {
          // Printer was connected before but now disconnected (likely due to refresh)
          localStorage.setItem('printer_needs_reconnect', 'true')
        }
      }
    }

    // Initial check
    checkConnection()

    // Check every 5 seconds
    const interval = setInterval(checkConnection, 5000)

    return () => clearInterval(interval)
  }, [])

  const handleToggleClick = () => {
    if (isConnected) {
      // Disconnect printer
      handleDisconnect()
    } else {
      // Show connect overlay when turning ON
      setShowConnectOverlay(true)
    }
  }

  const handleDisconnect = async () => {
    try {
      await thermalPrinter.disconnect()
      setIsConnected(false)
      // Clear localStorage flags when manually disconnected
      localStorage.removeItem('printer_was_connected')
      localStorage.removeItem('printer_needs_reconnect')
    } catch (error) {
      console.error('Failed to disconnect printer:', error)
    }
  }

  const handleConnectSuccess = () => {
    setIsConnected(true)
    setShowConnectOverlay(false)
    // Clear reconnect flag
    localStorage.removeItem('printer_needs_reconnect')
    localStorage.setItem('printer_was_connected', 'true')
  }

  const handleCloseOverlay = () => {
    setShowConnectOverlay(false)
  }

  if (isChecking) {
    return (
      <div className="flex items-center gap-1 lg:gap-3 px-2 lg:px-4 py-1 lg:py-2 bg-gray-50 rounded-lg border">
        <div className="flex items-center gap-1 lg:gap-2">
          <Printer className="w-3 h-3 lg:w-4 lg:h-4 text-gray-400 animate-pulse" />
          <span className="text-xs lg:text-sm font-medium text-gray-500 hidden sm:inline">Checking...</span>
        </div>
      </div>
    )
  }

  return (
    <>
      <div className="relative">
        <div className={`flex items-center gap-1 lg:gap-3 px-2 lg:px-4 py-1 lg:py-2 rounded-lg border ${
          needsReconnect ? 'bg-yellow-50 border-yellow-300' : 'bg-gray-50'
        }`}>
          <div className="flex items-center gap-1 lg:gap-2">
            <Printer className={`w-3 h-3 lg:w-4 lg:h-4 ${needsReconnect ? 'text-yellow-600' : 'text-gray-600'}`} />
            <span className="text-xs lg:text-sm font-medium text-gray-700 hidden sm:inline">Printer</span>
          </div>
          <button
            onClick={handleToggleClick}
            className={`relative inline-flex h-5 w-9 lg:h-6 lg:w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 ${
              isConnected ? 'bg-purple-600' : needsReconnect ? 'bg-yellow-400' : 'bg-gray-300'
            }`}
            title={needsReconnect ? 'Click to reconnect printer' : ''}
          >
            <span
              className={`inline-block h-3 w-3 lg:h-4 lg:w-4 transform rounded-full bg-white transition-transform ${
                isConnected ? 'translate-x-5 lg:translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
          <span className={`text-xs font-medium ${
            isConnected ? 'text-purple-600' : needsReconnect ? 'text-yellow-600' : 'text-gray-500'
          }`}>
            {isConnected ? 'CONNECTED' : needsReconnect ? 'RECONNECT' : 'OFF'}
          </span>
        </div>
        
        {/* Reconnect tooltip */}
        {needsReconnect && !isConnected && (
          <div className="absolute top-full left-0 mt-2 w-64 p-2 bg-yellow-50 border border-yellow-300 rounded-lg shadow-lg z-10 text-xs text-yellow-800">
            <p className="font-medium">Printer disconnected</p>
            <p className="mt-1">Click the toggle to reconnect your printer</p>
          </div>
        )}
      </div>

      {/* Connect Overlay - Shows when toggle is turned ON */}
      {showConnectOverlay && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full mx-4 max-h-[90vh] overflow-y-auto">
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center">
                  <Printer className="w-5 h-5 text-purple-600" />
                </div>
                <h2 className="text-xl font-bold text-gray-900">Connect Thermal Printer</h2>
              </div>
              <button
                onClick={handleCloseOverlay}
                className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 transition"
              >
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>

            {/* Content */}
            <div className="p-6">
              {/* Printer Manager */}
              <ThermalPrinterManager
                onConnectSuccess={handleConnectSuccess}
                onPrintComplete={handleConnectSuccess}
              />
            </div>

            {/* Footer */}
            <div className="p-6 border-t bg-gray-50 rounded-b-2xl">
              <button
                onClick={handleCloseOverlay}
                className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl hover:bg-gray-100 transition text-sm font-medium text-gray-700"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
