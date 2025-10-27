# Quick Test Guide for Coupon Fix

## Before Testing
1. Make sure you have at least one active coupon in your database
2. Note down the coupon code (e.g., "WEEKEND15")
3. Make sure the coupon belongs to your test restaurant

## Step-by-Step Test

### 1. Create a Test Coupon (if needed)
Go to: `/restaurant/offers`

Create a coupon with:
- **Type:** Coupon
- **Code:** WEEKEND15
- **Title:** Weekend Special - 15% OFF
- **Discount Type:** Percentage
- **Discount Value:** 15
- **Minimum Order:** 100
- **Start Date:** Today
- **End Date:** Next week
- **Status:** Active
- **Applies To:** Entire Order

### 2. Test the Coupon

1. **Open your restaurant menu page:**
   ```
   http://localhost:3000/[your-restaurant-slug]/menu
   ```

2. **Add items to cart:**
   - Click "Add to Cart" on 2-3 dishes
   - Make sure total is above ₹100

3. **Open checkout:**
   - Click the cart icon
   - Click "Proceed to Checkout"

4. **Enter customer details:**
   - Name: Test Customer
   - Phone: 9876543210 (10 digits required)
   - Table Number: 5 (for dine-in)

5. **Apply coupon:**
   - Find the "Promo Code" input field
   - Enter: `weekend15` (lowercase to test case-insensitivity)
   - Click "Apply"

6. **Expected Result:**
   ✅ Success message appears
   ✅ Discount is applied to the total
   ✅ Final amount is reduced by 15%

### 3. Test Error Cases

#### Test 1: Invalid Coupon Code
- Enter: `INVALID123`
- Expected: ❌ "Invalid coupon code"

#### Test 2: Without Phone Number
- Clear phone number field
- Try to apply coupon
- Expected: ❌ "Please enter your phone number to apply coupon"

#### Test 3: Minimum Order Not Met
- Remove items so total is below ₹100
- Try to apply coupon
- Expected: ❌ "Minimum order value of ₹100 required"

#### Test 4: Expired Coupon
- Create a coupon with end_date in the past
- Try to apply it
- Expected: ❌ "This offer has expired"

## Debugging

### Check Browser Console
Open browser DevTools (F12) and look for:
```
Validating coupon/offer: {
  coupon_code: "WEEKEND15",
  restaurant_id: "...",
  subtotal: 450
}
```

### Check Server Logs
Look for these log messages:
```
Validating coupon/offer: { ... }
Coupon validation response: { valid: true, ... }
```

### Common Issues

**Issue:** "Invalid coupon code" even though code is correct
- **Check:** Is the coupon status 'active'?
- **Check:** Is the coupon for the correct restaurant?
- **Check:** Are start/end dates correct?

**Issue:** Discount not applying
- **Check:** Is subtotal above minimum_order_value?
- **Check:** Has user already used this coupon (per_user_limit)?
- **Check:** Has coupon reached usage_limit?

**Issue:** Console shows "Restaurant not found"
- **Check:** Is restaurant data loaded?
- **Check:** Is restaurant_id being passed correctly?

## SQL Queries for Debugging

### Check if coupon exists
```sql
SELECT * FROM offers 
WHERE LOWER(code) = LOWER('WEEKEND15')
AND type = 'coupon';
```

### Check coupon status
```sql
SELECT 
  code,
  status,
  start_date,
  end_date,
  current_usage,
  usage_limit,
  restaurant_id
FROM offers 
WHERE code ILIKE 'WEEKEND15';
```

### Check user's coupon usage
```sql
SELECT COUNT(*) as usage_count
FROM offer_usage
WHERE offer_id = 'your-offer-id'
AND customer_phone = '9876543210';
```

## Success Criteria

✅ Coupon applies successfully with correct code
✅ Case-insensitive matching works (WEEKEND15 = weekend15)
✅ Restaurant-specific validation works
✅ Error messages are clear and helpful
✅ Discount calculation is correct
✅ Console logs show validation process

## Next Steps After Testing

1. Test with real customer data
2. Monitor for any edge cases
3. Add more coupons and test different types
4. Test BOGO and combo offers
5. Test item-specific offers
