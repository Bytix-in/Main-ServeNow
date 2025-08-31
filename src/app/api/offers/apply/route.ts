import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { applyOfferSchema } from '@/schemas'
import type { ApplyOfferInput, OfferValidationResult } from '@/types/offers'

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  }
)

// Apply offer to an order and record usage
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    
    // Validate input
    const validationResult = applyOfferSchema.safeParse(body)
    if (!validationResult.success) {
      return NextResponse.json(
        { error: 'Invalid input', details: validationResult.error.errors },
        { status: 400 }
      )
    }

    const data = validationResult.data as ApplyOfferInput
    const { order_id, ...offerData } = body

    if (!order_id) {
      return NextResponse.json(
        { error: 'Order ID is required' },
        { status: 400 }
      )
    }

    // First validate the offer
    const validateResponse = await fetch(`${request.nextUrl.origin}/api/offers/validate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(offerData)
    })

    const validation: OfferValidationResult = await validateResponse.json()

    if (!validation.valid || !validation.offer) {
      return NextResponse.json({
        success: false,
        error: validation.error || 'Invalid offer'
      })
    }

    // Record offer usage
    const { error: usageError } = await supabaseAdmin
      .from('offer_usage')
      .insert([{
        offer_id: validation.offer.id,
        order_id: order_id,
        customer_phone: data.customer_phone,
        discount_amount: validation.discount_amount
      }])

    if (usageError) {
      console.error('Error recording offer usage:', usageError)
      return NextResponse.json(
        { error: 'Failed to apply offer' },
        { status: 500 }
      )
    }

    // Update offer usage count
    const { error: updateError } = await supabaseAdmin
      .from('offers')
      .update({ 
        current_usage: validation.offer.current_usage + 1,
        updated_at: new Date().toISOString()
      })
      .eq('id', validation.offer.id)

    if (updateError) {
      console.error('Error updating offer usage count:', updateError)
      // Don't fail the request, just log the error
    }

    // Check if offer has reached its limit and update status
    if (validation.offer.usage_limit && 
        validation.offer.current_usage + 1 >= validation.offer.usage_limit) {
      await supabaseAdmin
        .from('offers')
        .update({ status: 'exhausted' })
        .eq('id', validation.offer.id)
    }

    return NextResponse.json({
      success: true,
      discount: {
        offer_id: validation.offer.id,
        offer_title: validation.offer.title,
        discount_type: validation.offer.discount_type,
        discount_amount: validation.discount_amount,
        applicable_items: validation.applicable_items,
        free_items: validation.free_items
      },
      message: `Offer applied successfully! You saved ₹${validation.discount_amount}`
    })
  } catch (error) {
    console.error('Error in POST /api/offers/apply:', error)
    return NextResponse.json(
      { error: 'Failed to apply offer' },
      { status: 500 }
    )
  }
}