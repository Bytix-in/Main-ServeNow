/**
 * Professional Invoice Generator using PDFMake
 * Generates beautiful, print-ready invoices with proper formatting
 */

import type { InvoiceData } from './dynamicInvoiceGenerator'

// PDFMake types (will be imported dynamically)
type TDocumentDefinitions = any
type TFontDictionary = any

/**
 * Generate professional PDF invoice using PDFMake
 */
export async function generateProfessionalInvoicePDF(invoiceData: InvoiceData): Promise<Blob> {
  // Dynamic import to avoid SSR issues
  const pdfMake = await import('pdfmake/build/pdfmake')
  const pdfFonts = await import('pdfmake/build/vfs_fonts')
  
  // @ts-ignore
  pdfMake.vfs = pdfFonts.pdfMake.vfs

  const formatCurrency = (amount: number): string => `₹${amount.toFixed(2)}`
  const formatDate = (dateString: string): string => {
    return new Date(dateString).toLocaleString('en-IN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    })
  }

  // Build items table
  const itemsTableBody = [
    // Header row
    [
      { text: 'Item', style: 'tableHeader', fillColor: '#8b5cf6', color: '#ffffff' },
      { text: 'Qty', style: 'tableHeader', alignment: 'center', fillColor: '#8b5cf6', color: '#ffffff' },
      { text: 'Price', style: 'tableHeader', alignment: 'right', fillColor: '#8b5cf6', color: '#ffffff' },
      { text: 'Total', style: 'tableHeader', alignment: 'right', fillColor: '#8b5cf6', color: '#ffffff' }
    ],
    // Data rows
    ...invoiceData.items.map((item, index) => [
      {
        stack: [
          { text: item.dish_name, style: 'itemName' },
          item.dish_description ? { text: item.dish_description, style: 'itemDescription' } : {}
        ]
      },
      { text: item.quantity.toString(), alignment: 'center' },
      { text: formatCurrency(item.unit_price), alignment: 'right' },
      { text: formatCurrency(item.total_price), alignment: 'right', bold: true }
    ])
  ]

  // Build summary rows
  const summaryRows: any[] = [
    [
      { text: 'Subtotal:', alignment: 'right', colSpan: 3, border: [false, true, false, false] },
      {},
      {},
      { text: formatCurrency(invoiceData.subtotal), alignment: 'right', border: [false, true, false, false] }
    ]
  ]

  // Add discount if applicable
  if (invoiceData.discount_amount && invoiceData.discount_amount > 0) {
    summaryRows.push([
      {
        stack: [
          { text: 'Discount Applied', color: '#059669' },
          invoiceData.discount_code ? { text: `Code: ${invoiceData.discount_code}`, fontSize: 9, color: '#6b7280' } : {},
          invoiceData.offer_title ? { text: invoiceData.offer_title, fontSize: 9, color: '#6b7280' } : {}
        ],
        alignment: 'right',
        colSpan: 3,
        border: [false, false, false, false]
      },
      {},
      {},
      { text: `-${formatCurrency(invoiceData.discount_amount)}`, alignment: 'right', color: '#059669', border: [false, false, false, false] }
    ])
  }

  // Add gateway charge if applicable
  if (invoiceData.payment_gateway_charge && invoiceData.payment_gateway_charge > 0) {
    summaryRows.push([
      { text: 'Payment Gateway Charge (2.4%):', alignment: 'right', colSpan: 3, border: [false, false, false, false] },
      {},
      {},
      { text: formatCurrency(invoiceData.payment_gateway_charge), alignment: 'right', border: [false, false, false, false] }
    ])
  }

  // Add total
  summaryRows.push([
    { text: 'TOTAL AMOUNT:', alignment: 'right', colSpan: 3, bold: true, fontSize: 14, color: '#8b5cf6', border: [false, true, false, false] },
    {},
    {},
    { text: formatCurrency(invoiceData.total_amount), alignment: 'right', bold: true, fontSize: 14, color: '#8b5cf6', border: [false, true, false, false] }
  ])

  // Document definition
  const docDefinition: TDocumentDefinitions = {
    pageSize: 'A4',
    pageMargins: [40, 60, 40, 60],
    
    header: {
      margin: [40, 20, 40, 0],
      columns: [
        {
          width: '*',
          text: ''
        },
        {
          width: 'auto',
          text: `Invoice #${invoiceData.unique_order_id}`,
          style: 'invoiceNumber',
          alignment: 'right'
        }
      ]
    },

    footer: (currentPage: number, pageCount: number) => {
      return {
        margin: [40, 0, 40, 20],
        columns: [
          {
            width: '*',
            text: 'This is a computer-generated invoice. No signature required.',
            style: 'footer',
            alignment: 'left'
          },
          {
            width: 'auto',
            text: `Page ${currentPage} of ${pageCount}`,
            style: 'footer',
            alignment: 'right'
          }
        ]
      }
    },

    content: [
      // Title
      {
        text: 'INVOICE',
        style: 'title',
        alignment: 'center',
        margin: [0, 0, 0, 10]
      },

      // Status badges
      {
        columns: [
          {
            width: '*',
            text: ''
          },
          {
            width: 'auto',
            stack: [
              {
                text: `Order: ${invoiceData.order_status.toUpperCase()}`,
                style: 'statusBadge',
                alignment: 'center'
              },
              {
                text: `Payment: ${invoiceData.payment_status.toUpperCase()}`,
                style: 'statusBadge',
                alignment: 'center',
                margin: [0, 5, 0, 0]
              },
              invoiceData.payment_method ? {
                text: `Method: ${invoiceData.payment_method === 'cash' ? 'CASH' : 'ONLINE'}`,
                style: 'statusBadge',
                alignment: 'center',
                margin: [0, 5, 0, 0]
              } : {}
            ]
          },
          {
            width: '*',
            text: ''
          }
        ],
        margin: [0, 0, 0, 20]
      },

      // Restaurant and Customer details
      {
        columns: [
          {
            width: '48%',
            stack: [
              { text: 'Restaurant Details', style: 'sectionHeader' },
              { text: invoiceData.restaurant_name, style: 'companyName' },
              { text: invoiceData.restaurant_address || 'Address not available', style: 'details' },
              { text: `Phone: ${invoiceData.restaurant_phone || 'N/A'}`, style: 'details' }
            ]
          },
          {
            width: '4%',
            text: ''
          },
          {
            width: '48%',
            stack: [
              { text: 'Customer Details', style: 'sectionHeader' },
              { text: invoiceData.customer_name, style: 'customerName' },
              { text: `Phone: +91 ${invoiceData.customer_phone}`, style: 'details' },
              invoiceData.order_type === 'online' && invoiceData.customer_address ? 
                { text: `Address: ${invoiceData.customer_address}`, style: 'details' } : {},
              invoiceData.table_number ? 
                { text: `Table: ${invoiceData.table_number}`, style: 'details' } : {},
              { text: `Date: ${formatDate(invoiceData.order_date)}`, style: 'details' },
              invoiceData.order_type ? 
                { text: `Type: ${invoiceData.order_type === 'online' ? 'Online Delivery' : 'Dine-in'}`, style: 'details' } : {}
            ]
          }
        ],
        margin: [0, 0, 0, 30]
      },

      // Items table
      {
        table: {
          headerRows: 1,
          widths: ['*', 'auto', 'auto', 'auto'],
          body: itemsTableBody
        },
        layout: {
          fillColor: (rowIndex: number) => {
            return rowIndex === 0 ? '#8b5cf6' : (rowIndex % 2 === 0 ? '#f9fafb' : null)
          },
          hLineWidth: () => 0.5,
          vLineWidth: () => 0.5,
          hLineColor: () => '#e5e7eb',
          vLineColor: () => '#e5e7eb'
        },
        margin: [0, 0, 0, 20]
      },

      // Summary table
      {
        table: {
          widths: ['*', 'auto', 'auto', 'auto'],
          body: summaryRows
        },
        layout: 'noBorders',
        margin: [0, 0, 0, 20]
      },

      // Savings message if discount applied
      invoiceData.discount_amount && invoiceData.discount_amount > 0 ? {
        text: `🎉 You saved ${formatCurrency(invoiceData.discount_amount)} on this order!`,
        style: 'savingsMessage',
        alignment: 'center',
        margin: [0, 10, 0, 20]
      } : {},

      // Footer info
      {
        stack: [
          { text: 'ServeNow - Digital Restaurant Ordering System', style: 'brandFooter', alignment: 'center' },
          { text: 'www.servenow.in', style: 'websiteFooter', alignment: 'center' },
          { text: `Generated on: ${new Date().toLocaleString('en-IN')}`, style: 'generatedInfo', alignment: 'center' }
        ],
        margin: [0, 30, 0, 0]
      }
    ],

    styles: {
      title: {
        fontSize: 28,
        bold: true,
        color: '#8b5cf6'
      },
      invoiceNumber: {
        fontSize: 12,
        color: '#6b7280'
      },
      statusBadge: {
        fontSize: 10,
        bold: true,
        color: '#374151',
        background: '#f3f4f6'
      },
      sectionHeader: {
        fontSize: 14,
        bold: true,
        color: '#8b5cf6',
        margin: [0, 0, 0, 10]
      },
      companyName: {
        fontSize: 16,
        bold: true,
        margin: [0, 0, 0, 5]
      },
      customerName: {
        fontSize: 14,
        bold: true,
        margin: [0, 0, 0, 5]
      },
      details: {
        fontSize: 10,
        color: '#4b5563',
        margin: [0, 2, 0, 2]
      },
      tableHeader: {
        bold: true,
        fontSize: 11,
        margin: [0, 5, 0, 5]
      },
      itemName: {
        fontSize: 11,
        bold: true
      },
      itemDescription: {
        fontSize: 9,
        color: '#6b7280',
        italics: true
      },
      savingsMessage: {
        fontSize: 12,
        bold: true,
        color: '#059669',
        background: '#f0fdf4'
      },
      brandFooter: {
        fontSize: 12,
        bold: true,
        color: '#8b5cf6',
        margin: [0, 0, 0, 5]
      },
      websiteFooter: {
        fontSize: 10,
        color: '#6b7280',
        margin: [0, 0, 0, 10]
      },
      generatedInfo: {
        fontSize: 8,
        color: '#9ca3af'
      },
      footer: {
        fontSize: 8,
        color: '#6b7280'
      }
    },

    defaultStyle: {
      font: 'Roboto',
      fontSize: 10
    }
  }

  // Generate PDF
  return new Promise((resolve, reject) => {
    try {
      const pdfDocGenerator = pdfMake.createPdf(docDefinition)
      pdfDocGenerator.getBlob((blob: Blob) => {
        resolve(blob)
      })
    } catch (error) {
      reject(error)
    }
  })
}

/**
 * Download professional invoice as PDF
 */
export async function downloadProfessionalInvoice(invoiceData: InvoiceData): Promise<void> {
  try {
    const blob = await generateProfessionalInvoicePDF(invoiceData)
    
    // Create download link
    const url = window.URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `invoice-${invoiceData.unique_order_id}.pdf`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    window.URL.revokeObjectURL(url)
  } catch (error) {
    console.error('Failed to download invoice:', error)
    throw error
  }
}
