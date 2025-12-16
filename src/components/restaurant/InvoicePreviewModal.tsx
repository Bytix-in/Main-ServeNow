'use client'

import { useState, useEffect } from 'react'
import { X, Download, Printer, Loader2 } from 'lucide-react'
import { fetchInvoiceData, generateInvoiceHTML } from '@/lib/dynamicInvoiceGenerator'
import { downloadProfessionalInvoice } from '@/lib/professionalInvoiceGenerator'
import { thermalPrinter } from '@/lib/thermalPrinter'
import type { InvoiceData } from '@/lib/dynamicInvoiceGenerator'
import type { PrintableInvoice } from '@/lib/thermalPrinter'

interface InvoicePreviewModalProps {
  orderId: string
  orderNumber: string
  onClose: () => void
}

export default function InvoicePreviewModal({ orderId, orderNumber, onClose }: InvoicePreviewModalProps) {
  const [invoiceData, setInvoiceData] = useState<InvoiceData | null>(null)
  const [invoiceHTML, setInvoiceHTML] = useState<string>('')
  const [isLoading, setIsLoading] = useState(true)
  const [isDownloading, setIsDownloading] = useState(false)
  const [isPrinting, setIsPrinting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Load invoice data on mount
  useEffect(() => {
    loadInvoice()
  }, [orderId])

  const loadInvoice = async () => {
    setIsLoading(true)
    setError(null)

    try {
      // Fetch invoice HTML from API which includes UPI QR code
      // skipPhoneCheck=true allows restaurant dashboard to view invoices
      const response = await fetch(`/api/dynamic-invoice?orderId=${orderId}&skipPhoneCheck=true&format=html`)
      
      if (!response.ok) {
        throw new Error('Failed to fetch invoice')
      }
      
      const html = await response.text()
      setInvoiceHTML(html)
      
      // Also fetch invoice data for other operations
      const data = await fetchInvoiceData(orderId)
      setInvoiceData(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load invoice')
      console.error('Failed to load invoice:', err)
    } finally {
      setIsLoading(false)
    }
  }

  const handleDownloadPDF = async () => {
    if (!invoiceData) return

    setIsDownloading(true)
    try {
      await downloadProfessionalInvoice(invoiceData)
    } catch (err) {
      console.error('Download error:', err)
    } finally {
      setIsDownloading(false)
    }
  }

  const handlePrintInvoice = async () => {
    if (!invoiceData) return

    // Check if printer is connected
    if (!thermalPrinter.isConnected()) {
      return
    }

    setIsPrinting(true)
    try {
      // Debug: Log invoice data before conversion
      console.log('📋 Invoice data from database:', invoiceData)

      // Generate UPI QR data if payment method is UPI/online
      let upiQRData: string | undefined
      
      if (invoiceData.payment_method === 'upi' || invoiceData.payment_method === 'online') {
        try {
          // First get restaurant_id from the order
          const { supabase } = await import('@/lib/supabase')
          const { data: orderData } = await supabase
            .from('orders')
            .select('restaurant_id')
            .eq('id', orderId)
            .single()

          if (orderData?.restaurant_id) {
            const response = await fetch('/api/invoice/generate-upi-qr', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                restaurant_id: orderData.restaurant_id,
                order_id: orderId,
                invoice_id: invoiceData.unique_order_id,
                amount: invoiceData.total_amount,
                table_number: invoiceData.table_number
              })
            })

            if (response.ok) {
              const responseData = await response.json()
              upiQRData = responseData.data?.upi_string // Use the UPI string for thermal printer
            }
          }
        } catch (error) {
          console.error('Failed to generate UPI QR for thermal printer:', error)
          // Continue without QR code
        }
      }

      // Convert to printable format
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
        paymentMethod: invoiceData.payment_method,
        upiQRData: upiQRData // Add UPI QR data
      }

      // Debug: Log converted data
      console.log('🖨️ Printable invoice data:', printableInvoice)

      await thermalPrinter.printInvoice(printableInvoice)
      // Invoice printed successfully
    } catch (err) {
      console.error('Print error:', err)
    } finally {
      setIsPrinting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 backdrop-blur-sm overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl w-[400px] mx-4 my-8 max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b flex-shrink-0">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-purple-100 rounded-full flex items-center justify-center">
              <Printer className="w-4 h-4 text-purple-600" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-gray-900">Invoice Preview</h2>
              <p className="text-xs text-gray-500">Order #{orderNumber}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 flex items-center justify-center rounded-full hover:bg-gray-100 transition"
          >
            <X className="w-4 h-4 text-gray-500" />
          </button>
        </div>

        {/* Invoice Preview */}
        <div className="flex-1 overflow-y-auto p-4">
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-8 h-8 text-purple-600 animate-spin" />
            </div>
          ) : error ? (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
              <p className="text-red-700">{error}</p>
            </div>
          ) : (
            <div 
              className="bg-white border border-gray-200 rounded-lg overflow-hidden"
              dangerouslySetInnerHTML={{ __html: invoiceHTML }}
            />
          )}
        </div>

        {/* Action Buttons */}
        <div className="p-4 border-t bg-gray-50 rounded-b-2xl flex-shrink-0">
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={handleDownloadPDF}
              disabled={isDownloading || isLoading || !!error}
              className="flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition disabled:opacity-50 disabled:cursor-not-allowed text-sm font-medium"
            >
              {isDownloading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Downloading...</span>
                </>
              ) : (
                <>
                  <Download className="w-4 h-4" />
                  <span>Download PDF</span>
                </>
              )}
            </button>

            <button
              onClick={handlePrintInvoice}
              disabled={isPrinting || isLoading || !!error}
              className="flex items-center justify-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition disabled:opacity-50 disabled:cursor-not-allowed text-sm font-medium"
            >
              {isPrinting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Printing...</span>
                </>
              ) : (
                <>
                  <Printer className="w-4 h-4" />
                  <span>Print Invoice</span>
                </>
              )}
            </button>
          </div>

          {!thermalPrinter.isConnected() && (
            <div className="mt-3 p-2 bg-yellow-50 border border-yellow-200 rounded-lg text-xs text-yellow-800">
              <p className="font-medium">⚠️ Printer not connected</p>
              <p className="mt-1">Connect your printer from the dashboard to enable printing.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
