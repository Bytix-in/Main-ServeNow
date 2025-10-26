-- Enable Realtime for inventory tables
-- Run this in your Supabase SQL Editor

-- First, check what's already enabled
SELECT schemaname, tablename 
FROM pg_publication_tables 
WHERE pubname = 'supabase_realtime'
ORDER BY tablename;

-- Enable realtime for stock_logs table (inventory_items is already enabled)
DO $$ 
BEGIN
  -- Try to add stock_logs to realtime publication
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE stock_logs;
    RAISE NOTICE 'stock_logs added to realtime';
  EXCEPTION 
    WHEN duplicate_object THEN
      RAISE NOTICE 'stock_logs already in realtime';
  END;
END $$;

-- Verify both tables are enabled
SELECT schemaname, tablename 
FROM pg_publication_tables 
WHERE pubname = 'supabase_realtime'
AND tablename IN ('inventory_items', 'stock_logs')
ORDER BY tablename;
