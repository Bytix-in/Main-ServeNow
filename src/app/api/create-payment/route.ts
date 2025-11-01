import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { createClient } from '@supabase/supabase-js'
import { getDecryptedCredentials } from '@/lib/payment-utils'

// Create a Supabase client with service role key for admin operations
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

// Define interfaces for type safety

interface RazorpayOrder {
  id: string;
  amount: number;
  currency: string;
  receipt: string;
  [key: string]: any;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const {
      restaurant_id,
      customer_name,
      customer_phone,
      table_number,
      customer_address,
      customer_note,
      order_type = 'dine_in', // 'dine_in' or 'online'
      items,
      total_amount,
      payment_method = 'online', // Default to online for payment API
      subtotal,
      discount_amount,
      discount_code,
      offer_id
    } = body

    // Validate required fields based on order type
    if (!restaurant_id || !customer_name || !customer_phone || !items || !total_amount) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    // Validate order type specific fields
    if (order_type === 'dine_in' && !table_number) {
      return NextResponse.json(
        { error: 'Table number is required for dine-in orders' },
        { status: 400 }
      )
    }

    if (order_type === 'online' && !customer_address) {
      return NextResponse.json(
        { error: 'Customer address is required for online orders' },
        { status: 400 }
      )
    }

    // Get restaurant's payment credentials
    let credentials
    try {
      credentials = await getDecryptedCredentials(restaurant_id)
    } catch (credError) {
      credentials = null
    }

    if (!credentials) {

      // Check if restaurant exists and is active
      const { data: restaurantCheck, error: restaurantError } = await supabaseAdmin
        .from('restaurants')
        .select('id, name, status')
        .eq('id', restaurant_id)
        .single()

      if (restaurantError || !restaurantCheck) {
        return NextResponse.json(
          { error: 'Restaurant not found' },
          { status: 404 }
        )
      }

      if (restaurantCheck.status !== 'active') {
        return NextResponse.json(
          { error: 'Restaurant is currently not accepting orders' },
          { status: 400 }
        )
      }

      // Create order without payment processing using enhanced validation
      try {
        const { createOrderWithValidation } = await import('@/lib/order-utils')
        
        // No handling charge
        const handling_charge = 0

        const orderResult = await createOrderWithValidation({
          restaurant_id,
          customer_name,
          customer_phone,
          table_number: order_type === 'dine_in' ? table_number : null,
          customer_address: order_type === 'online' ? customer_address : null,
          customer_note: customer_note || null,
          order_type,
          payment_method,
          items,
          total_amount, // Use the total from frontend (already includes handling charge)
          subtotal,
          handling_charge,
          discount_amount: discount_amount || 0,
          discount_code: discount_code || null,
          offer_id: offer_id || null,
          status: 'pending',
          payment_status: 'not_configured'
        })

        if (!orderResult.success) {
          throw new Error(orderResult.error || 'Failed to create order')
        }

        const order = orderResult.order

        // Deduct inventory (best-effort) - Run asynchronously without blocking
        const mappedItems = (items || []).map((i: any) => ({ 
          menu_item_id: i.menu_item_id || i.menuItemId || i.id || i.dish_id, 
          quantity: i.quantity || 1,
          selected_option: i.selected_option || i.selectedOption
        }))
        
        // Run inventory deduction in background without waiting
        import('@/lib/improved-inventory-service').then(({ improvedInventoryService }) => {
          improvedInventoryService.deductInventoryForOrder(
            restaurant_id,
            order.id,
            mappedItems
          ).catch((e) => {
            console.error('Background inventory deduction failed:', e);
          });
        }).catch((e) => {
          console.error('Failed to import inventory service:', e);
        });

        return NextResponse.json({
          success: true,
          order_id: order.id,
          message: 'Order placed successfully! The restaurant will process payment manually.',
          redirect_url: `/payment/success?order_id=${order.id}&no_payment=true`,
          payment_configured: false
        })
      } catch (fallbackError: any) {
        return NextResponse.json(
          { error: `Failed to create order: ${fallbackError?.message || 'Unknown error'}` },
          { status: 500 }
        )
      }
    }

    // Validate availability for each menu item before creating the order
    try {
      const { checkMenuItemAvailability } = await import('@/lib/inventory-service')
      for (const it of items || []) {
        const menuItemId = it.menu_item_id || it.menuItemId || it.id
        const quantity = it.quantity || 1
        const selectedOption = it.selected_option || it.selectedOption
        const availability = await checkMenuItemAvailability(menuItemId, quantity, selectedOption)
        if (!availability.available) {
          return NextResponse.json(
            { error: `Item unavailable due to low stock: ${availability.shortages.join(', ')}` },
            { status: 409 }
          )
        }
      }
    } catch (e) {
      // Availability check failed, proceeding with order
    }

    // No handling charge
    const handling_charge = 0

    // Create order using enhanced validation
    const { createOrderWithValidation } = await import('@/lib/order-utils')
    
    const orderResult = await createOrderWithValidation({
      restaurant_id,
      customer_name,
      customer_phone,
      table_number: order_type === 'dine_in' ? table_number : null,
      customer_address: order_type === 'online' ? customer_address : null,
      customer_note: customer_note || null,
      order_type,
      payment_method,
      items,
      total_amount, // Use the total from frontend (already includes handling charge)
      subtotal,
      handling_charge,
      discount_amount: discount_amount || 0,
      discount_code: discount_code || null,
      offer_id: offer_id || null,
      status: 'pending',
      payment_status: 'pending'
    })

    if (!orderResult.success) {
      throw new Error(orderResult.error || 'Failed to create order')
    }

    const order = orderResult.order

    // Deduct inventory (best-effort) - Run asynchronously without blocking
    const mappedItems = (items || []).map((i: any) => ({ 
      menu_item_id: i.menu_item_id || i.menuItemId || i.id || i.dish_id, 
      quantity: i.quantity || 1,
      selected_option: i.selected_option || i.selectedOption
    }))
    
    // Run inventory deduction in background without waiting
    import('@/lib/improved-inventory-service').then(({ improvedInventoryService }) => {
      improvedInventoryService.deductInventoryForOrder(
        restaurant_id,
        order.id,
        mappedItems
      ).catch((e) => {
        console.error('Background inventory deduction failed:', e);
      });
    }).catch((e) => {
      console.error('Failed to import inventory service:', e);
    });


    // Create Razorpay order
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

    // Validate credentials before making the API call
    if (!credentials.key_id || !credentials.key_secret) {
      await supabaseAdmin
        .from('orders')
        .update({
          payment_status: 'failed',
          payment_error: JSON.stringify({ message: 'Invalid payment credentials' }),
          updated_at: new Date().toISOString()
        })
        .eq('id', order.id);

      throw new Error('Invalid payment credentials: Missing key ID or secret');
    }

    // Trim any whitespace from credentials
    credentials.key_id = credentials.key_id.trim();
    credentials.key_secret = credentials.key_secret.trim();

    // Create Razorpay order payload
    const orderPayload = {
      amount: Math.round(total_amount * 100), // Razorpay expects amount in paise (smallest currency unit)
      currency: 'INR',
      receipt: `receipt_${order.id.slice(0, 20)}`,
      notes: {
        restaurant_id,
        customer_name,
        customer_phone,
        table_number: table_number || 'N/A',
        order_type
      }
    }

    // Make the API call to Razorpay
    let razorpayOrder: any;

    try {
      const authString = Buffer.from(`${credentials.key_id}:${credentials.key_secret}`).toString('base64');
      
      console.log('🔐 Creating Razorpay order with:', {
        key_id: credentials.key_id,
        key_secret_length: credentials.key_secret?.length,
        amount: orderPayload.amount,
        currency: orderPayload.currency,
        mode: credentials.mode
      });
      
      const createOrderResponse = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Basic ${authString}`
        },
        body: JSON.stringify(orderPayload)
      });

      if (!createOrderResponse.ok) {
        const errorData = await createOrderResponse.json();
        
        console.error('❌ Razorpay API error:', {
          status: createOrderResponse.status,
          statusText: createOrderResponse.statusText,
          error: errorData
        });
        
        await supabaseAdmin
          .from('orders')
          .update({
            payment_status: 'failed',
            payment_error: JSON.stringify(errorData),
            updated_at: new Date().toISOString()
          })
          .eq('id', order.id);

        throw new Error(`Failed to create Razorpay order: ${JSON.stringify(errorData)}`);
      }

      razorpayOrder = await createOrderResponse.json();
      console.log('✅ Razorpay order created successfully:', razorpayOrder.id);

    } catch (apiError: any) {
      console.error('❌ Razorpay API call failed:', apiError);
      
      await supabaseAdmin
        .from('orders')
        .update({
          payment_status: 'failed',
          payment_error: JSON.stringify({ message: apiError?.message || 'API call failed' }),
          updated_at: new Date().toISOString()
        })
        .eq('id', order.id);

      throw apiError;
    }

    // Update order with Razorpay order ID
    await supabaseAdmin
      .from('orders')
      .update({
        payment_gateway_order_id: razorpayOrder.id,
        updated_at: new Date().toISOString()
      })
      .eq('id', order.id)

    // Create transaction record
    await supabaseAdmin
      .from('transactions')
      .insert([{
        restaurant_id,
        order_id: order.id,
        payment_gateway: 'razorpay',
        gateway_order_id: razorpayOrder.id,
        amount: total_amount,
        currency: 'INR',
        status: 'pending',
        gateway_response: razorpayOrder
      }])

    return NextResponse.json({
      success: true,
      order_id: order.id,
      razorpay_order_id: razorpayOrder.id,
      razorpay_key_id: credentials.key_id,
      amount: razorpayOrder.amount,
      currency: razorpayOrder.currency,
      payment_configured: true
    })

  } catch (error: any) {
    // Provide more specific error messages based on the error type
    let userFriendlyMessage = 'Failed to create payment'
    let statusCode = 500
    
    if (error.message?.includes('credentials')) {
      userFriendlyMessage = 'Payment system not configured. Please contact the restaurant.'
      statusCode = 400
    } else if (error.message?.includes('Razorpay')) {
      userFriendlyMessage = 'Payment gateway error. Please try again or contact support.'
      statusCode = 502
    } else if (error.message?.includes('order')) {
      userFriendlyMessage = 'Failed to create order. Please check your details and try again.'
      statusCode = 400
    }
    
    return NextResponse.json(
      {
        error: userFriendlyMessage,
        details: error?.message || 'Unknown error'
      },
      { status: statusCode }
    )
  }
}