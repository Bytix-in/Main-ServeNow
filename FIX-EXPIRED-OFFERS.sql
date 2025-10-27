-- =============================================
-- FIX EXPIRED OFFERS - Diagnostic and Fix Script
-- =============================================

-- 1. CHECK CURRENT OFFERS STATUS
-- Run this to see all your offers and their dates
SELECT 
  id,
  code,
  title,
  status,
  start_date,
  end_date,
  NOW() as current_time,
  CASE 
    WHEN NOW() < start_date THEN 'NOT_STARTED'
    WHEN NOW() > end_date THEN 'EXPIRED'
    ELSE 'VALID'
  END as date_status,
  minimum_order_value,
  discount_type,
  discount_value
FROM offers
WHERE type = 'coupon'
ORDER BY created_at DESC;

-- 2. FIND OFFERS THAT ARE MARKED ACTIVE BUT EXPIRED
SELECT 
  id,
  code,
  title,
  status,
  end_date,
  NOW() as current_time,
  (NOW() > end_date) as is_expired
FROM offers
WHERE status = 'active'
  AND NOW() > end_date;

-- 3. FIX: Update expired offers to 'expired' status
UPDATE offers
SET status = 'expired'
WHERE status = 'active'
  AND NOW() > end_date;

-- 4. FIX: Extend end_date for SAVE20 coupon (if you want to keep it active)
-- Change the date to 30 days from now
UPDATE offers
SET end_date = NOW() + INTERVAL '30 days'
WHERE code ILIKE 'SAVE20'
  AND status = 'active';

-- 5. VERIFY: Check the SAVE20 coupon specifically
SELECT 
  id,
  code,
  title,
  status,
  start_date,
  end_date,
  NOW() as current_time,
  (NOW() BETWEEN start_date AND end_date) as is_valid_date_range,
  minimum_order_value,
  discount_type,
  discount_value,
  per_user_limit,
  usage_limit,
  current_usage
FROM offers
WHERE code ILIKE 'SAVE20';

-- 6. CREATE A NEW TEST COUPON (if needed)
-- This creates a coupon that's valid for 30 days
INSERT INTO offers (
  restaurant_id,
  type,
  code,
  title,
  description,
  discount_type,
  discount_value,
  minimum_order_value,
  start_date,
  end_date,
  usage_limit,
  per_user_limit,
  current_usage,
  status,
  applies_to
) VALUES (
  'YOUR_RESTAURANT_ID_HERE', -- Replace with your restaurant ID
  'coupon',
  'TEST20',
  'Test Coupon - 20% OFF',
  '20% off on orders above ₹200',
  'percentage',
  20,
  200,
  NOW(),
  NOW() + INTERVAL '30 days',
  NULL, -- unlimited usage
  5, -- 5 uses per user
  0,
  'active',
  'order'
);

-- 7. QUICK FIX: Make all active coupons valid for next 30 days
-- WARNING: This will extend ALL active coupons
-- Uncomment only if you want to do this
/*
UPDATE offers
SET 
  start_date = NOW(),
  end_date = NOW() + INTERVAL '30 days'
WHERE status = 'active'
  AND type = 'coupon';
*/

-- 8. CHECK TIMEZONE ISSUES
-- If your server is in a different timezone, dates might be off
SELECT 
  NOW() as server_time,
  NOW() AT TIME ZONE 'UTC' as utc_time,
  NOW() AT TIME ZONE 'Asia/Kolkata' as ist_time;

-- 9. FIND YOUR RESTAURANT ID (if you don't know it)
SELECT id, name, slug 
FROM restaurants 
ORDER BY created_at DESC 
LIMIT 5;

-- =============================================
-- COMMON ISSUES AND SOLUTIONS
-- =============================================

/*
ISSUE 1: "This offer has expired" but status shows Active
SOLUTION: The end_date is in the past. Run query #4 to extend it.

ISSUE 2: Coupon works in analytics but not at checkout
SOLUTION: Check if end_date includes time. It should be end of day.
Example: '2025-02-28 23:59:59' not '2025-02-28 00:00:00'

ISSUE 3: Timezone mismatch
SOLUTION: Ensure your database timezone matches your server timezone.
Run query #8 to check.

ISSUE 4: Coupon code case sensitivity
SOLUTION: Already fixed in the code with ILIKE. No SQL changes needed.
*/

-- =============================================
-- RECOMMENDED: Set end_date to end of day
-- =============================================
-- This ensures coupons work throughout the entire end date
UPDATE offers
SET end_date = DATE_TRUNC('day', end_date) + INTERVAL '23 hours 59 minutes 59 seconds'
WHERE status = 'active'
  AND type = 'coupon'
  AND end_date::time = '00:00:00'; -- Only update if time is midnight
