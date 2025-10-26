-- Add missing order_id column to stock_logs table
-- This column is needed to track which order caused the inventory deduction

ALTER TABLE stock_logs 
ADD COLUMN IF NOT EXISTS order_id UUID REFERENCES orders(id) ON DELETE SET NULL;

-- Add index for better query performance
CREATE INDEX IF NOT EXISTS idx_stock_logs_order ON stock_logs(order_id);

-- Verify the column was added
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_name = 'stock_logs'
ORDER BY ordinal_position;
