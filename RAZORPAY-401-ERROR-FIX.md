# Razorpay 401 Authentication Error - Fix Guide

## Problem
You're getting a 401 authentication error when testing Razorpay connection:
```
Razorpay API error: 401 {error: { description: 'Authentication failed', code: 'BAD_REQUEST_ERROR' }}
```

The logs show:
- Decrypted secret length: 24 ✅ (Correct)
- But authentication still fails ❌

## Root Cause
The Key Secret stored in your database might be:
1. **Truncated** - Only part of the secret was saved
2. **Has extra whitespace** - Spaces before/after the secret
3. **Incorrect** - Wrong secret was entered
4. **Corrupted during encryption** - Rare but possible

## Solution

### Option 1: Use the Fix Tool (Recommended)

1. **Open the fix tool:**
   - Navigate to: `http://localhost:3000/FIX-RAZORPAY-CREDENTIALS.html`
   - Or open the file `FIX-RAZORPAY-CREDENTIALS.html` in your browser

2. **Get your credentials from Razorpay:**
   - Go to https://dashboard.razorpay.com
   - Navigate to **Settings → API Keys**
   - Click **Generate Test Keys** or **Generate Live Keys**
   - **IMPORTANT:** Copy the ENTIRE Key Secret (all 24 characters)

3. **Enter the details:**
   - Restaurant ID (from your database or dashboard URL)
   - Mode (Test or Live)
   - Key ID (starts with `rzp_test_` or `rzp_live_`)
   - Key Secret (24 characters - copy carefully!)

4. **Click "Fix Credentials"**
   - The tool will validate and save your credentials
   - It will test the connection immediately
   - You'll see a success message if everything works

### Option 2: Manual Database Update

If you prefer to update directly in the database:

```sql
-- First, get your restaurant_id
SELECT id, name FROM restaurants WHERE name = 'Your Restaurant Name';

-- Then update the credentials
-- Replace the values with your actual credentials
UPDATE payment_settings
SET 
  razorpay_test_key_id = 'rzp_test_XXXXXXXXXXXX',
  razorpay_test_key_secret_encrypted = 'YOUR_ENCRYPTED_SECRET_HERE',
  payment_mode = 'test',
  is_payment_enabled = true,
  updated_at = NOW()
WHERE restaurant_id = 'your-restaurant-uuid';
```

**Note:** You'll need to encrypt the secret first using the encrypt function.

### Option 3: Re-enter via Dashboard

1. Log in to your restaurant dashboard
2. Go to **Settings → Payments**
3. **Delete** the existing Razorpay configuration
4. **Re-enter** your credentials carefully:
   - Make sure to copy the ENTIRE Key Secret
   - Don't add any extra spaces
   - Paste directly without typing
5. Click **Save**
6. Click **Test Connection**

## Verification Steps

After fixing the credentials:

1. **Test the connection:**
   ```bash
   curl -X POST http://localhost:3000/api/test-payment-connection \
     -H "Content-Type: application/json" \
     -d '{"restaurant_id": "your-restaurant-uuid"}'
   ```

2. **Check the response:**
   - ✅ Success: `{"success": true, "message": "Connection successful!"}`
   - ❌ Failure: Check the error message

3. **Try a test payment:**
   - Add items to cart
   - Proceed to checkout
   - Complete payment with test card

## Common Mistakes to Avoid

1. **❌ Copying only part of the secret**
   - Razorpay secrets are 24 characters
   - Make sure you copy ALL of it

2. **❌ Adding extra spaces**
   - Don't add spaces before or after
   - Copy directly from Razorpay dashboard

3. **❌ Using wrong mode credentials**
   - Test Key ID with Live Secret (or vice versa)
   - Make sure both are from the same mode

4. **❌ Expired or regenerated keys**
   - If you regenerated keys in Razorpay dashboard
   - You must update them in your app too

## Test Cards (for Test Mode)

Once fixed, use these test cards:

**Success:**
- Card: 4111 1111 1111 1111
- CVV: Any 3 digits
- Expiry: Any future date

**Failure:**
- Card: 4000 0000 0000 0002
- CVV: Any 3 digits
- Expiry: Any future date

## Still Having Issues?

If the problem persists after trying all solutions:

1. **Check Razorpay Dashboard:**
   - Verify your account is activated
   - Check if API keys are enabled
   - Look for any restrictions

2. **Contact Razorpay Support:**
   - Share your Key ID (NOT the secret!)
   - Mention you're getting 401 errors
   - Ask them to verify your account status

3. **Check our logs:**
   ```bash
   # In your terminal
   npm run dev
   # Then try the payment
   # Check console for detailed error messages
   ```

## Prevention

To avoid this issue in the future:

1. **Use a password manager** to store credentials
2. **Copy-paste** instead of typing
3. **Test immediately** after saving
4. **Keep a backup** of working credentials
5. **Document** which credentials are in use

---

## Quick Fix Command

If you have the correct credentials, run this in your browser console on the fix page:

```javascript
fetch('/api/fix-razorpay-credentials', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    restaurant_id: 'YOUR_RESTAURANT_ID',
    mode: 'test',
    key_id: 'rzp_test_XXXXXXXXXXXX',
    key_secret: 'YOUR_24_CHAR_SECRET_HERE'
  })
}).then(r => r.json()).then(console.log)
```

Replace the placeholders with your actual values.
