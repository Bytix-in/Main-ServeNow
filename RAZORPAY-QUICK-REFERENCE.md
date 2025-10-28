# Razorpay Quick Reference Card

## 🚀 Quick Start

### 1. Database Migration
```sql
-- Run in Supabase SQL Editor
\i database-migrations/migrate-cashfree-to-razorpay.sql
```

### 2. Get Credentials
1. Sign up at https://razorpay.com
2. Go to Settings → API Keys
3. Copy Key ID and Key Secret

### 3. Configure in Dashboard
Restaurant Dashboard → Payments → Enter credentials → Save → Enable

## 📡 API Endpoints

### Create Payment
```typescript
POST /api/create-payment
Body: {
  restaurant_id, customer_name, customer_phone,
  table_number, items, total_amount
}
Response: {
  razorpay_order_id, razorpay_key_id, amount, currency
}
```

### Verify Payment
```typescript
POST /api/verify-payment
Body: { orderId }
Response: { payment_status, order }
```

### Webhook
```typescript
POST /api/payment-webhook
Body: Razorpay webhook payload
Events: payment.captured, payment.failed, payment.authorized
```

## 💳 Test Cards

| Purpose | Card Number | CVV | Expiry |
|---------|-------------|-----|--------|
| Success | 4111 1111 1111 1111 | Any | Future |
| Failure | 4000 0000 0000 0002 | Any | Future |

## 🔧 Frontend Integration

### Load SDK
```html
<script src="https://checkout.razorpay.com/v1/checkout.js"></script>
```

### Initialize Payment
```javascript
const options = {
  key: 'rzp_test_...',
  amount: 50000, // in paise
  currency: 'INR',
  order_id: 'order_...',
  handler: function(response) {
    // Payment success
    console.log(response.razorpay_payment_id);
  }
};
const razorpay = new Razorpay(options);
razorpay.open();
```

## 🗄️ Database Schema

### payment_settings
```sql
razorpay_key_id VARCHAR(255)
razorpay_key_secret_encrypted TEXT
payment_gateway VARCHAR(50) DEFAULT 'razorpay'
is_payment_enabled BOOLEAN
```

### transactions
```sql
payment_gateway VARCHAR(50) -- 'razorpay'
gateway_order_id VARCHAR(255)
gateway_transaction_id VARCHAR(255)
```

## 🔐 Environment Variables

```env
ENCRYPTION_KEY=your-64-char-key
NEXT_PUBLIC_SUPABASE_URL=your-url
SUPABASE_SERVICE_ROLE_KEY=your-key
```

## 🎯 Payment Flow

1. Customer places order
2. Backend creates Razorpay order
3. Frontend opens Razorpay modal
4. Customer completes payment
5. Razorpay sends webhook
6. Backend updates order status

## 🐛 Common Issues

### "Invalid Key ID"
→ Check credentials, verify test/live mode

### "Payment Failed"
→ Try different card, check balance

### "Webhook Not Received"
→ Configure webhook URL in dashboard

## 📊 Status Mapping

| Razorpay | ServeNow |
|----------|----------|
| paid | completed |
| attempted | pending |
| created | pending |
| failed | failed |

## 🔗 Useful Links

- Dashboard: https://dashboard.razorpay.com
- Docs: https://razorpay.com/docs
- API: https://razorpay.com/docs/api
- Support: support@razorpay.com

## 🧪 Testing Checklist

- [ ] Test mode payment successful
- [ ] Webhook received and processed
- [ ] Order status updated correctly
- [ ] Invoice generated
- [ ] Live mode tested (small amount)

## 💡 Pro Tips

1. Always start with test mode
2. Monitor webhooks in Razorpay dashboard
3. Keep test credentials for development
4. Use webhook secret for security
5. Enable auto-capture for instant settlement

## 🚨 Emergency Rollback

```sql
UPDATE payment_settings 
SET payment_gateway = 'cashfree' 
WHERE restaurant_id = 'your-id';
```

Then revert code via git.

---

**Quick Help**: See `RAZORPAY-MIGRATION-GUIDE.md` for details
