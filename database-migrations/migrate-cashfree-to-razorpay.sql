-- Migration: Cashfree to Razorpay Payment Gateway
-- This script migrates the payment_settings table from Cashfree to Razorpay

-- Step 1: Add new Razorpay columns
ALTER TABLE payment_settings 
ADD COLUMN IF NOT EXISTS razorpay_key_id VARCHAR(255),
ADD COLUMN IF NOT EXISTS razorpay_key_secret_encrypted TEXT,
ADD COLUMN IF NOT EXISTS payment_gateway VARCHAR(50) DEFAULT 'razorpay';

-- Step 2: Rename old Cashfree columns (keep for backward compatibility during migration)
ALTER TABLE payment_settings 
RENAME COLUMN cashfree_client_id TO cashfree_client_id_old;

ALTER TABLE payment_settings 
RENAME COLUMN cashfree_client_secret_encrypted TO cashfree_client_secret_encrypted_old;

ALTER TABLE payment_settings 
RENAME COLUMN cashfree_environment TO cashfree_environment_old;

-- Step 3: Update payment_gateway column for existing records
UPDATE payment_settings 
SET payment_gateway = 'razorpay' 
WHERE payment_gateway IS NULL;

-- Step 4: Add index for faster lookups
CREATE INDEX IF NOT EXISTS idx_payment_settings_restaurant_id ON payment_settings(restaurant_id);
CREATE INDEX IF NOT EXISTS idx_payment_settings_gateway ON payment_settings(payment_gateway);

-- Step 5: Update transactions table to support Razorpay
ALTER TABLE transactions 
ADD COLUMN IF NOT EXISTS razorpay_payment_id VARCHAR(255),
ADD COLUMN IF NOT EXISTS razorpay_order_id VARCHAR(255),
ADD COLUMN IF NOT EXISTS razorpay_signature VARCHAR(500);

-- Step 6: Add comments for documentation
COMMENT ON COLUMN payment_settings.razorpay_key_id IS 'Razorpay Key ID (public key)';
COMMENT ON COLUMN payment_settings.razorpay_key_secret_encrypted IS 'Encrypted Razorpay Key Secret';
COMMENT ON COLUMN payment_settings.payment_gateway IS 'Payment gateway type: razorpay, cashfree (legacy)';
COMMENT ON COLUMN transactions.razorpay_payment_id IS 'Razorpay payment ID (pay_xxx)';
COMMENT ON COLUMN transactions.razorpay_order_id IS 'Razorpay order ID (order_xxx)';
COMMENT ON COLUMN transactions.razorpay_signature IS 'Razorpay payment signature for verification';

-- Step 7: Create a view for active payment settings
CREATE OR REPLACE VIEW active_payment_settings AS
SELECT 
  id,
  restaurant_id,
  razorpay_key_id,
  payment_gateway,
  is_payment_enabled,
  cash_payment_enabled,
  created_at,
  updated_at
FROM payment_settings
WHERE is_payment_enabled = true;

-- Migration complete!
-- Note: Old Cashfree columns are preserved as *_old for data recovery if needed
-- You can drop them after confirming the migration is successful:
-- ALTER TABLE payment_settings DROP COLUMN IF EXISTS cashfree_client_id_old;
-- ALTER TABLE payment_settings DROP COLUMN IF EXISTS cashfree_client_secret_encrypted_old;
-- ALTER TABLE payment_settings DROP COLUMN IF EXISTS cashfree_environment_old;
