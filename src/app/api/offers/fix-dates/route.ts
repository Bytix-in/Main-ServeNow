import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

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

/**
 * Diagnostic endpoint to check and fix offer dates
 * GET /api/offers/fix-dates?restaurant_id=xxx&action=check
 * GET /api/offers/fix-dates?restaurant_id=xxx&action=fix&offer_id=xxx&days=30
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const restaurantId = searchParams.get('restaurant_id')
    const action = searchParams.get('action') || 'check'
    const offerId = searchParams.get('offer_id')
    const days = parseInt(searchParams.get('days') || '30')

    if (!restaurantId) {
      return NextResponse.json(
        { error: 'restaurant_id is required' },
        { status: 400 }
      )
    }

    // CHECK ACTION: Show all offers with their date status
    if (action === 'check') {
      const { data: offers, error } = await supabaseAdmin
        .from('offers')
        .select('*')
        .eq('restaurant_id', restaurantId)
        .order('created_at', { ascending: false })

      if (error) {
        return NextResponse.json(
          { error: 'Failed to fetch offers', details: error.message },
          { status: 500 }
        )
      }

      const now = new Date()
      const offersWithStatus = offers?.map(offer => {
        const startDate = new Date(offer.start_date)
        const endDate = new Date(offer.end_date)
        
        let dateStatus = 'VALID'
        if (now < startDate) dateStatus = 'NOT_STARTED'
        if (now > endDate) dateStatus = 'EXPIRED'

        return {
          id: offer.id,
          code: offer.code,
          title: offer.title,
          status: offer.status,
          start_date: offer.start_date,
          end_date: offer.end_date,
          date_status: dateStatus,
          is_expired: now > endDate,
          days_until_expiry: Math.ceil((endDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)),
          minimum_order_value: offer.minimum_order_value,
          discount_type: offer.discount_type,
          discount_value: offer.discount_value
        }
      })

      return NextResponse.json({
        success: true,
        current_time: now.toISOString(),
        offers: offersWithStatus,
        summary: {
          total: offersWithStatus?.length || 0,
          active: offersWithStatus?.filter(o => o.status === 'active').length || 0,
          expired_but_active: offersWithStatus?.filter(o => o.status === 'active' && o.is_expired).length || 0,
          valid_and_active: offersWithStatus?.filter(o => o.status === 'active' && o.date_status === 'VALID').length || 0
        }
      })
    }

    // FIX ACTION: Extend the end_date of a specific offer
    if (action === 'fix') {
      if (!offerId) {
        return NextResponse.json(
          { error: 'offer_id is required for fix action' },
          { status: 400 }
        )
      }

      const newEndDate = new Date()
      newEndDate.setDate(newEndDate.getDate() + days)
      // Set to end of day
      newEndDate.setHours(23, 59, 59, 999)

      const { data: updatedOffer, error } = await supabaseAdmin
        .from('offers')
        .update({
          end_date: newEndDate.toISOString(),
          status: 'active',
          updated_at: new Date().toISOString()
        })
        .eq('id', offerId)
        .eq('restaurant_id', restaurantId)
        .select()
        .single()

      if (error) {
        return NextResponse.json(
          { error: 'Failed to update offer', details: error.message },
          { status: 500 }
        )
      }

      return NextResponse.json({
        success: true,
        message: `Offer extended by ${days} days`,
        offer: {
          id: updatedOffer.id,
          code: updatedOffer.code,
          title: updatedOffer.title,
          old_end_date: updatedOffer.end_date,
          new_end_date: newEndDate.toISOString(),
          status: updatedOffer.status
        }
      })
    }

    // FIX-ALL ACTION: Extend all active coupons
    if (action === 'fix-all') {
      const newEndDate = new Date()
      newEndDate.setDate(newEndDate.getDate() + days)
      newEndDate.setHours(23, 59, 59, 999)

      const { data: updatedOffers, error } = await supabaseAdmin
        .from('offers')
        .update({
          end_date: newEndDate.toISOString(),
          updated_at: new Date().toISOString()
        })
        .eq('restaurant_id', restaurantId)
        .eq('status', 'active')
        .eq('type', 'coupon')
        .select()

      if (error) {
        return NextResponse.json(
          { error: 'Failed to update offers', details: error.message },
          { status: 500 }
        )
      }

      return NextResponse.json({
        success: true,
        message: `Extended ${updatedOffers?.length || 0} coupons by ${days} days`,
        new_end_date: newEndDate.toISOString(),
        updated_count: updatedOffers?.length || 0
      })
    }

    return NextResponse.json(
      { error: 'Invalid action. Use: check, fix, or fix-all' },
      { status: 400 }
    )

  } catch (error) {
    console.error('Error in offer date fix:', error)
    return NextResponse.json(
      { error: 'Internal server error', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    )
  }
}
