# Razorpay Payment Gateway Migration Guide

## Overview
This guide covers the complete migration from Cashfree to Razorpay payment gateway for the ServeNow platform.

## Migration Steps

### 1. Database Migration

Run the SQL migration script to update your database schema:

```sql
-- Run this in your Supabase SQL Editor
-- File: database-migrations/migrate-cashfree-to-razorpay.sql
```

This will:
- Add new Razorpay columns (`razorpay_key_id`, `razorpay_key_secret_encrypted`)
- Add `payment_gateway` column to track which gateway is active
- Keep legacy Cashfree columns for backward compatibility
- Update transactions table to support multiple gateways

### 2. Environment Variables

Update your `.env.local` file (no changes needed - encryption key remains the same):

```env
# Existing encryption key (no change needed)
ENCRYPTION_KEY=your-64-character-encryption-key-here

# Supabase credentials (no change needed)
NEXT_PUBLIC_SUPABASE_URL=your-supabase-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

### 3. Get Razorpay Credentials

1. Sign up at [https://razorpay.com](https://razorpay.com)
2. Complete KYC verification
3. Go to **Settings → API Keys** in your Razorpay dashboard
4. Generate or copy your:
   - **Key ID** (starts with `rzp_test_` for test mode or `rzp_live_` for live mode)
   - **Key Secret**

### 4. Configure Razorpay in Restaurant Dashboard

1. Log in to your restaurant dashboard
2. Navigate to **Payments** section
3. Enter your Razorpay credentials:
   - Key ID
   - Key Secret
4. Click **Save Payment Settings**
5. Click **Test Connection** to verify credentials
6. Enable **Online Payments** toggle

### 5. Testing

#### Test Mode (Recommended First)
- Use test credentials (Key ID starting with `rzp_test_`)
- Use Razorpay test cards:
  - **Success**: 4111 1111 1111 1111
  - **Failure**: 4000 0000 0000 0002
  - CVV: Any 3 digits
  - Expiry: Any future date

#### Live Mode
- Switch to live credentials (Key ID starting with `rzp_live_`)
- Ensure KYC is completed
- Test with small real transactions first

### 6. Webhook Configuration (Important!)

Configure webhooks in your Razorpay dashboard:

1. Go to **Settings → Webhooks** in Razorpay dashboard
2. Add webhook URL: `https://your-domain.com/api/payment-webhook`
3. Select events to listen:
   - `payment.captured`
   - `payment.failed`
   - `payment.authorized`
4. Save the webhook secret (optional but recommended)

## Key Changes

### API Changes

#### Create Payment API (`/api/create-payment`)
- **Before**: Created Cashfree order with `payment_session_id`
- **After**: Creates Razorpay order with `razorpay_order_id`
- **Response**: Returns `razorpay_order_id`, `razorpay_key_id`, `amount`, `currency`

#### Verify Payment API (`/api/verify-payment`)
- **Before**: Checked Cashfree order status
- **After**: Checks Razorpay order status
- **Status Mapping**:
  - `paid` → `completed`
  - `attempted` → `pending`
  - `created` → `pending`

#### Payment Webhook (`/api/payment-webhook`)
- **Before**: Handled Cashfree webhook events
- **After**: Handles Razorpay webhook events
- **Events**:
  - `payment.captured` → Order completed
  - `payment.failed` → Order failed
  - `payment.authorized` → Payment verifying

### Frontend Changes

#### Payment Page (`/payment`)
- **Before**: Used Cashfree SDK (`sdk.cashfree.com`)
- **After**: Uses Razorpay SDK (`checkout.razorpay.com`)
- **Integration**: Modal-based checkout (no redirect)

#### SDK Loading
- **Before**: `<script src="https://sdk.cashfree.com/js/v3/cashfree.js"></script>`
- **After**: `<script src="https://checkout.razorpay.com/v1/checkout.js"></script>`

### Database Schema Changes

#### payment_settings Table
```sql
-- New columns
razorpay_key_id VARCHAR(255)
razorpay_key_secret_encrypted TEXT
payment_gateway VARCHAR(50) DEFAULT 'razorpay'

-- Legacy columns (kept for backward compatibility)
cashfree_client_id VARCHAR(255)
cashfree_client_secret_encrypted TEXT
cashfree_environment VARCHAR(50)
```

#### transactions Table
```sql
-- Updated column
payment_gateway VARCHAR(50)  -- Now supports 'razorpay', 'cashfree', etc.
```

## Razorpay vs Cashfree Comparison

| Feature | Cashfree | Razorpay |
|---------|----------|----------|
| **Integration** | Session-based redirect | Modal-based (no redirect) |
| **SDK Size** | ~150KB | ~80KB |
| **Payment Methods** | UPI, Cards, Wallets, NetBanking | UPI, Cards, Wallets, NetBanking, EMI |
| **Settlement** | T+1 | T+1 (can be T+0 with activation) |
| **Transaction Fee** | 2% | 2% (negotiable for high volume) |
| **International** | Yes | Yes |
| **Recurring** | Yes | Yes (better support) |
| **Dashboard** | Good | Excellent |
| **API Documentation** | Good | Excellent |

## Advantages of Razorpay

1. **Better UX**: Modal-based checkout (no page redirect)
2. **Faster Integration**: Simpler API structure
3. **Better Dashboard**: More intuitive analytics
4. **More Payment Options**: Better UPI support, EMI options
5. **Better Documentation**: Comprehensive guides and examples
6. **Active Community**: Larger developer community
7. **Better Support**: Faster response times

## Rollback Plan

If you need to rollback to Cashfree:

1. Keep the legacy Cashfree columns in database
2. Update `payment_gateway` column back to 'cashfree'
3. Revert the code changes (use git)
4. Update payment settings in restaurant dashboard

## Troubleshooting

### Payment Not Working

1. **Check Credentials**:
   - Verify Key ID and Secret are correct
   - Ensure you're using the right mode (test/live)

2. **Check Payment Status**:
   - Go to restaurant dashboard → Orders
   - Check payment_status column in database

3. **Check Webhooks**:
   - Verify webhook URL is accessible
   - Check webhook logs in Razorpay dashboard

### Common Errors

#### "Invalid Key ID"
- **Cause**: Wrong Key ID or using test key in live mode
- **Solution**: Verify credentials in Razorpay dashboard

#### "Payment Failed"
- **Cause**: Insufficient balance, card declined, etc.
- **Solution**: Try different payment method or card

#### "Webhook Not Received"
- **Cause**: Webhook URL not configured or not accessible
- **Solution**: Configure webhook in Razorpay dashboard

## Support

### Razorpay Support
- **Email**: support@razorpay.com
- **Phone**: +91-80-6890-6890
- **Dashboard**: https://dashboard.razorpay.com
- **Docs**: https://razorpay.com/docs

### ServeNow Support
- Check application logs in Supabase
- Review transaction records in database
- Contact development team

## Testing Checklist

- [ ] Database migration completed
- [ ] Razorpay credentials configured
- [ ] Test payment successful
- [ ] Webhook configured and tested
- [ ] Order status updates correctly
- [ ] Invoice generation works
- [ ] Refund process tested (if applicable)
- [ ] Live payment tested with small amount
- [ ] All payment methods tested (UPI, Card, etc.)

## Post-Migration

1. **Monitor Transactions**: Check first few days closely
2. **Update Documentation**: Update any internal docs
3. **Train Staff**: Ensure restaurant staff knows about changes
4. **Customer Communication**: Inform customers if needed
5. **Remove Old Code**: After 30 days of stable operation, consider removing Cashfree code

## Files Modified

### Backend
- `src/app/api/create-payment/route.ts` - Payment creation logic
- `src/app/api/verify-payment/route.ts` - Payment verification
- `src/app/api/payment-webhook/route.ts` - Webhook handler
- `src/app/api/payment-settings/route.ts` - Settings management
- `src/lib/payment-utils.ts` - Utility functions
- `src/types/database.types.ts` - Type definitions

### Frontend
- `src/app/layout.tsx` - SDK loading
- `src/app/payment/page.tsx` - Payment page
- `src/app/payment/failure/page.tsx` - Failure page
- `src/app/restaurant/payments/page.tsx` - Settings page
- `src/app/restaurant/orders/page.tsx` - Orders page
- `src/app/[restaurant]/menu/page.tsx` - Menu page
- `src/components/restaurant/PaymentSetupBanner.tsx` - Banner component

### Database
- `database-migrations/migrate-cashfree-to-razorpay.sql` - Migration script

## Notes

- The migration maintains backward compatibility
- Both Cashfree and Razorpay can coexist during transition
- Encryption mechanism remains the same
- No changes needed to order or transaction history
- Existing orders are not affected

## Version History

- **v1.0** (Current): Initial Razorpay migration
- **v0.9**: Cashfree implementation (legacy)

---

**Last Updated**: December 2024
**Migration Status**: ✅ Complete
