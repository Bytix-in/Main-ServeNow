# Razorpay Integration Troubleshooting Guide

## Common Issues and Solutions

### 1. Test Connection Failed (400 Bad Request)

#### Symptoms
- "Test Connection" button shows "Failed"
- Console shows 400 error
- Red X icon appears

#### Possible Causes & Solutions

**A. Credentials Not Saved**
- **Solution**: Click "Save Payment Settings" button first, then test connection
- The credentials must be saved to database before testing

**B. Invalid Razorpay Credentials**
- **Solution**: Verify your credentials in Razorpay Dashboard
  1. Go to https://dashboard.razorpay.com
  2. Navigate to Settings → API Keys
  3. Copy the correct Key ID and Key Secret
  4. Ensure you're using test keys (rzp_test_...) for testing

**C. Wrong Key Format**
- **Solution**: Check key format
  - Test Key ID should start with: `rzp_test_`
  - Live Key ID should start with: `rzp_live_`
  - Key Secret is a long alphanumeric string

**D. Database Migration Not Run**
- **Solution**: Run the migration script
  ```sql
  -- In Supabase SQL Editor
  -- Execute: database-migrations/migrate-cashfree-to-razorpay.sql
  ```

**E. Missing Environment Variables**
- **Solution**: Check `.env.local` file
  ```env
  NEXT_PUBLIC_SUPABASE_URL=your-url
  SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
  ENCRYPTION_KEY=your-64-char-key
  ```

### 2. Payment Not Working

#### Symptoms
- Payment modal doesn't open
- "Razorpay SDK not loaded" error
- Payment fails immediately

#### Solutions

**A. SDK Not Loaded**
- **Check**: Browser console for script loading errors
- **Solution**: Ensure internet connection is stable
- **Verify**: Script tag in layout.tsx
  ```html
  <script src="https://checkout.razorpay.com/v1/checkout.js"></script>
  ```

**B. Invalid Order Amount**
- **Solution**: Amount must be in paise (multiply by 100)
- Example: ₹100 = 10000 paise

**C. Credentials Not Enabled**
- **Solution**: Enable "Online Payments" toggle in dashboard
- Go to Restaurant Dashboard → Payments → Toggle ON

### 3. Webhook Not Received

#### Symptoms
- Payment successful but order status not updated
- Manual verification needed

#### Solutions

**A. Webhook Not Configured**
- **Solution**: Configure in Razorpay Dashboard
  1. Go to Settings → Webhooks
  2. Add URL: `https://your-domain.com/api/payment-webhook`
  3. Select events: payment.captured, payment.failed, payment.authorized
  4. Save

**B. Webhook URL Not Accessible**
- **Solution**: Ensure your domain is publicly accessible
- Test webhook URL: `curl https://your-domain.com/api/payment-webhook`

**C. Firewall Blocking**
- **Solution**: Whitelist Razorpay IPs in your firewall
- Check Razorpay documentation for IP ranges

### 4. Database Errors

#### Symptoms
- "Failed to save payment settings"
- "Payment settings not found"

#### Solutions

**A. Table Doesn't Exist**
- **Solution**: Run migration script
  ```sql
  -- Check if table exists
  SELECT * FROM payment_settings LIMIT 1;
  
  -- If error, run migration
  \i database-migrations/migrate-cashfree-to-razorpay.sql
  ```

**B. Missing Columns**
- **Solution**: Add missing columns
  ```sql
  ALTER TABLE payment_settings 
  ADD COLUMN IF NOT EXISTS razorpay_key_id VARCHAR(255),
  ADD COLUMN IF NOT EXISTS razorpay_key_secret_encrypted TEXT,
  ADD COLUMN IF NOT EXISTS payment_gateway VARCHAR(50) DEFAULT 'razorpay';
  ```

**C. Permission Issues**
- **Solution**: Check RLS policies in Supabase
- Ensure service role key has proper permissions

### 5. Encryption/Decryption Errors

#### Symptoms
- "Failed to decrypt credentials"
- "Invalid encryption key"

#### Solutions

**A. Missing Encryption Key**
- **Solution**: Add to `.env.local`
  ```env
  ENCRYPTION_KEY=your-64-character-hex-string
  ```
- Generate new key:
  ```bash
  node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
  ```

**B. Key Changed**
- **Solution**: If you changed the encryption key, you need to re-save credentials
- Old encrypted data cannot be decrypted with new key

### 6. Test Cards Not Working

#### Symptoms
- Test card payment fails
- "Card declined" error

#### Solutions

**A. Using Wrong Test Cards**
- **Solution**: Use Razorpay test cards
  - Success: 4111 1111 1111 1111
  - Failure: 4000 0000 0000 0002
  - CVV: Any 3 digits
  - Expiry: Any future date

**B. Test Mode Not Enabled**
- **Solution**: Ensure using test credentials (rzp_test_...)
- Check Razorpay dashboard mode indicator

### 7. Live Mode Issues

#### Symptoms
- Live payments failing
- "KYC not completed" error

#### Solutions

**A. KYC Not Completed**
- **Solution**: Complete KYC in Razorpay Dashboard
  1. Go to Settings → Account & Settings
  2. Complete business verification
  3. Submit required documents
  4. Wait for approval (usually 24-48 hours)

**B. Account Not Activated**
- **Solution**: Activate live mode in Razorpay
  1. Complete KYC first
  2. Go to Settings → API Keys
  3. Generate live keys
  4. Update credentials in dashboard

## Debugging Steps

### Step 1: Check Browser Console
```javascript
// Open browser console (F12)
// Look for errors related to:
- Razorpay SDK loading
- API calls
- Network errors
```

### Step 2: Check Server Logs
```bash
# Check application logs
# Look for:
- Database connection errors
- API errors
- Encryption errors
```

### Step 3: Test API Endpoints

**Test Payment Settings API**
```bash
curl -X POST https://your-domain.com/api/payment-settings \
  -H "Content-Type: application/json" \
  -d '{
    "restaurant_id": "your-restaurant-id",
    "razorpay_key_id": "rzp_test_...",
    "razorpay_key_secret": "your-secret"
  }'
```

**Test Connection API**
```bash
curl -X POST https://your-domain.com/api/test-payment-connection \
  -H "Content-Type: application/json" \
  -d '{"restaurant_id": "your-restaurant-id"}'
```

### Step 4: Verify Database
```sql
-- Check payment settings
SELECT * FROM payment_settings WHERE restaurant_id = 'your-id';

-- Check if columns exist
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'payment_settings';
```

### Step 5: Test Razorpay API Directly
```bash
# Test with curl
curl -u rzp_test_...:your_secret \
  https://api.razorpay.com/v1/methods
```

## Quick Fixes

### Reset Payment Settings
```sql
-- Delete and recreate
DELETE FROM payment_settings WHERE restaurant_id = 'your-id';
-- Then save credentials again in dashboard
```

### Clear Browser Cache
```
1. Open DevTools (F12)
2. Right-click refresh button
3. Select "Empty Cache and Hard Reload"
```

### Restart Development Server
```bash
# Stop server (Ctrl+C)
# Clear cache
rm -rf .next
# Restart
npm run dev
```

## Getting Help

### Razorpay Support
- **Email**: support@razorpay.com
- **Phone**: +91-80-6890-6890
- **Dashboard**: https://dashboard.razorpay.com
- **Docs**: https://razorpay.com/docs
- **Status**: https://status.razorpay.com

### Check Razorpay Status
Before troubleshooting, check if Razorpay services are operational:
https://status.razorpay.com

### Common Error Codes

| Error Code | Meaning | Solution |
|------------|---------|----------|
| 400 | Bad Request | Check request parameters |
| 401 | Unauthorized | Verify credentials |
| 403 | Forbidden | Check API permissions |
| 404 | Not Found | Check endpoint URL |
| 500 | Server Error | Contact Razorpay support |

## Prevention Tips

1. **Always Test First**: Use test mode before going live
2. **Monitor Logs**: Keep an eye on application logs
3. **Backup Credentials**: Save credentials securely
4. **Document Changes**: Keep track of configuration changes
5. **Regular Testing**: Test payment flow regularly

## Still Having Issues?

If you've tried all the above and still facing issues:

1. **Check Documentation**: Review `RAZORPAY-MIGRATION-GUIDE.md`
2. **Check Logs**: Review both application and Razorpay logs
3. **Contact Support**: Reach out to Razorpay support with:
   - Error messages
   - Request/Response logs
   - Steps to reproduce
   - Your Key ID (never share Key Secret!)

---

**Last Updated**: December 2024  
**Version**: 1.0.0
