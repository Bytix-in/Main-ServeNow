import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { autoRefreshToken: false, persistSession: false } }
)

// Update batch
export async function PUT(
  req: NextRequest,
  { params }: { params: { batchId: string } }
) {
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

    const { batchId } = params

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

    // Get current batch to calculate quantity difference
    const { data: currentBatch, error: fetchError } = await supabaseAdmin
      .from('inventory_batches')
      .select('*')
      .eq('id', batchId)
      .eq('restaurant_id', restaurant_id)
      .single()

    if (fetchError || !currentBatch) {
      return NextResponse.json(
        { error: 'Batch not found' },
        { status: 404 }
      )
    }

    // Calculate the difference in quantity
    const quantityDiff = Number(quantity_purchased) - Number(currentBatch.quantity_purchased)
    const newQuantityRemaining = Number(currentBatch.quantity_remaining) + quantityDiff

    if (newQuantityRemaining < 0) {
      return NextResponse.json(
        { error: 'Cannot reduce quantity below consumed amount' },
        { status: 400 }
      )
    }

    // Update batch
    const { data: updatedBatch, error: updateError } = await supabaseAdmin
      .from('inventory_batches')
      .update({
        quantity_purchased: Number(quantity_purchased),
        quantity_remaining: newQuantityRemaining,
        purchase_price_per_unit: Number(purchase_price_per_unit),
        purchase_date: purchase_date ? new Date(purchase_date).toISOString() : currentBatch.purchase_date,
        batch_number: batch_number || null,
        notes: notes || null
      })
      .eq('id', batchId)
      .eq('restaurant_id', restaurant_id)
      .select()
      .single()

    if (updateError) {
      return NextResponse.json(
        { error: `Failed to update batch: ${updateError.message}` },
        { status: 500 }
      )
    }

    // Update inventory item quantity
    if (quantityDiff !== 0) {
      // Get current inventory quantity
      const { data: inventoryItem, error: fetchInventoryError } = await supabaseAdmin
        .from('inventory_items')
        .select('quantity_available')
        .eq('item_id', item_id)
        .eq('restaurant_id', restaurant_id)
        .single()

      if (!fetchInventoryError && inventoryItem) {
        const newInventoryQuantity = Number(inventoryItem.quantity_available) + quantityDiff

        const { error: inventoryError } = await supabaseAdmin
          .from('inventory_items')
          .update({
            quantity_available: newInventoryQuantity,
            last_updated: new Date().toISOString()
          })
          .eq('item_id', item_id)
          .eq('restaurant_id', restaurant_id)

        if (inventoryError) {
          console.error('Failed to update inventory quantity:', inventoryError)
        }
      }
    }

    return NextResponse.json({
      success: true,
      batch: updatedBatch,
      message: 'Batch updated successfully'
    })
  } catch (error) {
    console.error('Error updating batch:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// Delete batch
export async function DELETE(
  req: NextRequest,
  { params }: { params: { batchId: string } }
) {
  try {
    const { searchParams } = new URL(req.url)
    const restaurantId = searchParams.get('restaurant_id')

    const { batchId } = params

    if (!restaurantId) {
      return NextResponse.json(
        { error: 'restaurant_id is required' },
        { status: 400 }
      )
    }

    // Get batch details before deletion
    const { data: batch, error: fetchError } = await supabaseAdmin
      .from('inventory_batches')
      .select('*')
      .eq('id', batchId)
      .eq('restaurant_id', restaurantId)
      .single()

    if (fetchError || !batch) {
      return NextResponse.json(
        { error: 'Batch not found' },
        { status: 404 }
      )
    }

    // Check if batch has been consumed
    if (Number(batch.quantity_remaining) < Number(batch.quantity_purchased)) {
      return NextResponse.json(
        { error: 'Cannot delete a batch that has been partially consumed. Please adjust inventory manually.' },
        { status: 400 }
      )
    }

    // Delete batch
    const { error: deleteError } = await supabaseAdmin
      .from('inventory_batches')
      .delete()
      .eq('id', batchId)
      .eq('restaurant_id', restaurantId)

    if (deleteError) {
      return NextResponse.json(
        { error: `Failed to delete batch: ${deleteError.message}` },
        { status: 500 }
      )
    }

    // Update inventory item quantity (subtract the remaining quantity)
    // Get current inventory quantity
    const { data: inventoryItem, error: fetchInventoryError } = await supabaseAdmin
      .from('inventory_items')
      .select('quantity_available')
      .eq('item_id', batch.item_id)
      .eq('restaurant_id', restaurantId)
      .single()

    if (!fetchInventoryError && inventoryItem) {
      const newInventoryQuantity = Number(inventoryItem.quantity_available) - Number(batch.quantity_remaining)

      const { error: inventoryError } = await supabaseAdmin
        .from('inventory_items')
        .update({
          quantity_available: newInventoryQuantity,
          last_updated: new Date().toISOString()
        })
        .eq('item_id', batch.item_id)
        .eq('restaurant_id', restaurantId)

      if (inventoryError) {
        console.error('Failed to update inventory quantity:', inventoryError)
      }
    }

    return NextResponse.json({
      success: true,
      message: 'Batch deleted successfully'
    })
  } catch (error) {
    console.error('Error deleting batch:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
