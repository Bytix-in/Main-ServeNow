'use client'

import { useState } from 'react'
import { Download, Printer, FileText } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import ThermalPrinterManager from './ThermalPrinterManager'
import { fetchInvoiceData } from '@/lib/dynamicInvoiceGenerator'
import { downloadProfessionalInvoice } from '@/lib/professionalInvoiceGenerator'
import type { InvoiceData } from '@/lib/dynamicInvoiceGenerator'

interface InvoiceActionsProps {
  orderId: string
  orderNumber: string
  paymentStatus: string
  size?: 'sm' | 'md' | 'lg'
}

export default function InvoiceActions({ 
  orderId, 
  orderNumber, 
  paymentStatus,
  size = 'md' 
}: InvoiceActionsProps) {
  const [showPrinterDialog, setShowPrinterDialog] = useState(false)
  const [invoiceData, setInvoiceData] = useState<InvoiceData | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const isPaymentCompleted = paymentStatus === 'completed'

  const loadInvoiceData = async () => {
    if (invoiceData) return // Already loaded

    setIsLoading(true)
    setError(null)

    try {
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
    if (!isPaymentCompleted) {
      alert('Invoice can only be downloaded for completed payments')
      return
    }

    setIsLoading(true)
    setError(null)

    try {
      // Load invoice data if not already loaded
      let data = invoiceData
      if (!data) {
        data = await fetchInvoiceData(orderId)
        setInvoiceData(data)
      }

      // Download professional PDF
      await downloadProfessionalInvoice(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to download invoice')
      alert('Failed to download invoice. Please try again.')
      console.error('Download error:', err)
    } finally {
      setIsLoading(false)
    }
  }

  const handleOpenPrinter = async () => {
    if (!isPaymentCompleted) {
      alert('Invoice can only be printed for completed payments')
      return
    }

    // Load invoice data before opening dialog
    await loadInvoiceData()
    setShowPrinterDialog(true)
  }

  const handleViewInvoice = async () => {
    if (!isPaymentCompleted) {
      alert('Invoice can only be viewed for completed payments')
      return
    }

    setIsLoading(true)
    try {
      // Open invoice in new tab
      const response = await fetch('/api/dynamic-invoice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId,
          options: { format: 'html' }
        })
      })

      if (!response.ok) throw new Error('Failed to generate invoice')

      const html = await response.text()
      const newWindow = window.open('', '_blank')
      if (newWindow) {
        newWindow.document.write(html)
        newWindow.document.close()
      }
    } catch (err) {
      alert('Failed to view invoice')
      console.error('View error:', err)
    } finally {
      setIsLoading(false)
    }
  }

  if (!isPaymentCompleted) {
    return (
      <span className="text-xs text-gray-400">
        N/A
      </span>
    )
  }

  const buttonSize = size === 'sm' ? 'h-7 w-7 p-0' : size === 'lg' ? 'h-10 w-10 p-0' : 'h-8 w-8 p-0'
  const iconSize = size === 'sm' ? 'w-3 h-3' : size === 'lg' ? 'w-5 h-5' : 'w-4 h-4'

  return (
    <>
      <div className="flex items-center gap-1">
        {/* View Invoice */}
        <Button
          onClick={handleViewInvoice}
          size="sm"
          variant="outline"
          disabled={isLoading}
          className={buttonSize}
          title="View Invoice"
        >
          {isLoading ? (
            <div className="animate-spin rounded-full h-3 w-3 border-b border-gray-600"></div>
          ) : (
            <FileText className={iconSize} />
          )}
        </Button>

        {/* Download PDF */}
        <Button
          onClick={handleDownloadPDF}
          size="sm"
          variant="outline"
          disabled={isLoading}
          className={buttonSize}
          title="Download PDF"
        >
          {isLoading ? (
            <div className="animate-spin rounded-full h-3 w-3 border-b border-gray-600"></div>
          ) : (
            <Download className={iconSize} />
          )}
        </Button>

        {/* Thermal Print */}
        <Button
          onClick={handleOpenPrinter}
          size="sm"
          variant="outline"
          disabled={isLoading}
          className={buttonSize}
          title="Print Receipt"
        >
          <Printer className={iconSize} />
        </Button>
      </div>

      {/* Thermal Printer Dialog */}
      <Dialog
        isOpen={showPrinterDialog}
        onClose={() => setShowPrinterDialog(false)}
        title={`Print Receipt - Order #${orderNumber}`}
      >
        <div className="p-4">
          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
              {error}
            </div>
          )}

          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600"></div>
            </div>
          ) : (
            <ThermalPrinterManager
              invoiceData={invoiceData || undefined}
              onPrintComplete={() => {
                setShowPrinterDialog(false)
              }}
            />
          )}
        </div>
      </Dialog>
    </>
  )
}
