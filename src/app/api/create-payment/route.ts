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

interface CashfreeOrder {
  order_id: string;
  payment_session_id: string;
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
        
        // Handling charge is already included in total_amount from frontend
        const handling_charge = 5 // ₹5 handling charge (for database record)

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

        // Deduct inventory (best-effort)
        try {
          console.log('🔍 Manual payment - Original items structure:', JSON.stringify(items, null, 2))
          
          const mappedItems = (items || []).map((i: any) => {
            const mappedItem = { 
              menu_item_id: i.menu_item_id || i.menuItemId || i.id || i.dish_id, 
              quantity: i.quantity || 1,
              selected_option: i.selected_option || i.selectedOption
            }
            console.log('🔍 Manual payment - Mapped item:', mappedItem)
            return mappedItem
          })
          
          const { improvedInventoryService } = await import('@/lib/improved-inventory-service')
          await improvedInventoryService.deductInventoryForOrder(
            restaurant_id,
            order.id, // Pass the actual order ID
            mappedItems
          )
        } catch (e) {
          console.error('Inventory deduction failed (manual payment):', e)
        }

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
      console.warn('Availability check failed, proceeding:', e)
    }

    // Handling charge is already included in total_amount from frontend
    const handling_charge = 5 // ₹5 handling charge (for database record)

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
      console.error('Order creation failed:', orderResult.error)
      throw new Error(orderResult.error || 'Failed to create order')
    }

    const order = orderResult.order

    // Deduct inventory (best-effort)
    try {
      console.log('🔍 Original items structure:', JSON.stringify(items, null, 2))
      
      const mappedItems = (items || []).map((i: any) => {
        const mappedItem = { 
          menu_item_id: i.menu_item_id || i.menuItemId || i.id || i.dish_id, 
          quantity: i.quantity || 1,
          selected_option: i.selected_option || i.selectedOption
        }
        console.log('🔍 Mapped item:', mappedItem)
        return mappedItem
      })
      
      console.log('🔍 Final mapped items for inventory:', JSON.stringify(mappedItems, null, 2))
      
      const { improvedInventoryService } = await import('@/lib/improved-inventory-service')
      await improvedInventoryService.deductInventoryForOrder(
        restaurant_id,
        order.id, // Pass the actual order ID
        mappedItems
      )
    } catch (e) {
      console.error('Inventory deduction failed:', e)
    }


    // Create Cashfree order directly (no separate auth needed)
    const baseUrl = credentials.environment === 'production'
      ? 'https://api.cashfree.com'
      : 'https://sandbox.cashfree.com'

    // Create Cashfree order with more standardized format
    let appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

    // For production mode, ensure HTTPS is used (required by Cashfree production)
    if (credentials.environment === 'production') {
      // If we're using localhost in development but testing production mode
      if (appUrl.startsWith('http://localhost')) {
        // Use a dummy HTTPS URL for testing production mode locally
        appUrl = 'https://example.com';
      } else if (appUrl.startsWith('http://')) {
        // Convert any other HTTP URL to HTTPS
        appUrl = appUrl.replace('http://', 'https://');
      }
    }

    // Format order ID to ensure it meets Cashfree requirements
    // Cashfree requires alphanumeric order IDs with max 50 characters
    const timestamp = Date.now().toString().slice(-10); // Use last 10 digits of timestamp
    const shortOrderId = order.id.replace(/-/g, '').slice(0, 20); // Use first 20 chars of UUID without dashes
    const cashfreeOrderId = `ord_${timestamp}_${shortOrderId}`; // This will be under 50 chars

    const orderPayload = {
      order_id: cashfreeOrderId,
      order_amount: total_amount, // Use the correct total from frontend
      order_currency: 'INR',
      customer_details: {
        customer_id: `cust_${Date.now()}`,
        customer_name: customer_name,
        customer_email: `${customer_phone.replace(/[^0-9]/g, '')}@servenow.app`, // Clean phone number
        customer_phone: customer_phone.replace(/[^0-9]/g, '') // Ensure phone is numeric only
      },
      order_meta: {
        return_url: `${appUrl}/payment/success?order_id=${order.id}`,
        notify_url: `${appUrl}/api/payment-webhook`
      }
    }

    // Validate credentials before making the API call
    if (!credentials.client_id || !credentials.client_secret) {
      // Update order with error information
      await supabaseAdmin
        .from('orders')
        .update({
          payment_status: 'failed',
          payment_error: JSON.stringify({ message: 'Invalid payment credentials' }),
          updated_at: new Date().toISOString()
        })
        .eq('id', order.id);

      throw new Error('Invalid payment credentials: Missing client ID or secret');
    }

    // Trim any whitespace from credentials
    credentials.client_id = credentials.client_id.trim();
    credentials.client_secret = credentials.client_secret.trim();

    // Make the API call
    let createOrderResponse;
    let cashfreeOrder: CashfreeOrder;

    try {
      createOrderResponse = await fetch(`${baseUrl}/pg/orders`, {
        method: 'POST',
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json',
          'x-client-id': credentials.client_id,
          'x-client-secret': credentials.client_secret,
          'x-api-version': '2022-09-01' // Using a more stable API version
        },
        body: JSON.stringify(orderPayload)
      });

      // Parse the response once and store it
      let responseData;
      try {
        responseData = await createOrderResponse.json();
      } catch (e) {
        const textResponse = await createOrderResponse.text();
        throw new Error(`Failed to parse Cashfree response: ${textResponse}`);
      }

      if (!createOrderResponse.ok) {
        // Update order with error information
        await supabaseAdmin
          .from('orders')
          .update({
            payment_status: 'failed',
            payment_error: JSON.stringify(responseData),
            updated_at: new Date().toISOString()
          })
          .eq('id', order.id);

        throw new Error(`Failed to create Cashfree order: ${JSON.stringify(responseData)}`);
      }

      // Use the already parsed response
      cashfreeOrder = responseData;

    } catch (apiError: any) {
      // Update order with error information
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

    // Update order with Cashfree order ID
    await supabaseAdmin
      .from('orders')
      .update({
        payment_gateway_order_id: cashfreeOrder.order_id,
        updated_at: new Date().toISOString()
      })
      .eq('id', order.id)

    // Create transaction record
    await supabaseAdmin
      .from('transactions')
      .insert([{
        restaurant_id,
        order_id: order.id,
        payment_gateway: 'cashfree',
        gateway_order_id: cashfreeOrder.order_id,
        amount: total_amount,
        currency: 'INR',
        status: 'pending',
        gateway_response: cashfreeOrder
      }])

    return NextResponse.json({
      success: true,
      order_id: order.id,
      payment_session_id: cashfreeOrder.payment_session_id,
      cashfree_order_id: cashfreeOrder.order_id,
      environment: credentials.environment
    })

  } catch (error: any) {
    // Provide more specific error messages based on the error type
    let userFriendlyMessage = 'Failed to create payment'
    let statusCode = 500
    
    if (error.message?.includes('credentials')) {
      userFriendlyMessage = 'Payment system not configured. Please contact the restaurant.'
      statusCode = 400
    } else if (error.message?.includes('Cashfree')) {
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