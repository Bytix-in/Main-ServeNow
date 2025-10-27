# Quick Fix: "This offer has expired" Error

## Problem
Your coupon shows as "Active" in the admin panel but customers see "This offer has expired" when trying to apply it.

## Root Cause
The coupon's `end_date` in the database is set to a past date or current time (midnight), making it technically expired even though the status is "active".

## Quick Fix Options

### Option 1: Use the API Endpoint (Easiest)

#### Step 1: Check your offers
Open in browser:
```
http://localhost:3000/api/offers/fix-dates?restaurant_id=YOUR_RESTAURANT_ID&action=check
```

Replace `YOUR_RESTAURANT_ID` with your actual restaurant ID (from the screenshot: `43944357-975b-4231-973b-3f9286f72995`)

This will show you all offers with their date status.

#### Step 2: Fix a specific offer
If you see an offer that's expired, copy its `id` and run:
```
http://localhost:3000/api/offers/fix-dates?restaurant_id=YOUR_RESTAURANT_ID&action=fix&offer_id=OFFER_ID&days=30
```

This extends the offer by 30 days.

#### Step 3: Fix all coupons at once
To extend ALL active coupons by 30 days:
```
http://localhost:3000/api/offers/fix-dates?restaurant_id=YOUR_RESTAURANT_ID&action=fix-all&days=30
```

### Option 2: Direct Database Update (SQL)

Run this SQL query in your Supabase SQL Editor:

```sql
-- Check the SAVE20 coupon
SELECT 
  id,
  code,
  title,
  status,
  start_date,
  end_date,
  NOW() as current_time,
  (NOW() > end_date) as is_expired
FROM offers
WHERE code ILIKE 'SAVE20';

-- Fix: Extend SAVE20 by 30 days
UPDATE offers
SET 
  end_date = NOW() + INTERVAL '30 days',
  updated_at = NOW()
WHERE code ILIKE 'SAVE20';

-- Verify the fix
SELECT 
  code,
  end_date,
  NOW() as current_time,
  (NOW() < end_date) as is_valid
FROM offers
WHERE code ILIKE 'SAVE20';
```

### Option 3: Update via Admin Panel

1. Go to `/restaurant/offers`
2. Click "Edit" on the SAVE20 coupon
3. Change the **End Date** to a future date (e.g., 30 days from now)
4. Make sure to set the time to **23:59:59** (end of day)
5. Click "Save"

## Why This Happens

When creating offers, if you set the end date without specifying a time, it defaults to **00:00:00** (midnight), which means the offer expires at the START of that day, not the end.

### Example:
- ❌ Bad: `2025-02-28 00:00:00` - Expires at midnight (start of Feb 28)
- ✅ Good: `2025-02-28 23:59:59` - Expires at end of Feb 28

## Prevention

When creating new offers, always set the end date to **end of day**:

### In the UI:
- If using a date picker, select the date and manually add time: `23:59:59`

### In SQL:
```sql
-- Set end date to end of day
end_date = DATE_TRUNC('day', '2025-02-28'::date) + INTERVAL '23 hours 59 minutes 59 seconds'
```

### In API:
```javascript
const endDate = new Date('2025-02-28')
endDate.setHours(23, 59, 59, 999)
```

## Verify the Fix

After applying the fix:

1. **Check the API response:**
   ```
   http://localhost:3000/api/offers/fix-dates?restaurant_id=YOUR_RESTAURANT_ID&action=check
   ```
   Look for `date_status: "VALID"` and `is_expired: false`

2. **Check server logs:**
   When you try to apply the coupon, you should see:
   ```
   Validating offer dates: {
     is_expired: false,
     is_not_started: false
   }
   ```

3. **Test in the app:**
   - Add items to cart (total > ₹200)
   - Enter phone number
   - Apply coupon "SAVE20"
   - Should see: ✅ Discount applied!

## Still Not Working?

If the coupon still shows as expired after fixing the date:

1. **Clear browser cache** and reload
2. **Check server logs** for the exact error
3. **Verify the offer in database:**
   ```sql
   SELECT * FROM offers WHERE code ILIKE 'SAVE20';
   ```
4. **Check timezone settings** - Your server might be in a different timezone

## Debug Logs

After the fix, when you apply a coupon, you'll see detailed logs:

```
Validating coupon/offer: {
  coupon_code: "SAVE20",
  restaurant_id: "...",
  subtotal: 450
}

Validating offer dates: {
  offer_code: "SAVE20",
  now: "2025-01-27T10:30:00.000Z",
  end_date: "2025-02-28T23:59:59.000Z",
  is_expired: false,
  is_not_started: false
}
```

If `is_expired: true`, the end_date needs to be extended.

## Quick Command Reference

```bash
# Check all offers
curl "http://localhost:3000/api/offers/fix-dates?restaurant_id=YOUR_ID&action=check"

# Fix specific offer (extend by 30 days)
curl "http://localhost:3000/api/offers/fix-dates?restaurant_id=YOUR_ID&action=fix&offer_id=OFFER_ID&days=30"

# Fix all coupons (extend by 30 days)
curl "http://localhost:3000/api/offers/fix-dates?restaurant_id=YOUR_ID&action=fix-all&days=30"

# Extend by 60 days instead
curl "http://localhost:3000/api/offers/fix-dates?restaurant_id=YOUR_ID&action=fix-all&days=60"
```

## Your Restaurant ID

From your screenshot, your restaurant ID is:
```
43944357-975b-4231-973b-3f9286f72995
```

So your fix URL would be:
```
http://localhost:3000/api/offers/fix-dates?restaurant_id=43944357-975b-4231-973b-3f9286f72995&action=fix-all&days=30
```
