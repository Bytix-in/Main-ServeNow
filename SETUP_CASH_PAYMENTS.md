# Quick Setup Guide: Enable Cash Payments

## 🚀 Quick Start (3 Steps)

### Step 1: Run Database Migration
Open your Supabase SQL Editor and run:

```sql
-- Add cash payment column
ALTER TABLE payment_settings 
ADD COLUMN IF NOT EXISTS cash_payment_enabled BOOLEAN DEFAULT true;

-- Enable cash payments for all existing restaurants
UPDATE payment_settings 
SET cash_payment_enabled = true 
WHERE cash_payment_enabled IS NULL;
```

### Step 2: Deploy Code Changes
The following files have been updated:
- ✅ `src/app/api/payment-settings/route.ts` - Updated validation logic
- ✅ `src/app/api/enable-cash-payment/route.ts` - New API endpoint
- ✅ `src/app/restaurant/payments/page.tsx` - Updated UI
- ✅ `src/app/[restaurant]/menu/page.tsx` - Updated customer flow

Deploy these changes to your server.

### Step 3: Test
1. Open any restaurant's payment settings page
2. You should see "Cash Payment Option" toggle at the top
3. It should be enabled by default
4. Test placing an order with cash payment

## ✨ What Changed?

### Before
- ❌ Required Razorpay credentials to show any payment options
- ❌ Cash payments hidden without online payment setup
- ❌ Confusing for restaurants that only want cash payments

### After
- ✅ Cash payments work without Razorpay credentials
- ✅ Cash payment toggle always visible
- ✅ Online payment setup is optional
- ✅ Clear separation between payment methods

## 📱 Restaurant Owner Experience

### Without Razorpay Setup
```
Payment Settings Page:
┌─────────────────────────────────────┐
│ Cash Payment Option          [ON]   │
│ Currently enabled                   │
│ [Disable Cash Payments]             │
└─────────────────────────────────────┘

┌─────────────────────────────────────┐
│ Online Payment Setup (Optional)     │
│ Configure Razorpay to accept        │
│ online payments. Cash payments      │
│ work without this setup.            │
│                                     │
│ [Edit Credentials]                  │
└─────────────────────────────────────┘
```

### With Razorpay Setup
```
Payment Settings Page:
┌─────────────────────────────────────┐
│ Cash Payment Option          [ON]   │
│ Currently enabled                   │
│ [Disable Cash Payments]             │
└─────────────────────────────────────┘

┌─────────────────────────────────────┐
│ Online Payment Status        [ON]   │
│ Currently enabled                   │
│ [Disable Online Payments]           │
└─────────────────────────────────────┘

┌─────────────────────────────────────┐
│ Razorpay Configuration              │
│ Active Mode: Test Mode              │
│ Status: Enabled                     │
│                                     │
│ [Edit Credentials] [Test Connection]│
└─────────────────────────────────────┘
```

## 🛒 Customer Experience

### Checkout Flow
```
Order Details
├── Order Type
│   ├── 🍽️ Dine In
│   └── 🛍️ Order Online
│
├── Customer Information
│   ├── Name
│   ├── Phone
│   └── Table Number / Address
│
└── Payment Method ⭐ NEW
    ├── 💳 Online Payment
    │   └── Pay with UPI, Card, Net Banking
    └── 💵 Cash Payment ⭐ DEFAULT
        └── Pay when order is delivered/served
```

## 🔧 API Endpoints

### Enable/Disable Cash Payments
```bash
# Enable cash payments
curl -X POST https://your-domain.com/api/enable-cash-payment \
  -H "Content-Type: application/json" \
  -d '{
    "restaurant_id": "restaurant-uuid",
    "enabled": true
  }'

# Check status
curl https://your-domain.com/api/enable-cash-payment?restaurant_id=restaurant-uuid
```

### Save Payment Settings (Optional Razorpay)
```bash
# Save with only cash enabled (no Razorpay)
curl -X POST https://your-domain.com/api/payment-settings \
  -H "Content-Type: application/json" \
  -d '{
    "restaurant_id": "restaurant-uuid"
  }'

# Save with Razorpay credentials
curl -X POST https://your-domain.com/api/payment-settings \
  -H "Content-Type: application/json" \
  -d '{
    "restaurant_id": "restaurant-uuid",
    "razorpay_test_key_id": "rzp_test_...",
    "razorpay_test_key_secret": "secret...",
    "payment_mode": "test"
  }'
```

## 🎯 Use Cases

### Case 1: New Restaurant (Cash Only)
1. Restaurant signs up
2. Cash payments automatically enabled
3. Start accepting orders immediately
4. No payment gateway setup needed

### Case 2: Existing Restaurant (Add Online Payments)
1. Restaurant already using cash payments
2. Navigate to Payments settings
3. Click "Edit Credentials"
4. Add Razorpay credentials
5. Enable online payments
6. Now accepts both cash and online

### Case 3: Temporarily Disable Online Payments
1. Restaurant has both payment methods
2. Razorpay account has issues
3. Disable online payments temporarily
4. Cash payments continue to work
5. No disruption to business

## 📊 Default Behavior

| Scenario | Cash Enabled | Online Enabled | Customer Sees |
|----------|--------------|----------------|---------------|
| New restaurant (no settings) | ✅ Yes | ❌ No | Cash only |
| Settings exist, cash=null | ✅ Yes | Depends | Cash + Online (if configured) |
| Settings exist, cash=true | ✅ Yes | Depends | Cash + Online (if configured) |
| Settings exist, cash=false | ❌ No | Depends | Online only (if configured) |
| Both disabled | ❌ No | ❌ No | ⚠️ Error message |

## ⚠️ Important Notes

1. **Database Migration is Required**
   - Must run the SQL migration before deploying code
   - Existing restaurants will have cash enabled by default

2. **Backward Compatibility**
   - All existing functionality continues to work
   - No breaking changes for restaurants with Razorpay setup

3. **Payment Method Validation**
   - At least one payment method must be enabled
   - System prevents disabling both methods

4. **Order Status**
   - Cash orders: `payment_status = 'completed'` immediately
   - Online orders: `payment_status = 'pending'` until payment confirmed

## 🐛 Common Issues

### Issue: "Cash payment option not showing"
**Cause:** Database migration not run
**Fix:** Run the SQL migration in Supabase

### Issue: "Payment settings not saving"
**Cause:** API endpoint not deployed
**Fix:** Deploy the updated API routes

### Issue: "Both payment methods disabled"
**Cause:** Manual database update
**Fix:** Enable at least one payment method via UI or API

## 📞 Support

If you encounter issues:
1. Check database migration was applied
2. Verify API endpoints are accessible
3. Check browser console for errors
4. Review `CASH_PAYMENT_IMPLEMENTATION.md` for detailed info

---

**Ready to go!** 🎉 Cash payments are now independent and enabled by default.
