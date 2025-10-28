-- Migration: Cashfree to Razorpay Payment Gateway
-- This script migrates the payment_settings table from Cashfree to Razorpay

-- Step 1: Add new Razorpay columns to payment_settings table
ALTER TABLE payment_settings 
ADD COLUMN IF NOT EXISTS razorpay_test_key_id VARCHAR(255),
ADD COLUMN IF NOT EXISTS razorpay_test_key_secret_encrypted TEXT,
ADD COLUMN IF NOT EXISTS razorpay_live_key_id VARCHAR(255),
ADD COLUMN IF NOT EXISTS razorpay_live_key_secret_encrypted TEXT,
ADD COLUMN IF NOT EXISTS payment_mode VARCHAR(10) DEFAULT 'test',
ADD COLUMN IF NOT EXISTS payment_gateway VARCHAR(50) DEFAULT 'razorpay';

-- Step 2: Update existing records to use Razorpay as default gateway
UPDATE payment_settings 
SET payment_gateway = 'razorpay' 
WHERE payment_gateway IS NULL;

-- Step 3: Rename old Cashfree columns (keep for backward compatibility during transition)
-- We'll keep both columns temporarily to allow gradual migration
-- ALTER TABLE payment_settings RENAME COLUMN cashfree_client_id TO legacy_cashfree_client_id;
-- ALTER TABLE payment_settings RENAME COLUMN cashfree_client_secret_encrypted TO legacy_cashfree_client_secret_encrypted;
-- ALTER TABLE payment_settings RENAME COLUMN cashfree_environment TO legacy_cashfree_environment;

-- Step 4: Add comment to table
COMMENT ON TABLE payment_settings IS 'Payment gateway settings - Now supports Razorpay (primary) and legacy Cashfree';

-- Step 5: Update transactions table to support multiple gateways
ALTER TABLE transactions 
ALTER COLUMN payment_gateway TYPE VARCHAR(50);

-- Add index for faster gateway lookups
CREATE INDEX IF NOT EXISTS idx_transactions_payment_gateway ON transactions(payment_gateway);
CREATE INDEX IF NOT EXISTS idx_payment_settings_gateway ON payment_settings(payment_gateway);

-- Step 6: Create a view for active payment settings
CREATE OR REPLACE VIEW active_payment_settings AS
SELECT 
    id,
    restaurant_id,
    razorpay_key_id,
    payment_gateway,
    is_payment_enabled,
    created_at,
    updated_at
FROM payment_settings
WHERE is_payment_enabled = true;

-- Migration Notes:
-- 1. Old Cashfree columns are kept for backward compatibility
-- 2. New Razorpay columns are added
-- 3. payment_gateway column indicates which gateway is active
-- 4. Restaurants can migrate gradually by updating their settings
-- 5. Both gateways can coexist during transition period

-- To complete migration for a specific restaurant:
-- UPDATE payment_settings 
-- SET razorpay_key_id = 'your_key_id',
--     razorpay_key_secret_encrypted = 'encrypted_secret',
--     payment_gateway = 'razorpay'
-- WHERE restaurant_id = 'your_restaurant_id';
