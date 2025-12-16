// API Route: /api/invoice/generate-upi-qr
// Generate UPI QR code for invoice payment

import { NextRequest, NextResponse } from 'next/server'
import { generateUPIQR } from '@/lib/upi-service'
import type { GenerateUPIQRRequest } from '@/types/upi.types'

/**
 * POST - Generate UPI QR code
 * Body: { restaurant_id, order_id, invoice_id, amount, table_number? }
 */
export async function POST(request: NextRequest) {
  try {
    const body: GenerateUPIQRRequest = await request.json()
    const { restaurant_id, order_id, invoice_id, amount, table_number } = body

    // Validate required fields
    if (!restaurant_id) {
      return NextResponse.json(
        { error: 'Restaurant ID is required' },
        { status: 400 }
      )
    }

    if (!order_id) {
      return NextResponse.json(
        { error: 'Order ID is required' },
        { status: 400 }
      )
    }

    if (!invoice_id) {
      return NextResponse.json(
        { error: 'Invoice ID is required' },
        { status: 400 }
      )
    }

    if (!amount || typeof amount !== 'number') {
      return NextResponse.json(
        { error: 'Valid amount is required' },
        { status: 400 }
      )
    }

    // Generate UPI QR code
    const qrResponse = await generateUPIQR({
      restaurant_id,
      order_id,
      invoice_id,
      amount,
      table_number
    })

    return NextResponse.json({
      success: true,
      data: qrResponse
    })
  } catch (error) {
    console.error('Error generating UPI QR code:', error)
    return NextResponse.json(
      { 
        error: 'Failed to generate UPI QR code',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}
