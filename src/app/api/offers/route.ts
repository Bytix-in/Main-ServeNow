import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { createOfferSchema } from '@/schemas'
import type { CreateOfferInput } from '@/types/offers'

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

// Get offers for a restaurant
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const restaurantId = searchParams.get('restaurant_id')
    const status = searchParams.get('status')
    const type = searchParams.get('type')
    const includeItems = searchParams.get('include_items') === 'true'

    console.log('GET /api/offers called with:', { restaurantId, status, type, includeItems })

    if (!restaurantId) {
      return NextResponse.json(
        { error: 'Restaurant ID is required' },
        { status: 400 }
      )
    }

    let query = supabaseAdmin
      .from('offers')
      .select(includeItems ? `
        *,
        offer_items (
          id,
          menu_item_id,
          menu_items (
            id,
            name,
            price,
            image_url
          )
        )
      ` : '*')
      .eq('restaurant_id', restaurantId)
      .order('created_at', { ascending: false })

    if (status) {
      query = query.eq('status', status)
    }

    if (type) {
      query = query.eq('type', type)
    }

    const { data: offers, error } = await query

    if (error) {
      console.error('Error fetching offers:', error)
      return NextResponse.json(
        { error: 'Failed to fetch offers' },
        { status: 500 }
      )
    }

    // Update expired offers
    const now = new Date().toISOString()
    const expiredOffers = offers?.filter(offer => 
      offer.status === 'active' && new Date(offer.end_date) < new Date(now)
    ) || []

    if (expiredOffers.length > 0) {
      await supabaseAdmin
        .from('offers')
        .update({ status: 'expired' })
        .in('id', expiredOffers.map(offer => offer.id))
    }

    return NextResponse.json({
      success: true,
      offers: offers || []
    })
  } catch (error) {
    console.error('Error in GET /api/offers:', error)
    return NextResponse.json(
      { error: 'Failed to fetch offers' },
      { status: 500 }
    )
  }
}

// Create new offer
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    console.log('Received offer creation request:', body)
    
    // Validate input
    const validationResult = createOfferSchema.safeParse(body)
    if (!validationResult.success) {
      console.error('Validation failed:', validationResult.error.errors)
      return NextResponse.json(
        { error: 'Invalid input', details: validationResult.error.errors },
        { status: 400 }
      )
    }

    const data = validationResult.data as CreateOfferInput
    
    if (!body.restaurant_id) {
      return NextResponse.json(
        { error: 'Restaurant ID is required' },
        { status: 400 }
      )
    }

    // Check if coupon code already exists for this restaurant
    if (data.type === 'coupon' && data.code) {
      const { data: existingCoupon } = await supabaseAdmin
        .from('offers')
        .select('id')
        .eq('restaurant_id', body.restaurant_id)
        .eq('code', data.code)
        .eq('status', 'active')
        .single()

      if (existingCoupon) {
        return NextResponse.json(
          { error: 'Coupon code already exists' },
          { status: 400 }
        )
      }
    }

    // Prepare offer data
    const offerData = {
      restaurant_id: body.restaurant_id,
      type: data.type,
      code: data.code || null,
      title: data.title,
      description: data.description || null,
      discount_type: data.discount_type,
      discount_value: data.discount_value,
      minimum_order_value: data.minimum_order_value,
      start_date: data.start_date,
      end_date: data.end_date,
      usage_limit: data.usage_limit || null,
      per_user_limit: data.per_user_limit,
      applies_to: data.applies_to,
      status: 'active'
    }

    // Insert offer
    const { data: offer, error } = await supabaseAdmin
      .from('offers')
      .insert([offerData])
      .select()
      .single()

    if (error) {
      console.error('Error creating offer:', error)
      return NextResponse.json(
        { error: 'Failed to create offer', details: error.message },
        { status: 500 }
      )
    }

    // If applies to specific items, create offer_items mappings
    if (data.applies_to === 'items' && data.applicable_item_ids && data.applicable_item_ids.length > 0) {
      const offerItemsData = data.applicable_item_ids.map(itemId => ({
        offer_id: offer.id,
        menu_item_id: itemId
      }))

      const { error: itemsError } = await supabaseAdmin
        .from('offer_items')
        .insert(offerItemsData)

      if (itemsError) {
        console.error('Error creating offer items:', itemsError)
        // Don't fail the whole operation, just log the error
      }
    }

    return NextResponse.json({
      success: true,
      offer,
      message: 'Offer created successfully'
    }, { status: 201 })
  } catch (error) {
    console.error('Error in POST /api/offers:', error)
    return NextResponse.json(
      { error: 'Failed to create offer' },
      { status: 500 }
    )
  }
}

// Update offer
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    
    // Basic validation for update
    if (!body.id) {
      return NextResponse.json(
        { error: 'Offer ID is required' },
        { status: 400 }
      )
    }

    const { id, applicable_item_ids, ...updateData } = body

    // Update offer
    const { data: offer, error } = await supabaseAdmin
      .from('offers')
      .update({
        ...updateData,
        updated_at: new Date().toISOString()
      })
      .eq('id', id)
      .select()
      .single()

    if (error) {
      console.error('Error updating offer:', error)
      return NextResponse.json(
        { error: 'Failed to update offer' },
        { status: 500 }
      )
    }

    // Update offer items if provided
    if (applicable_item_ids !== undefined) {
      // Delete existing mappings
      await supabaseAdmin
        .from('offer_items')
        .delete()
        .eq('offer_id', id)

      // Create new mappings if any
      if (applicable_item_ids.length > 0) {
        const offerItemsData = applicable_item_ids.map(itemId => ({
          offer_id: id,
          menu_item_id: itemId
        }))

        await supabaseAdmin
          .from('offer_items')
          .insert(offerItemsData)
      }
    }

    return NextResponse.json({
      success: true,
      offer,
      message: 'Offer updated successfully'
    })
  } catch (error) {
    console.error('Error in PUT /api/offers:', error)
    return NextResponse.json(
      { error: 'Failed to update offer' },
      { status: 500 }
    )
  }
}

// Delete offer
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')

    if (!id) {
      return NextResponse.json(
        { error: 'Offer ID is required' },
        { status: 400 }
      )
    }

    const { error } = await supabaseAdmin
      .from('offers')
      .delete()
      .eq('id', id)

    if (error) {
      console.error('Error deleting offer:', error)
      return NextResponse.json(
        { error: 'Failed to delete offer' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      message: 'Offer deleted successfully'
    })
  } catch (error) {
    console.error('Error in DELETE /api/offers:', error)
    return NextResponse.json(
      { error: 'Failed to delete offer' },
      { status: 500 }
    )
  }
}