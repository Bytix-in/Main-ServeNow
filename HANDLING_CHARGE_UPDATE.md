# Handling Charge Implementation - ₹5 per Order

## Overview
This update adds a fixed ₹5 handling charge to all orders in the ServeNow platform, similar to payment gateway charges. The handling charge is applied to both online and cash orders.

## Changes Made

### 1. Frontend Changes (Customer Menu)
**File:** `src/app/[restaurant]/menu/page.tsx`

- Added `getHandlingCharge()` function that returns ₹5
- Updated `getFinalTotal()` to include handling charge
- Updated `getFinalTotalWithDiscount()` to include handling charge for both online and cash payments
- Added handling charge display in cart modal and checkout sections
- Updated order placement logic to include handling charge in total calculations

### 2. Backend API Changes

**Files:** 
- `src/app/api/create-cash-order/route.ts`
- `src/app/api/create-payment/route.ts`

- Added ₹5 handling charge to all order totals before creating orders
- Updated Cashfree payment integration to use final total including handling charge
- Updated transaction records to reflect correct amounts

### 3. Database Schema Updates

**File:** `src/types/database.types.ts`

Added new columns to orders table:
- `handling_charge: number | null` - Stores the handling charge amount
- `subtotal: number | null` - Stores the order subtotal before charges
- `discount_amount: number | null` - Stores discount amount applied
- `discount_code: string | null` - Stores promo/coupon code used
- `offer_id: string | null` - References applied offers

**Migration File:** `database-migrations/add-handling-charge.sql`

SQL script to add new columns and update existing orders.

### 4. Invoice Generation Updates

**File:** `src/lib/dynamicInvoiceGenerator.ts`

- Updated `InvoiceData` interface to include `handling_charge`
- Modified invoice calculation logic to include handling charge
- Updated HTML invoice template to display handling charge line item
- Ensured backward compatibility with existing orders

### 5. Order Breakdown Display

The order breakdown now shows:
1. **Subtotal** - Sum of all menu items
2. **Discount** - Applied coupon/promo discount (if any)
3. **Handling Charge** - Fixed ₹5 charge
4. **Payment Gateway Charge** - 2% of subtotal (online orders only)
5. **Total Amount** - Final amount to be paid

## Database Migration

Run the following SQL script in your Supabase SQL Editor:

```sql
-- Add new columns to orders table
ALTER TABLE orders 
ADD COLUMN IF NOT EXISTS subtotal DECIMAL(10,2),
ADD COLUMN IF NOT EXISTS handling_charge DECIMAL(10,2) DEFAULT 5.00,
ADD COLUMN IF NOT EXISTS discount_amount DECIMAL(10,2) DEFAULT 0.00,
ADD COLUMN IF NOT EXISTS discount_code VARCHAR(50),
ADD COLUMN IF NOT EXISTS offer_id UUID REFERENCES offers(id);

-- Update existing orders to have handling charge
UPDATE orders 
SET handling_charge = 5.00 
WHERE handling_charge IS NULL;

-- Add indexes for better performance
CREATE INDEX IF NOT EXISTS idx_orders_discount_code ON orders(discount_code);
CREATE INDEX IF NOT EXISTS idx_orders_offer_id ON orders(offer_id);
```

## Impact on Existing Orders

- **New Orders:** Will automatically include ₹5 handling charge
- **Existing Orders:** Migration script adds ₹5 handling charge retroactively
- **Analytics:** Revenue calculations remain accurate as they use `total_amount`
- **Invoices:** Can be regenerated for existing orders with proper breakdown

## Testing Checklist

- [ ] Place a new dine-in order and verify ₹5 handling charge is added
- [ ] Place a new online order and verify both handling charge and gateway charge
- [ ] Test with discount codes to ensure handling charge is applied correctly
- [ ] Verify cash orders include handling charge but no gateway charge
- [ ] Check invoice generation includes handling charge line item
- [ ] Confirm restaurant dashboard shows correct revenue totals
- [ ] Test order breakdown display in cart and checkout

## Configuration

The handling charge is currently hardcoded as ₹5. To modify:

1. **Frontend:** Update `getHandlingCharge()` function in menu page
2. **Backend:** Update handling charge value in API routes
3. **Database:** Update default value in migration script

## Future Enhancements

- Make handling charge configurable per restaurant
- Add handling charge exemptions for certain order types
- Implement dynamic handling charges based on order value
- Add handling charge analytics and reporting

## Support

For any issues related to this implementation, check:

1. Database migration completed successfully
2. Frontend displays handling charge in order breakdown
3. Backend APIs include handling charge in calculations
4. Invoice generation shows handling charge line item