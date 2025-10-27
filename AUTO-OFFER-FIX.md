# Auto-Apply Offers Fix

## Problem

Automatic offers (type: 'offer' without a code) are not being applied automatically. The current system:

1. ✅ Fetches offers from the database
2. ✅ Shows them in "Available Offers" section
3. ❌ Only allows manual application via code
4. ❌ Doesn't auto-apply offers without codes
5. ❌ Doesn't check if cart qualifies for automatic offers

## Solution

We need to add logic to:
1. Check cart against all active offers (not just coupons)
2. Auto-apply the best qualifying offer
3. Show which offer was auto-applied
4. Allow users to see other available offers

## Implementation Steps

### Step 1: Add Auto-Apply Logic

Add a `useEffect` that runs when cart or subtotal changes:

```typescript
// Auto-apply best offer when cart changes
useEffect(() => {
  const autoApplyBestOffer = async () => {
    if (!restaurant?.id || cart.length === 0 || !customerInfo.phone || customerInfo.phone.length < 10) {
      return
    }

    // Don't auto-apply if user already has a coupon
    if (appliedCoupon) return

    // Find best qualifying offer
    const subtotal = getCartSubtotal()
    const qualifyingOffers = offers.filter(offer => {
      // Must be type 'offer' (not coupon)
      if (offer.type !== 'offer') return false
      
      // Must meet minimum order value
      if (subtotal < offer.minimum_order_value) return false
      
      // Must apply to order or have matching items
      if (offer.applies_to === 'items') {
        const offerItemIds = offer.applicable_items?.map(i => i.menu_item_id) || []
        const hasMatchingItems = cart.some(item => offerItemIds.includes(item.dish.id))
        if (!hasMatchingItems) return false
      }
      
      return true
    })

    if (qualifyingOffers.length === 0) return

    // Sort by discount amount (highest first)
    qualifyingOffers.sort((a, b) => {
      const discountA = a.discount_type === 'percentage' 
        ? (subtotal * a.discount_value) / 100 
        : a.discount_value
      const discountB = b.discount_type === 'percentage' 
        ? (subtotal * b.discount_value) / 100 
        : b.discount_value
      return discountB - discountA
    })

    // Auto-apply the best offer
    const bestOffer = qualifyingOffers[0]
    
    try {
      const response = await fetch('/api/offers/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          restaurant_id: restaurant.id,
          offer_id: bestOffer.id,
          customer_phone: customerInfo.phone,
          cart_items: cart.map(item => ({
            menu_item_id: item.dish.id,
            name: item.dish.name,
            price: item.dish.price,
            quantity: item.quantity,
            total: item.dish.price * item.quantity
          })),
          subtotal
        })
      })

      const result = await response.json()
      
      if (result.valid) {
        setAppliedCoupon({
          code: bestOffer.code || 'AUTO',
          type: bestOffer.discount_type === 'percentage' ? 'percentage' : 'fixed',
          value: bestOffer.discount_value,
          minOrder: bestOffer.minimum_order_value,
          description: bestOffer.title,
          offer_id: bestOffer.id,
          is_auto_applied: true
        })
      }
    } catch (error) {
      console.error('Failed to auto-apply offer:', error)
    }
  }

  autoApplyBestOffer()
}, [cart, customerInfo.phone, restaurant?.id, offers, appliedCoupon])
```

### Step 2: Update Offer Display

Show auto-applied offers differently:

```typescript
{appliedCoupon && (
  <div className={`flex justify-between text-sm px-2 py-1 rounded ${
    appliedCoupon.is_auto_applied 
      ? 'text-purple-600 bg-purple-50 border border-purple-200' 
      : 'text-green-600 bg-green-50'
  }`}>
    <span className="font-medium">
      {appliedCoupon.is_auto_applied ? '🎁 Auto-Applied: ' : 'Discount: '}
      {appliedCoupon.description || appliedCoupon.code}
    </span>
    <div className="flex items-center font-semibold">
      <span>-₹{getDiscountAmount().toFixed(2)}</span>
    </div>
  </div>
)}
```

### Step 3: Allow Manual Override

Let users remove auto-applied offers:

```typescript
{appliedCoupon?.is_auto_applied && (
  <button
    onClick={() => setAppliedCoupon(null)}
    className="text-xs text-purple-600 underline"
  >
    Remove auto-applied offer
  </button>
)}
```

## Quick Fix Script

Run this to add the auto-apply logic:

```bash
# The fix needs to be added to the menu page component
# Location: src/app/[restaurant]/menu/page.tsx
```

## Testing

1. Create an offer (not coupon) with:
   - Type: Offer
   - No code (leave blank)
   - Discount: 49%
   - Min Order: ₹200
   - Applies to: Entire Order

2. Add items to cart (total > ₹200)

3. Enter phone number

4. Expected: Offer auto-applies with purple badge "🎁 Auto-Applied: TAKE IT"

## Database Check

Verify your offer is set up correctly:

```sql
SELECT 
  id,
  type,
  code,
  title,
  discount_type,
  discount_value,
  minimum_order_value,
  status,
  applies_to
FROM offers
WHERE restaurant_id = '43944357-975b-4231-973b-3f9286f72995'
  AND type = 'offer';
```

Expected result:
- type: 'offer' (not 'coupon')
- code: NULL or empty
- status: 'active'
- discount_value: 49
- minimum_order_value: 200

## Why It's Not Working Now

1. **Offers are fetched** ✅
2. **Offers are displayed** ✅
3. **But no auto-apply logic exists** ❌
4. **Offers without codes can't be manually applied** ❌

The fix adds the missing auto-apply logic that checks cart eligibility and applies the best offer automatically.
