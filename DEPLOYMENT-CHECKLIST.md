# 🚀 Razorpay Migration Deployment Checklist

Use this checklist to ensure a smooth deployment of the Razorpay payment gateway migration.

---

## Pre-Deployment

### 1. Code Review ✅
- [ ] All files committed to git
- [ ] No console.log statements in production code
- [ ] Environment variables documented
- [ ] TypeScript compilation successful
- [ ] No linting errors

### 2. Database Preparation
- [ ] Backup current `payment_settings` table
- [ ] Backup current `transactions` table
- [ ] Review migration script
- [ ] Test migration on staging database (if available)

### 3. Documentation Review
- [ ] Read `RAZORPAY-MIGRATION-GUIDE.md`
- [ ] Read `MIGRATION-COMPLETE.md`
- [ ] Understand rollback procedure
- [ ] Team briefed on changes

---

## Deployment Steps

### Step 1: Database Migration
- [ ] Open Supabase SQL Editor
- [ ] Run `database-migrations/migrate-cashfree-to-razorpay.sql`
- [ ] Verify new columns created:
  - [ ] `razorpay_key_id`
  - [ ] `razorpay_key_secret_encrypted`
  - [ ] `payment_gateway`
- [ ] Check indexes created successfully
- [ ] Verify view `active_payment_settings` created

### Step 2: Code Deployment
- [ ] Pull latest code: `git pull origin main`
- [ ] Install dependencies: `npm install`
- [ ] Build project: `npm run build`
- [ ] Check build output for errors
- [ ] Deploy to hosting platform
- [ ] Verify deployment successful

### Step 3: Razorpay Account Setup
- [ ] Sign up at https://razorpay.com
- [ ] Complete business verification
- [ ] Complete KYC process
- [ ] Activate test mode
- [ ] Generate test API keys
- [ ] Save credentials securely

### Step 4: Configure Test Environment
- [ ] Log in to restaurant dashboard
- [ ] Navigate to Payments section
- [ ] Enter test Key ID (rzp_test_...)
- [ ] Enter test Key Secret
- [ ] Click "Save Payment Settings"
- [ ] Click "Test Connection"
- [ ] Verify connection successful
- [ ] Enable "Online Payments" toggle

### Step 5: Webhook Configuration
- [ ] Log in to Razorpay Dashboard
- [ ] Go to Settings → Webhooks
- [ ] Click "Add Webhook"
- [ ] Enter URL: `https://your-domain.com/api/payment-webhook`
- [ ] Select events:
  - [ ] payment.captured
  - [ ] payment.failed
  - [ ] payment.authorized
- [ ] Save webhook
- [ ] Copy webhook secret (optional)
- [ ] Test webhook delivery

---

## Testing Phase

### Test Mode Testing

#### 1. Basic Payment Flow
- [ ] Create test order from restaurant dashboard
- [ ] Select online payment
- [ ] Payment modal opens correctly
- [ ] Test card payment (4111 1111 1111 1111)
- [ ] Payment successful
- [ ] Order status updated to "completed"
- [ ] Webhook received and processed
- [ ] Transaction recorded in database

#### 2. Customer Flow
- [ ] Open restaurant menu as customer
- [ ] Add items to cart
- [ ] Proceed to checkout
- [ ] Enter customer details
- [ ] Select online payment
- [ ] Complete payment with test card
- [ ] Redirected to success page
- [ ] Order visible in restaurant dashboard

#### 3. Payment Failure Handling
- [ ] Create order
- [ ] Use failure test card (4000 0000 0000 0002)
- [ ] Payment fails as expected
- [ ] Redirected to failure page
- [ ] Order status remains "pending"
- [ ] Retry payment option works

#### 4. UPI Testing
- [ ] Create order
- [ ] Select UPI payment
- [ ] Use test UPI: success@razorpay
- [ ] Payment successful
- [ ] Order updated correctly

#### 5. Webhook Testing
- [ ] Trigger test webhook from Razorpay dashboard
- [ ] Check application logs
- [ ] Verify webhook processed
- [ ] Check order status updated
- [ ] Verify transaction recorded

#### 6. Edge Cases
- [ ] Test with minimum amount (₹1)
- [ ] Test with large amount (₹10,000)
- [ ] Test payment timeout
- [ ] Test duplicate payment prevention
- [ ] Test concurrent payments

### Integration Testing
- [ ] Invoice generation works
- [ ] Email notifications sent
- [ ] Inventory deduction works
- [ ] Order history displays correctly
- [ ] Analytics tracking works
- [ ] Dashboard stats update

---

## Go Live

### Step 1: Switch to Live Mode
- [ ] Complete Razorpay KYC (if not done)
- [ ] Activate live mode in Razorpay
- [ ] Generate live API keys
- [ ] Update credentials in dashboard (rzp_live_...)
- [ ] Test connection with live keys
- [ ] Enable online payments

### Step 2: Live Testing
- [ ] Create small test order (₹10-50)
- [ ] Complete payment with real card
- [ ] Verify payment successful
- [ ] Check settlement in Razorpay dashboard
- [ ] Verify webhook delivery
- [ ] Check order status

### Step 3: Monitor
- [ ] Watch first 10 transactions closely
- [ ] Check webhook delivery rate
- [ ] Monitor error logs
- [ ] Verify settlement times
- [ ] Check customer feedback

---

## Post-Deployment

### Day 1
- [ ] Monitor all transactions
- [ ] Check webhook logs
- [ ] Review error logs
- [ ] Verify settlements
- [ ] Respond to any issues immediately

### Week 1
- [ ] Analyze payment success rate
- [ ] Check average checkout time
- [ ] Review customer feedback
- [ ] Compare with Cashfree metrics
- [ ] Document any issues

### Month 1
- [ ] Full performance review
- [ ] Settlement reconciliation
- [ ] Customer satisfaction survey
- [ ] Team feedback session
- [ ] Optimize if needed

---

## Rollback Procedure

### If Issues Arise

#### Quick Rollback (Keep Razorpay, Disable)
```sql
UPDATE payment_settings 
SET is_payment_enabled = false 
WHERE restaurant_id = 'your-id';
```

#### Switch Back to Cashfree
```sql
UPDATE payment_settings 
SET payment_gateway = 'cashfree' 
WHERE restaurant_id = 'your-id';
```

#### Full Code Rollback
```bash
git revert <commit-hash>
npm run build
# Redeploy
```

---

## Success Criteria

### Technical Metrics
- [ ] Payment success rate > 95%
- [ ] Webhook delivery rate > 99%
- [ ] Average checkout time < 30 seconds
- [ ] Zero critical errors
- [ ] Settlement time T+1 or better

### Business Metrics
- [ ] Customer satisfaction maintained/improved
- [ ] No increase in cart abandonment
- [ ] Transaction fees as expected
- [ ] Settlement process smooth
- [ ] Support tickets minimal

---

## Emergency Contacts

### Razorpay Support
- **Email**: support@razorpay.com
- **Phone**: +91-80-6890-6890
- **Dashboard**: https://dashboard.razorpay.com
- **Status Page**: https://status.razorpay.com

### Internal Team
- **Developer**: [Your contact]
- **DevOps**: [Your contact]
- **Support**: [Your contact]

---

## Documentation

### For Reference
- [ ] `RAZORPAY-MIGRATION-GUIDE.md` - Complete guide
- [ ] `RAZORPAY-QUICK-REFERENCE.md` - Quick reference
- [ ] `MIGRATION-COMPLETE.md` - Summary
- [ ] `PAYMENT-GATEWAY-MIGRATION-SUMMARY.md` - Overview

### For Team
- [ ] Share documentation with team
- [ ] Conduct training session
- [ ] Update internal wiki
- [ ] Create support FAQ

---

## Sign-Off

### Pre-Deployment
- [ ] Developer: _________________ Date: _______
- [ ] QA: _________________ Date: _______
- [ ] DevOps: _________________ Date: _______

### Post-Deployment
- [ ] Deployment successful: _________________ Date: _______
- [ ] Testing complete: _________________ Date: _______
- [ ] Go-live approved: _________________ Date: _______

---

## Notes

Use this space to document any issues, observations, or important information during deployment:

```
Date: _____________
Issue/Note: 
_________________________________________________
_________________________________________________
_________________________________________________

Resolution:
_________________________________________________
_________________________________________________
_________________________________________________
```

---

**Deployment Date**: ______________  
**Completed By**: ______________  
**Status**: ⬜ Pending | ⬜ In Progress | ⬜ Complete  

---

*Good luck with your deployment! 🚀*
