# Test & Live Credentials Guide

## Overview
ServeNow now supports **separate Test and Live credentials** for Razorpay, allowing you to easily switch between testing and production modes.

---

## 🎯 Features

### Separate Credential Storage
- ✅ **Test Credentials**: For testing with test cards
- ✅ **Live Credentials**: For real transactions
- ✅ **Mode Toggle**: Easy switch between test and live
- ✅ **Independent Testing**: Test each mode separately

### Visual Indicators
- 🔵 **Blue highlight** for active test mode
- 🟢 **Green highlight** for active live mode
- 📍 **Active badge** shows current mode
- ⚠️ **KYC warning** for live mode

---

## 📋 Setup Guide

### Step 1: Get Test Credentials

1. **Login to Razorpay Dashboard**
   - Visit: https://dashboard.razorpay.com
   - Login to your account

2. **Switch to Test Mode**
   - Look for mode toggle at top of dashboard
   - Click to switch to **Test Mode**

3. **Get API Keys**
   - Go to **Settings** → **API Keys**
   - Click **Generate Test Keys** (if not already generated)
   - Copy:
     - **Test Key ID** (starts with `rzp_test_`)
     - **Test Key Secret**

4. **Save in ServeNow**
   - Go to Restaurant Dashboard → Payments
   - Select **Test Mode** radio button
   - Enter Test Key ID and Test Key Secret
   - Click **Save Payment Settings**

### Step 2: Get Live Credentials (Optional)

1. **Complete KYC First** ⚠️
   - Live mode requires KYC verification
   - Go to Settings → Account & Settings
   - Complete business verification
   - Submit required documents
   - Wait for approval (24-48 hours)

2. **Switch to Live Mode**
   - In Razorpay Dashboard, switch to **Live Mode**

3. **Get API Keys**
   - Go to **Settings** → **API Keys**
   - Click **Generate Live Keys**
   - Copy:
     - **Live Key ID** (starts with `rzp_live_`)
     - **Live Key Secret**

4. **Save in ServeNow**
   - Go to Restaurant Dashboard → Payments
   - Enter Live Key ID and Live Key Secret
   - Keep **Test Mode** selected for now
   - Click **Save Payment Settings**

---

## 🔄 Switching Between Modes

### To Use Test Mode
1. Go to Restaurant Dashboard → Payments
2. Select **Test Mode** radio button
3. Click **Save Payment Settings**
4. Test connection to verify
5. Enable **Online Payments** toggle

**What happens:**
- System uses test credentials
- Test cards work (4111 1111 1111 1111)
- No real money charged
- Transactions appear in test dashboard

### To Use Live Mode
1. **Ensure KYC is completed** ⚠️
2. Go to Restaurant Dashboard → Payments
3. Select **Live Mode** radio button
4. Click **Save Payment Settings**
5. Test connection to verify
6. Enable **Online Payments** toggle

**What happens:**
- System uses live credentials
- Real cards work
- Real money charged
- Transactions appear in live dashboard

---

## 🧪 Testing

### Test Mode Testing
```
Mode: Test
Key ID: rzp_test_...
Test Cards:
- Success: 4111 1111 1111 1111
- Failure: 4000 0000 0000 0002
UPI:
- Success: success@razorpay
- Failure: failure@razorpay
```

### Live Mode Testing
```
Mode: Live
Key ID: rzp_live_...
Cards: Real cards only
Amount: Start with small amount (₹10-50)
Verify: Check Razorpay live dashboard
```

---

## 📊 Database Schema

### payment_settings Table
```sql
-- Test credentials
razorpay_test_key_id VARCHAR(255)
razorpay_test_key_secret_encrypted TEXT

-- Live credentials
razorpay_live_key_id VARCHAR(255)
razorpay_live_key_secret_encrypted TEXT

-- Mode selection
payment_mode VARCHAR(10) DEFAULT 'test'  -- 'test' or 'live'

-- Other fields
payment_gateway VARCHAR(50) DEFAULT 'razorpay'
is_payment_enabled BOOLEAN
cash_payment_enabled BOOLEAN
```

---

## 🔐 Security

### Encryption
- ✅ Both test and live secrets encrypted with AES-256
- ✅ Separate encryption for each credential
- ✅ Secrets never returned in API responses

### Access Control
- ✅ Only restaurant owner can view/edit
- ✅ Service role key required for backend
- ✅ HTTPS required for all operations

---

## 🎯 Best Practices

### Development Workflow
1. **Start with Test Mode**
   - Set up test credentials first
   - Test all payment flows
   - Verify webhooks work
   - Test all payment methods

2. **Prepare for Live**
   - Complete KYC verification
   - Get live credentials
   - Save in system (keep test mode active)
   - Review all settings

3. **Go Live**
   - Switch to live mode
   - Test with small real transaction
   - Monitor first 10 transactions
   - Keep test mode credentials for future testing

### Ongoing Operations
- **Use Test Mode** for:
  - Testing new features
  - Training staff
  - Debugging issues
  - Development

- **Use Live Mode** for:
  - Real customer transactions
  - Production operations
  - Actual business

---

## 🔧 API Behavior

### Payment Creation
```typescript
// System automatically uses credentials based on payment_mode
const credentials = getDecryptedCredentials(restaurant_id)
// Returns test or live credentials based on current mode
```

### Test Connection
```typescript
// Tests the credentials for currently selected mode
POST /api/test-payment-connection
// Response includes mode: 'test' or 'live'
```

---

## ⚠️ Important Notes

### Test Mode
- ✅ Available immediately
- ✅ No KYC required
- ✅ Test cards only
- ✅ No real money
- ✅ Separate dashboard

### Live Mode
- ⚠️ Requires KYC completion
- ⚠️ Real money transactions
- ⚠️ Real cards only
- ⚠️ Separate dashboard
- ⚠️ Settlement to bank account

### Switching Modes
- ✅ Can switch anytime
- ✅ Both credentials stored
- ✅ No data loss
- ⚠️ Affects all new transactions
- ⚠️ Existing orders not affected

---

## 🆘 Troubleshooting

### "Test credentials not configured"
- **Cause**: No test credentials saved
- **Solution**: Enter test Key ID and Secret, save

### "Live credentials not configured"
- **Cause**: No live credentials saved
- **Solution**: Enter live Key ID and Secret, save

### "Authentication failed" in test mode
- **Cause**: Invalid test credentials
- **Solution**: Verify test Key ID starts with `rzp_test_`

### "Authentication failed" in live mode
- **Cause**: Invalid live credentials or KYC not complete
- **Solution**: 
  1. Verify live Key ID starts with `rzp_live_`
  2. Check KYC status in Razorpay dashboard
  3. Ensure account is activated

### "KYC not completed" error
- **Cause**: Trying to use live mode without KYC
- **Solution**: Complete KYC verification first

---

## 📚 Related Documentation

- **RAZORPAY-INTEGRATION-COMPLETE.md** - Complete integration guide
- **RAZORPAY-MIGRATION-GUIDE.md** - Migration from Cashfree
- **TROUBLESHOOTING-RAZORPAY.md** - Troubleshooting guide
- **DEPLOYMENT-CHECKLIST.md** - Deployment steps

---

## ✅ Checklist

### Initial Setup
- [ ] Get Razorpay account
- [ ] Get test credentials
- [ ] Save test credentials in ServeNow
- [ ] Test connection (test mode)
- [ ] Enable online payments
- [ ] Test with test cards

### Going Live
- [ ] Complete KYC verification
- [ ] Wait for approval
- [ ] Get live credentials
- [ ] Save live credentials in ServeNow
- [ ] Keep test mode active
- [ ] Test connection (test mode still)
- [ ] When ready, switch to live mode
- [ ] Test connection (live mode)
- [ ] Test with small real transaction
- [ ] Monitor transactions

---

**Last Updated**: December 2024  
**Version**: 2.0.0  
**Feature**: Separate Test & Live Credentials
