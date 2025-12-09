'use client'

import { useState, useEffect } from 'react'
import { Printer, Bluetooth, Check, X, AlertCircle } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { thermalPrinter, type PrintableInvoice } from '@/lib/thermalPrinter'
import type { InvoiceData } from '@/lib/dynamicInvoiceGenerator'

interface ThermalPrinterManagerProps {
  invoiceData?: InvoiceData
  onPrintComplete?: () => void
  onConnectSuccess?: () => void
}

export default function ThermalPrinterManager({ invoiceData, onPrintComplete, onConnectSuccess }: ThermalPrinterManagerProps) {
  const [isSupported, setIsSupported] = useState(false)
  const [isConnected, setIsConnected] = useState(false)
  const [isConnecting, setIsConnecting] = useState(false)
  const [isPrinting, setIsPrinting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [paperWidth, setPaperWidth] = useState<58 | 80>(58)

  useEffect(() => {
    setIsSupported(thermalPrinter.isBluetoothSupported())
  }, [])

  const handleConnect = async () => {
    setIsConnecting(true)
    setError(null)
    setSuccess(null)

    try {
      await thermalPrinter.connect({ paperWidth })
      setIsConnected(true)
      setSuccess('✅ Printer connected successfully!')
      
      // Call onConnectSuccess callback if provided
      if (onConnectSuccess) {
        onConnectSuccess()
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to connect to printer')
      setIsConnected(false)
    } finally {
      setIsConnecting(false)
    }
  }

  const handleDisconnect = async () => {
    try {
      await thermalPrinter.disconnect()
      setIsConnected(false)
      setSuccess('Printer disconnected')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to disconnect')
    }
  }

  const handleTestPrint = async () => {
    setIsPrinting(true)
    setError(null)
    setSuccess(null)

    try {
      await thermalPrinter.testPrint()
      setSuccess('✅ Test print successful!')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Test print failed')
    } finally {
      setIsPrinting(false)
    }
  }

  const handlePrintInvoice = async () => {
    if (!invoiceData) {
      setError('No invoice data available')
      return
    }

    setIsPrinting(true)
    setError(null)
    setSuccess(null)

    try {
      // Convert InvoiceData to PrintableInvoice format
      const printableInvoice: PrintableInvoice = {
        restaurantName: invoiceData.restaurant_name,
        restaurantAddress: invoiceData.restaurant_address,
        restaurantPhone: invoiceData.restaurant_phone,
        orderNumber: invoiceData.unique_order_id,
        orderDate: new Date(invoiceData.order_date).toLocaleString('en-IN'),
        customerName: invoiceData.customer_name,
        customerPhone: invoiceData.customer_phone,
        tableNumber: invoiceData.table_number,
        orderType: invoiceData.order_type,
        items: invoiceData.items.map(item => ({
          name: item.dish_name,
          quantity: item.quantity,
          price: item.unit_price,
          total: item.total_price
        })),
        subtotal: invoiceData.subtotal,
        discount: invoiceData.discount_amount,
        discountCode: invoiceData.discount_code,
        handlingCharge: invoiceData.handling_charge,
        gatewayCharge: invoiceData.payment_gateway_charge,
        total: invoiceData.total_amount,
        paymentMethod: invoiceData.payment_method
      }

      await thermalPrinter.printInvoice(printableInvoice)
      setSuccess('✅ Invoice printed successfully!')
      
      if (onPrintComplete) {
        onPrintComplete()
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Print failed')
    } finally {
      setIsPrinting(false)
    }
  }

  if (!isSupported) {
    return (
      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
        <div className="flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
          <div>
            <h3 className="font-medium text-yellow-900">Bluetooth Not Supported</h3>
            <p className="text-sm text-yellow-700 mt-1">
              Your browser doesn't support Web Bluetooth. Please use Chrome, Edge, or Opera on desktop/Android.
            </p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-6">
      <div className="flex items-center gap-3 mb-4">
        <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
          isConnected ? 'bg-green-100' : 'bg-gray-100'
        }`}>
          <Printer className={`w-5 h-5 ${isConnected ? 'text-green-600' : 'text-gray-600'}`} />
        </div>
        <div>
          <h3 className="font-semibold text-gray-900">Thermal Receipt Printer</h3>
          <p className="text-sm text-gray-500">
            {isConnected ? 'Connected and ready to print' : 'Connect your Bluetooth printer'}
          </p>
        </div>
      </div>

      {/* Paper width selector */}
      {!isConnected && (
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Paper Width
          </label>
          <div className="flex gap-2">
            <button
              onClick={() => setPaperWidth(58)}
              className={`flex-1 px-4 py-2 rounded-lg border-2 transition ${
                paperWidth === 58
                  ? 'border-purple-600 bg-purple-50 text-purple-700'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              58mm
            </button>
            <button
              onClick={() => setPaperWidth(80)}
              className={`flex-1 px-4 py-2 rounded-lg border-2 transition ${
                paperWidth === 80
                  ? 'border-purple-600 bg-purple-50 text-purple-700'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              80mm
            </button>
          </div>
        </div>
      )}

      {/* Status messages */}
      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg flex items-start gap-2">
          <X className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-red-700">{error}</p>
        </div>
      )}

      {success && (
        <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-lg flex items-start gap-2">
          <Check className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-green-700">{success}</p>
        </div>
      )}

      {/* Action buttons */}
      <div className="flex flex-col gap-2">
        {!isConnected ? (
          <Button
            onClick={handleConnect}
            disabled={isConnecting}
            className="w-full flex items-center justify-center gap-2"
          >
            <Bluetooth className="w-4 h-4" />
            {isConnecting ? 'Connecting...' : 'Connect Printer'}
          </Button>
        ) : (
          <>
            <Button
              onClick={handlePrintInvoice}
              disabled={isPrinting || !invoiceData}
              className="w-full flex items-center justify-center gap-2 bg-purple-600 hover:bg-purple-700"
            >
              <Printer className="w-4 h-4" />
              {isPrinting ? 'Printing...' : 'Print Invoice'}
            </Button>

            <div className="grid grid-cols-2 gap-2">
              <Button
                onClick={handleTestPrint}
                disabled={isPrinting}
                variant="outline"
                className="flex items-center justify-center gap-2"
              >
                Test Print
              </Button>

              <Button
                onClick={handleDisconnect}
                variant="outline"
                className="flex items-center justify-center gap-2 text-red-600 hover:text-red-700 hover:bg-red-50"
              >
                Disconnect
              </Button>
            </div>
          </>
        )}
      </div>

      {/* Instructions */}
      <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
        <h4 className="text-sm font-medium text-blue-900 mb-2">📱 Instructions:</h4>
        <ul className="text-xs text-blue-700 space-y-1">
          <li>1. Turn on your MT580P thermal printer</li>
          <li>2. Enable Bluetooth on your device</li>
          <li>3. Click "Connect Printer" and select your printer</li>
          <li>4. Use "Test Print" to verify connection</li>
          <li>5. Print invoices directly from orders</li>
        </ul>
      </div>
    </div>
  )
}
