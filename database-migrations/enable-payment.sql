-- Enable payment for the restaurant
UPDATE payment_settings
SET is_payment_enabled = true
WHERE restaurant_id = '43944357-975b-4231-973b-3f9286f72995';

-- Verify the update
SELECT 
  restaurant_id,
  payment_gateway,
  payment_mode,
  is_payment_enabled,
  razorpay_test_key_id
FROM payment_settings
WHERE restaurant_id = '43944357-975b-4231-973b-3f9286f72995';
