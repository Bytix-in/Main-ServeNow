-- Migration: Add handling charge and order breakdown columns to orders table
-- Date: 2024-01-20
-- Description: Adds handling_charge, subtotal, discount_amount, discount_code, and offer_id columns to support detailed order breakdown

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

-- Add comment to document the handling charge
COMMENT ON COLUMN orders.handling_charge IS 'Fixed handling charge of ₹5 applied to all orders';
COMMENT ON COLUMN orders.subtotal IS 'Order subtotal before charges and discounts';
COMMENT ON COLUMN orders.discount_amount IS 'Total discount amount applied to the order';
COMMENT ON COLUMN orders.discount_code IS 'Promo/coupon code used for discount';
COMMENT ON COLUMN orders.offer_id IS 'Reference to the offer/promotion applied';

-- Create index for better query performance
CREATE INDEX IF NOT EXISTS idx_orders_discount_code ON orders(discount_code);
CREATE INDEX IF NOT EXISTS idx_orders_offer_id ON orders(offer_id);