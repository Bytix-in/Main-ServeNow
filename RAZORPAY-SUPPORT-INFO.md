# Razorpay Integration Details for Support

## 1. Checkout Code

### Frontend Checkout Implementation (Client-Side)

**File:** `src/app/[restaurant]/menu/page.tsx`

```javascript
// Razorpay SDK Loading Function
const waitForRazorpaySDK = (): Promise<boolean> => {
  return new Promise((resolve) => {
    if (typeof window !== 'undefined' && (window as any).Razorpay) {
      resolve(true);
      return;
    }
    
    let attempts = 0;
    const maxAttempts = 50; // 5 seconds max wait
    
    const checkSDK = () => {
      attempts++;
      if (typeof window !== 'undefined' && (window as any).Razorpay) {
        resolve(true);
      } else if (attempts >= maxAttempts) {
        console.error('Razorpay SDK failed to load after 5 seconds');
        resolve(false);
      } else {
        setTimeout(checkSDK, 100);
      }
    };
    
    checkSDK();
  });
};

// Razorpay Checkout Initialization
const sdkLoaded = await waitForRazorpaySDK();

if (sdkLoaded) {
  const options = {
    key: paymentData.razorpay_key_id,           // Key ID from backend
    amount: paymentData.amount,                  // Amount in paise
    currency: paymentData.currency || 'INR',
    name: restaurantData?.name || 'Restaurant',
    description: 'Order Payment',
    order_id: paymentData.razorpay_order_id,    // Order ID from Razorpay
    handler: function (response: any) {
      // Success handler
      console.log('Payment successful:', response);
      window.location.href = `/payment/success?order_id=${paymentData.order_id}&payment_id=${response.razorpay_payment_id}`;
    },
    prefill: {
      name: customerName,
      contact: customerPhone
    },
    theme: {
      color: '#3B82F6'
    },
    modal: {
      ondismiss: function() {
        // User closed the payment modal
        console.log('Payment cancelled by user');
        window.location.href = `/payment/failure?order_id=${paymentData.order_id}`;
      }
    }
  };
  
  const razorpay = new (window as any).Razorpay(options);
  
  razorpay.on('payment.failed', function (response: any) {
    // Payment failure handler
    console.error('Payment failed:', response.error);
    window.location.href = `/payment/failure?order_id=${paymentData.order_id}&error=${response.error.description}`;
  });
  
  razorpay.open();
}
```

### Backend Order Creation (Server-Side)

**File:** `src/app/api/create-payment/route.ts`

```javascript
// Create Razorpay Order
const razorpayOrder = await razorpay.orders.create({
  amount: Math.round(total_amount * 100), // Convert to paise
  currency: 'INR',
  receipt: `order_${orderId}`,
  notes: {
    restaurant_id: restaurant_id,
    order_id: orderId,
    customer_name: customer_name,
    customer_phone: customer_phone
  }
});

// Return data to frontend
return NextResponse.json({
  success: true,
  order_id: orderId,
  razorpay_order_id: razorpayOrder.id,
  razorpay_key_id: keyId,
  amount: razorpayOrder.amount,
  currency: razorpayOrder.currency,
  payment_configured: true
});
```

### Razorpay SDK Script Tag

**File:** `src/app/layout.tsx` or HTML head

```html
<script src="https://checkout.razorpay.com/v1/checkout.js"></script>
```

---

## 2. API Key and Secret

**IMPORTANT:** Razorpay credentials are stored **encrypted in the database** per restaurant, not in environment variables.

### How Credentials Are Stored:

1. **Database Table:** `payment_settings`
2. **Columns:**
   - `razorpay_test_key_id` - Test Mode Key ID
   - `razorpay_test_key_secret_encrypted` - Encrypted Test Secret
   - `razorpay_live_key_id` - Live Mode Key ID
   - `razorpay_live_key_secret_encrypted` - Encrypted Live Secret
   - `payment_mode` - 'test' or 'live'

### To Get Your Credentials:

**Option 1: From Restaurant Dashboard**
1. Log in to your restaurant account
2. Go to Settings → Payments
3. View your configured Razorpay credentials

**Option 2: From Database**
```sql
SELECT 
  razorpay_test_key_id,
  razorpay_live_key_id,
  payment_mode,
  payment_gateway
FROM payment_settings
WHERE restaurant_id = 'your-restaurant-id';
```

**Option 3: From Razorpay Dashboard**
1. Log in to https://dashboard.razorpay.com
2. Go to Settings → API Keys
3. View your Key ID and Key Secret

### Current Configuration:

- **Payment Gateway:** Razorpay
- **Integration Type:** Standard Checkout
- **Encryption:** AES-256-CBC encryption for secrets
- **Storage:** Per-restaurant credentials in Supabase database

---

## 3. Additional Integration Details

### Webhook Configuration

**Webhook URL:** `https://www.servenow.in/api/payment-webhook`

**Events Subscribed:**
- `payment.authorized`
- `payment.captured`
- `payment.failed`
- `order.paid`

### Payment Flow

1. Customer adds items to cart
2. Proceeds to checkout
3. Frontend calls `/api/create-payment`
4. Backend creates Razorpay order
5. Frontend initializes Razorpay Checkout
6. Customer completes payment
7. Razorpay sends webhook to `/api/payment-webhook`
8. Order status updated in database

### Error Handling

- SDK loading timeout: 5 seconds
- Fallback to redirect if SDK fails
- Payment failure redirects to failure page
- User cancellation redirects to failure page

### Security Features

- Credentials encrypted in database
- Server-side order creation
- Webhook signature verification
- HTTPS only
- No credentials in frontend code

---

## 4. Testing Information

### Test Mode Configuration

- Using Razorpay Test Mode
- Test cards accepted
- No real money transactions

### Live Mode Configuration

- Requires KYC completion
- Real transactions
- Production credentials needed

---

## 5. Contact Information

**Application URL:** https://www.servenow.in
**Environment:** Production
**Framework:** Next.js 14 (App Router)
**Database:** Supabase (PostgreSQL)

---

## Notes for Razorpay Support

1. Our system supports **multiple restaurants** with individual Razorpay accounts
2. Each restaurant configures their own API keys through the dashboard
3. Credentials are **encrypted** before storage
4. We use the **Standard Checkout** integration (not Custom UI)
5. Payment verification happens via webhook

If you need specific restaurant credentials, please specify which restaurant you're investigating.
