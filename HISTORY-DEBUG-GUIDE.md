# Inventory History Not Showing - Debug Guide

## Quick Test

1. Place another order with a portion size
2. Check the server logs for these messages:
   ```
   [INVENTORY] Failed to log to stock_logs: <error message>
   ```

## Possible Issues

### 1. stock_logs Table Doesn't Exist
Check in Supabase if the `stock_logs` table exists with these columns:
- `log_id` (UUID, primary key)
- `item_id` (UUID, foreign key to inventory_items)
- `restaurant_id` (UUID)
- `change_type` (TEXT: 'used', 'purchase', 'wastage', 'adjustment')
- `quantity_changed` (DECIMAL)
- `reason` (TEXT)
- `order_id` (UUID, nullable)
- `timestamp` (TIMESTAMP)

### 2. Check if Data is Being Written
Run this query in Supabase SQL Editor:
```sql
SELECT * FROM stock_logs 
WHERE restaurant_id = '43944357-975b-4231-973b-3f9286f72995'
ORDER BY timestamp DESC
LIMIT 10;
```

### 3. Check Date Range
The UI defaults to last 7 days. Make sure your test order is within that range.

### 4. Check API Response
Open browser DevTools → Network tab → Find the request to `/api/inventory/history`
Look at the response to see if:
- `history` array is empty
- `debug.total_records` shows any records
- `debug.errors` shows any error messages

## Create stock_logs Table (If Missing)

If the table doesn't exist, run this in Supabase SQL Editor:

```sql
CREATE TABLE IF NOT EXISTS stock_logs (
  log_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  item_id UUID NOT NULL REFERENCES inventory_items(item_id) ON DELETE CASCADE,
  restaurant_id UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  change_type TEXT NOT NULL CHECK (change_type IN ('used', 'purchase', 'wastage', 'adjustment')),
  quantity_changed DECIMAL(10,2) NOT NULL,
  reason TEXT,
  order_id UUID REFERENCES orders(id) ON DELETE SET NULL,
  timestamp TIMESTAMP DEFAULT NOW(),
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_stock_logs_restaurant ON stock_logs(restaurant_id);
CREATE INDEX IF NOT EXISTS idx_stock_logs_item ON stock_logs(item_id);
CREATE INDEX IF NOT EXISTS idx_stock_logs_timestamp ON stock_logs(timestamp);
CREATE INDEX IF NOT EXISTS idx_stock_logs_order ON stock_logs(order_id);
```

## After Creating Table

1. Place a new test order
2. Refresh the History tab
3. You should see the deduction entries

## Still Not Working?

Check the browser console and server logs for any error messages, then share them for further debugging.
