import { NextRequest, NextResponse } from 'next/server'
import { addStockBatch } from '@/lib/inventory-batch-fifo'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const {
      restaurant_id,
      item_id,
      quantity_purchased,
      purchase_price_per_unit,
      purchase_date,
      batch_number,
      notes
    } = body

    // Validation
    if (!restaurant_id || !item_id) {
      return NextResponse.json(
        { error: 'Missing required fields: restaurant_id, item_id' },
        { status: 400 }
      )
    }

    if (!quantity_purchased || quantity_purchased <= 0) {
      return NextResponse.json(
        { error: 'Quantity must be greater than 0' },
        { status: 400 }
      )
    }

    if (purchase_price_per_unit === undefined || purchase_price_per_unit < 0) {
      return NextResponse.json(
        { error: 'Price cannot be negative' },
        { status: 400 }
      )
    }

    // Add batch
    const result = await addStockBatch({
      item_id,
      restaurant_id,
      quantity_purchased: Number(quantity_purchased),
      purchase_price_per_unit: Number(purchase_price_per_unit),
      purchase_date: purchase_date ? new Date(purchase_date) : new Date(),
      batch_number: batch_number || undefined,
      notes: notes || undefined
    })

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || 'Failed to add batch' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      batch_id: result.batchId,
      message: 'Stock batch added successfully'
    })
  } catch (error) {
    console.error('Error adding stock batch:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
