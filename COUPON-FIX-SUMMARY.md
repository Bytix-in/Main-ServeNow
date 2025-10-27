# Coupon/Offer Validation Fix

## Issues Fixed

### 1. **Missing Restaurant ID Validation**
**Problem:** The coupon validation API wasn't checking if the coupon belongs to the specific restaurant. This meant coupons from one restaurant could be used at another restaurant.

**Fix:** Added `restaurant_id` parameter to the validation request and added a check to ensure the coupon belongs to the correct restaurant.

### 2. **Case-Sensitive Coupon Code Lookup**
**Problem:** Coupon codes were case-sensitive, so "WEEKEND15" would not match "weekend15".

**Fix:** Changed the database query from `.eq('code', ...)` to `.ilike('code', ...)` for case-insensitive matching.

### 3. **Missing Status Filter**
**Problem:** The validation was not checking if the offer/coupon status was 'active', potentially allowing expired or inactive coupons to be used.

**Fix:** Added `.eq('status', 'active')` filter to all offer queries.

### 4. **Frontend Not Passing Restaurant ID**
**Problem:** The customer menu page wasn't sending the restaurant_id when validating coupons.

**Fix:** Updated both `applyCoupon()` and `applyCouponWithCode()` functions to include `restaurant_id` in the API request.

### 5. **Improved Error Logging**
**Problem:** When coupon validation failed, there was no logging to help debug the issue.

**Fix:** Added console.log statements to track validation requests and errors.

## Files Modified

1. **`src/app/api/offers/validate/route.ts`**
   - Added restaurant_id validation
   - Changed to case-insensitive coupon lookup
   - Added status='active' filter
   - Added error logging

2. **`src/schemas/index.ts`**
   - Added optional `restaurant_id` field to `applyOfferSchema`

3. **`src/app/[restaurant]/menu/page.tsx`**
   - Updated `applyCoupon()` to send restaurant_id
   - Updated `applyCouponWithCode()` to send restaurant_id

## Testing the Fix

### Test Case 1: Valid Coupon
1. Create a coupon with code "WEEKEND15" for your restaurant
2. Add items to cart
3. Enter phone number
4. Apply coupon code "weekend15" (lowercase)
5. ✅ Should work and apply discount

### Test Case 2: Wrong Restaurant
1. Create a coupon for Restaurant A
2. Try to use it at Restaurant B
3. ✅ Should show "Invalid offer for this restaurant"

### Test Case 3: Inactive Coupon
1. Create a coupon and set status to 'inactive'
2. Try to apply it
3. ✅ Should show "This offer is no longer active"

### Test Case 4: Expired Coupon
1. Create a coupon with end_date in the past
2. Try to apply it
3. ✅ Should show "This offer has expired"

### Test Case 5: Minimum Order Not Met
1. Create a coupon with minimum_order_value = 500
2. Add items totaling less than 500
3. Try to apply coupon
4. ✅ Should show "Minimum order value of ₹500 required"

## API Request Format

### Before Fix
```json
{
  "coupon_code": "WEEKEND15",
  "customer_phone": "9876543210",
  "cart_items": [...],
  "subtotal": 450
}
```

### After Fix
```json
{
  "restaurant_id": "43944357-975b-4231-973b-3f9286f72995",
  "coupon_code": "WEEKEND15",
  "customer_phone": "9876543210",
  "cart_items": [...],
  "subtotal": 450
}
```

## Common Error Messages

| Error Message | Cause | Solution |
|--------------|-------|----------|
| "Invalid coupon code" | Coupon doesn't exist or is inactive | Check coupon code spelling and status |
| "Invalid offer for this restaurant" | Coupon belongs to different restaurant | Use correct restaurant's coupon |
| "This offer has expired" | Coupon end_date has passed | Create new coupon or extend date |
| "Minimum order value of ₹X required" | Cart total is below minimum | Add more items to cart |
| "You have already used this offer..." | User exceeded per_user_limit | User cannot use this coupon again |
| "This offer has reached its usage limit" | Total usage_limit reached | Coupon is exhausted |

## Database Schema Reference

### offers table
```sql
- id (uuid)
- restaurant_id (uuid) -- IMPORTANT: Links coupon to restaurant
- type ('coupon' | 'offer')
- code (text) -- Coupon code (case-insensitive)
- title (text)
- discount_type ('percentage' | 'fixed_amount' | 'bogo' | 'combo')
- discount_value (numeric)
- minimum_order_value (numeric)
- start_date (timestamp)
- end_date (timestamp)
- usage_limit (integer)
- per_user_limit (integer)
- current_usage (integer)
- status ('active' | 'inactive' | 'expired' | 'exhausted')
- applies_to ('order' | 'items')
```

## Next Steps

1. Test all coupon scenarios thoroughly
2. Monitor console logs for any validation errors
3. Consider adding a coupon usage history page for customers
4. Add admin analytics to track coupon performance
5. Consider adding coupon auto-expiry cron job

## Support

If coupons still aren't working:
1. Check browser console for error messages
2. Check server logs for validation errors
3. Verify coupon exists in database with correct restaurant_id
4. Verify coupon status is 'active'
5. Verify dates are correct (start_date < now < end_date)
