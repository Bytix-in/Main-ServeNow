import { NextRequest, NextResponse } from 'next/server'
import { fetchInvoiceData } from '@/lib/dynamicInvoiceGenerator'
import { generateProfessionalInvoicePDF } from '@/lib/professionalInvoiceGenerator'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { orderId } = body

    if (!orderId) {
      return NextResponse.json(
        { error: 'Order ID is required' },
        { status: 400 }
      )
    }

    // Fetch invoice data
    const invoiceData = await fetchInvoiceData(orderId)

    // Generate professional PDF
    const pdfBlob = await generateProfessionalInvoicePDF(invoiceData)

    // Convert blob to buffer
    const buffer = Buffer.from(await pdfBlob.arrayBuffer())

    // Return PDF
    return new NextResponse(buffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="invoice-${invoiceData.unique_order_id}.pdf"`,
        'Cache-Control': 'no-cache, no-store, must-revalidate'
      }
    })

  } catch (error) {
    console.error('Professional invoice generation error:', error)
    return NextResponse.json(
      { 
        error: 'Failed to generate invoice',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}

export const dynamic = 'force-dynamic'
