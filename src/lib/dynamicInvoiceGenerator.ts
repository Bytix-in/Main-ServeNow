/**
 * Dynamic Invoice Generator - ServeNow System
 * 
 * This module generates invoices on-demand using only immutable data from:
 * - orders table (customer info, totals, timestamps)
 * - order_items table (item snapshots at time of purchase)
 * - restaurants table (restaurant details)
 * 
 * NO STORAGE WHATSOEVER - invoices are generated fresh every time
 * This ensures accuracy, saves storage, and maintains data consistency
 */

import { supabase } from '@/lib/supabase'

export interface OrderItemData {
  dish_name: string
  dish_description?: string
  quantity: number
  unit_price: number
  total_price: number
  dish_type?: string
}

export interface InvoiceData {
  order_id: string
  unique_order_id: string
  customer_name: string
  customer_phone: string
  customer_address?: string
  table_number?: string
  order_type?: string
  total_amount: number
  order_status: string
  payment_status: string
  payment_method?: string
  order_date: string
  restaurant_name: string
  restaurant_address?: string
  restaurant_phone?: string
  restaurant_email?: string
  subtotal: number
  handling_charge: number
  payment_gateway_charge: number
  discount_amount?: number
  discount_code?: string
  offer_id?: string
  offer_title?: string
  items: OrderItemData[]
}

/**
 * Fetch invoice data dynamically from database
 * Uses only immutable order data - no stored PDFs or base64
 */
export async function fetchInvoiceData(orderId: string): Promise<InvoiceData> {
  try {
    // Fetch order with restaurant details
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .select(`
        id,
        unique_order_id,
        customer_name,
        customer_phone,
        customer_address,
        table_number,
        order_type,
        total_amount,
        subtotal,
        handling_charge,
        discount_amount,
        discount_code,
        offer_id,
        status,
        payment_status,
        payment_method,
        created_at,
        restaurants!inner (
          name,
          address,
          phone_number,
          email
        )
      `)
      .eq('id', orderId)
      .single()

    if (orderError || !order) {
      throw new Error(`Order not found: ${orderId}`)
    }

    // Fetch order items (immutable snapshots)
    const { data: orderItems, error: itemsError } = await supabase
      .from('order_items')
      .select(`
        dish_name,
        dish_description,
        quantity,
        unit_price,
        total_price,
        dish_type
      `)
      .eq('order_id', orderId)
      .order('created_at')

    if (itemsError) {
      throw new Error(`Failed to fetch order items: ${itemsError.message}`)
    }

    // If no items in order_items table, try to extract from JSONB (migration fallback)
    let items: OrderItemData[] = orderItems || []
    
    if (items.length === 0) {
      // Check JSONB fallback for order items
      
      // Fetch the JSONB items from orders table
      const { data: orderWithItems, error: itemsError } = await supabase
        .from('orders')
        .select('items')
        .eq('id', orderId)
        .single()
      
      if (orderWithItems?.items) {
        try {
          const jsonbItems = Array.isArray(orderWithItems.items) ? orderWithItems.items : JSON.parse(orderWithItems.items)
          items = jsonbItems.map((item: any) => ({
            dish_name: item.dish_name || item.name || 'Unknown Item',
            dish_description: item.description || item.dish_description,
            quantity: item.quantity || 1,
            unit_price: item.price || item.unit_price || 0,
            total_price: item.total || item.total_price || (item.price * item.quantity) || 0,
            dish_type: item.dish_type
          }))
        } catch (parseError) {
          items = []
        }
      }
    }

    // Calculate subtotal from order items if not stored in database
    const calculatedSubtotal = items.reduce((sum, item) => sum + item.total_price, 0)
    const subtotal = order.subtotal || calculatedSubtotal
    
    // No handling charge
    const handlingCharge = order.handling_charge || 0
    
    // Gateway charge removed
    const paymentGatewayCharge = 0
    
    // Use the stored total amount from database (already calculated correctly during order placement)
    const totalAmount = order.total_amount

    // Fetch offer title if offer_id exists
    let offerTitle = null
    if (order.offer_id) {
      try {
        const { data: offerData } = await supabase
          .from('offers')
          .select('title')
          .eq('id', order.offer_id)
          .single()
        
        offerTitle = offerData?.title
      } catch (error) {
        // If offer not found, continue without title
        console.warn(`Offer not found for ID: ${order.offer_id}`)
      }
    }

    const invoiceData = {
      order_id: order.id,
      unique_order_id: order.unique_order_id || order.id.slice(-8),
      customer_name: order.customer_name,
      customer_phone: order.customer_phone,
      customer_address: order.customer_address,
      table_number: order.table_number,
      order_type: order.order_type,
      total_amount: totalAmount,
      order_status: order.status,
      payment_status: order.payment_status,
      payment_method: order.payment_method || 'online', // Default to online if null
      order_date: order.created_at,
      restaurant_name: (order.restaurants as any)?.name || 'Restaurant',
      restaurant_address: (order.restaurants as any)?.address,
      restaurant_phone: (order.restaurants as any)?.phone_number,
      restaurant_email: (order.restaurants as any)?.email,
      subtotal,
      handling_charge: handlingCharge,
      payment_gateway_charge: paymentGatewayCharge,
      discount_amount: order.discount_amount || 0,
      discount_code: order.discount_code,
      offer_id: order.offer_id,
      offer_title: offerTitle,
      items
    }

    return invoiceData

  } catch (error) {
    throw error
  }
}

/**
 * Generate POS thermal printer style invoice HTML
 * Optimized for 58mm thermal receipt format
 */
export function generateInvoiceHTML(invoiceData: InvoiceData, upiQRCode?: string): string {
  const formatCurrency = (amount: number): string => `₹${amount.toFixed(2)}`
  const formatDate = (dateString: string): string => {
    return new Date(dateString).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    })
  }

  // Generate items HTML for POS receipt
  const itemsHTML = invoiceData.items.length > 0 
    ? invoiceData.items.map((item) => `
        <div class="receipt-item">
          <div class="item-name">${escapeHtml(item.dish_name)}</div>
          <div class="item-details">
            <span>${item.quantity} x ${formatCurrency(item.unit_price)}</span>
            <span class="item-total">${formatCurrency(item.total_price)}</span>
          </div>
        </div>
      `).join('')
    : `<div class="receipt-item"><div class="item-name">No items</div></div>`

  return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Receipt - ${invoiceData.unique_order_id}</title>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        
        body {
            font-family: 'Courier New', monospace;
            background-color: #f5f5f5;
            padding: 20px;
            display: flex;
            justify-content: center;
            align-items: center;
            min-height: 100vh;
        }
        
        .receipt {
            width: 300px;
            background: white;
            padding: 20px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
            border-radius: 8px;
        }
        
        .receipt-header {
            text-align: center;
            border-bottom: 2px dashed #333;
            padding-bottom: 15px;
            margin-bottom: 15px;
        }
        
        .receipt-header h1 {
            font-size: 18px;
            font-weight: bold;
            margin-bottom: 5px;
            text-transform: uppercase;
        }
        
        .receipt-header .restaurant-name {
            font-size: 14px;
            font-weight: bold;
            margin-bottom: 3px;
        }
        
        .receipt-header .restaurant-info {
            font-size: 11px;
            color: #666;
            line-height: 1.4;
        }
        
        .order-info {
            margin-bottom: 15px;
            font-size: 12px;
            border-bottom: 1px dashed #ccc;
            padding-bottom: 10px;
        }
        
        .order-info div {
            display: flex;
            justify-content: space-between;
            margin-bottom: 4px;
        }
        
        .order-info .label {
            font-weight: bold;
        }
        
        .status-badges {
            display: flex;
            gap: 5px;
            flex-wrap: wrap;
            margin-bottom: 15px;
            padding-bottom: 10px;
            border-bottom: 1px dashed #ccc;
        }
        
        .status-badge {
            font-size: 9px;
            padding: 3px 8px;
            border-radius: 10px;
            background: #f0f0f0;
            font-weight: bold;
            text-transform: uppercase;
        }
        
        .status-badge.paid {
            background: #d4edda;
            color: #155724;
        }
        
        .status-badge.cash {
            background: #fff3cd;
            color: #856404;
        }
        
        .receipt-items {
            margin-bottom: 15px;
            border-bottom: 2px dashed #333;
            padding-bottom: 15px;
        }
        
        .receipt-item {
            margin-bottom: 10px;
            font-size: 12px;
        }
        
        .item-name {
            font-weight: bold;
            margin-bottom: 3px;
        }
        
        .item-details {
            display: flex;
            justify-content: space-between;
            color: #666;
            font-size: 11px;
        }
        
        .item-total {
            font-weight: bold;
            color: #000;
        }
        
        .receipt-totals {
            margin-bottom: 15px;
            font-size: 12px;
        }
        
        .total-row {
            display: flex;
            justify-content: space-between;
            margin-bottom: 6px;
        }
        
        .total-row.discount {
            color: #28a745;
            font-weight: bold;
        }
        
        .total-row.grand-total {
            font-size: 14px;
            font-weight: bold;
            border-top: 2px solid #333;
            padding-top: 8px;
            margin-top: 8px;
        }
        
        .receipt-footer {
            text-align: center;
            font-size: 11px;
            color: #666;
            border-top: 2px dashed #333;
            padding-top: 15px;
        }
        
        .receipt-footer .thank-you {
            font-weight: bold;
            font-size: 13px;
            margin-bottom: 8px;
            color: #000;
        }
        
        .receipt-footer .brand {
            font-weight: bold;
            color: #000;
            margin-top: 8px;
        }
        
        .receipt-footer .timestamp {
            font-size: 10px;
            color: #999;
            margin-top: 8px;
        }
        
        @media print {
            body {
                background: white;
                padding: 0;
            }
            .receipt {
                box-shadow: none;
                border-radius: 0;
            }
        }
    </style>
</head>
<body>
    <div class="receipt">
        <!-- Header -->
        <div class="receipt-header">
            <h1>RECEIPT</h1>
            <div class="restaurant-name">${escapeHtml(invoiceData.restaurant_name)}</div>
            <div class="restaurant-info">
                ${invoiceData.restaurant_address ? escapeHtml(invoiceData.restaurant_address) + '<br>' : ''}
                ${invoiceData.restaurant_phone ? 'Tel: ' + escapeHtml(invoiceData.restaurant_phone) : ''}
            </div>
        </div>

        <!-- Order Info -->
        <div class="order-info">
            <div>
                <span class="label">Order #:</span>
                <span>${invoiceData.unique_order_id}</span>
            </div>
            <div>
                <span class="label">Date:</span>
                <span>${formatDate(invoiceData.order_date)}</span>
            </div>
            <div>
                <span class="label">Customer:</span>
                <span>${escapeHtml(invoiceData.customer_name)}</span>
            </div>
            ${invoiceData.table_number ? `
            <div>
                <span class="label">Table:</span>
                <span>${escapeHtml(invoiceData.table_number)}</span>
            </div>
            ` : ''}
            ${invoiceData.customer_phone ? `
            <div>
                <span class="label">Phone:</span>
                <span>+91 ${invoiceData.customer_phone}</span>
            </div>
            ` : ''}
        </div>

        <!-- Status Badges -->
        <div class="status-badges">
            <span class="status-badge ${invoiceData.payment_status === 'completed' ? 'paid' : ''}">${formatStatus(invoiceData.payment_status)}</span>
            ${invoiceData.payment_method ? `
            <span class="status-badge ${invoiceData.payment_method === 'cash' ? 'cash' : ''}">${invoiceData.payment_method === 'cash' ? 'CASH' : invoiceData.payment_method === 'upi' ? 'UPI' : 'ONLINE'}</span>
            ` : ''}
        </div>

        <!-- Items -->
        <div class="receipt-items">
            ${itemsHTML}
        </div>

        <!-- Totals -->
        <div class="receipt-totals">
            <div class="total-row">
                <span>Subtotal:</span>
                <span>${formatCurrency(invoiceData.subtotal)}</span>
            </div>
            
            ${invoiceData.discount_amount && invoiceData.discount_amount > 0 ? `
            <div class="total-row discount">
                <span>Discount ${invoiceData.discount_code ? '(' + invoiceData.discount_code + ')' : ''}:</span>
                <span>-${formatCurrency(invoiceData.discount_amount)}</span>
            </div>
            ` : ''}
            
            ${(invoiceData.payment_method === 'online' || invoiceData.payment_method === 'upi') && invoiceData.payment_gateway_charge > 0 ? `
            <div class="total-row">
                <span>Gateway Charge:</span>
                <span>${formatCurrency(invoiceData.payment_gateway_charge)}</span>
            </div>
            ` : ''}

            <div class="total-row grand-total">
                <span>TOTAL:</span>
                <span>${formatCurrency(invoiceData.total_amount)}</span>
            </div>
            
            ${invoiceData.discount_amount && invoiceData.discount_amount > 0 ? `
            <div style="text-align: center; margin-top: 10px; padding: 8px; background: #f0fdf4; border-radius: 4px; font-size: 11px; color: #059669; font-weight: bold;">
                You saved ${formatCurrency(invoiceData.discount_amount)}!
            </div>
            ` : ''}
        </div>

        ${upiQRCode && (invoiceData.payment_method === 'online' || invoiceData.payment_method === 'upi') ? `
        <!-- UPI QR Code -->
        <div style="text-align: center; margin: 20px 0; padding: 15px; border: 2px dashed #333; border-radius: 8px; background: #f9f9f9;">
            <div style="font-size: 12px; font-weight: bold; margin-bottom: 10px; color: #333;">
                Scan to Pay via UPI
            </div>
            <img src="${upiQRCode}" alt="UPI QR Code" style="width: 180px; height: 180px; margin: 0 auto; display: block; border: 2px solid #333; border-radius: 4px; background: white; padding: 5px;" />
            <div style="font-size: 10px; color: #666; margin-top: 10px; line-height: 1.4;">
                Scan with any UPI app<br>
                (Google Pay, PhonePe, Paytm, etc.)
            </div>
            <div style="font-size: 11px; font-weight: bold; color: #000; margin-top: 8px;">
                Amount: ${formatCurrency(invoiceData.total_amount)}
            </div>
        </div>
        ` : ''}

        <!-- Footer -->
        <div class="receipt-footer">
            <div class="thank-you">Thank You!</div>
            <div>Visit Again</div>
            <div class="brand">ServeNow</div>
            <div>www.servenow.in</div>
            <div class="timestamp">Printed: ${new Date().toLocaleString('en-IN', { 
                day: '2-digit', 
                month: 'short', 
                year: 'numeric',
                hour: '2-digit', 
                minute: '2-digit'
            })}</div>
        </div>
    </div>
</body>
</html>`

  function formatStatus(status: string): string {
    return status.charAt(0).toUpperCase() + status.slice(1).replace('_', ' ')
  }
}

/**
 * Escape HTML characters to prevent XSS
 */
function escapeHtml(text: string): string {
  if (!text) return ''
  const map: { [key: string]: string } = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;'
  }
  return text.replace(/[&<>"']/g, (m) => map[m])
}

/**
 * Generate invoice on-demand (no storage)
 * This is the main function to use for invoice generation
 */
export async function generateDynamicInvoice(orderId: string, includeUPIQR: boolean = true): Promise<string> {
  try {
    // Fetch fresh data from immutable tables
    const invoiceData = await fetchInvoiceData(orderId)
    
    // Generate UPI QR code if payment method is online/upi and includeUPIQR is true
    let upiQRCode: string | undefined
    
    if (includeUPIQR && (invoiceData.payment_method === 'online' || invoiceData.payment_method === 'upi')) {
      try {
        // Import UPI service dynamically to avoid circular dependencies
        const { generateUPIQR } = await import('@/lib/upi-service')
        
        // Get restaurant ID from the order
        const { data: order } = await supabase
          .from('orders')
          .select('restaurant_id')
          .eq('id', orderId)
          .single()

        if (order?.restaurant_id) {
          // Generate UPI QR code directly
          const upiResult = await generateUPIQR({
            restaurant_id: order.restaurant_id,
            order_id: orderId,
            invoice_id: invoiceData.unique_order_id,
            amount: invoiceData.total_amount,
            table_number: invoiceData.table_number
          })
          
          upiQRCode = upiResult.qr_code_data_url
        }
      } catch (error) {
        console.error('Failed to generate UPI QR code for invoice:', error)
        // Continue without QR code if generation fails
      }
    }
    
    // Generate HTML invoice
    const htmlInvoice = generateInvoiceHTML(invoiceData, upiQRCode)
    return htmlInvoice
    
  } catch (error) {
    throw new Error(`Failed to generate invoice: ${error instanceof Error ? error.message : 'Unknown error'}`)
  }
}

/**
 * Validate if order is eligible for invoice generation
 */
export async function validateOrderForInvoice(orderId: string): Promise<{
  isValid: boolean
  error?: string
  orderData?: any
}> {
  try {
    const { data: order, error } = await supabase
      .from('orders')
      .select('id, payment_status, status, order_type')
      .eq('id', orderId)
      .single()

    if (error || !order) {
      return {
        isValid: false,
        error: 'Order not found'
      }
    }

    // For online orders, allow invoice generation even with pending payment (COD)
    // For dine-in orders, require completed payment
    if (order.order_type !== 'online' && order.payment_status !== 'completed') {
      return {
        isValid: false,
        error: 'Payment not completed'
      }
    }

    return {
      isValid: true,
      orderData: order
    }

  } catch (error) {
    return {
      isValid: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}