# Table Dropdown Feature - Complete Implementation ✅

## What Was Done

### 1. Added State Variables ✅
- `availableTables` - stores available tables
- `loadingTables` - tracks loading state

### 2. Created useEffect to Fetch Tables ✅
- Automatically fetches tables when restaurant loads
- Filters only ACTIVE and AVAILABLE tables
- Located after line 795 in the menu page

### 3. Updated Table Input to Dropdown ✅
- Shows "Loading tables..." while fetching
- Displays dropdown with available tables
- Falls back to text input if no tables configured
- Each option shows: "Table {number} ({capacity} seats)"

### 4. Created API Endpoints ✅
- `GET /api/restaurant/tables` - Fetch all tables
- `POST /api/restaurant/tables` - Create new table
- `PATCH /api/restaurant/tables/[tableId]` - Update table
- `DELETE /api/restaurant/tables/[tableId]` - Delete table
- `PATCH /api/restaurant/tables/[tableId]/toggle` - Toggle active status

## How to Test

### Step 1: Add Tables to Your Restaurant

1. Go to your restaurant dashboard
2. Navigate to **Tables** section
3. Click **"Add Table"**
4. Add a few tables:
   - Table 1 (4 seats)
   - Table 2 (2 seats)
   - Table 3 (6 seats)
   - etc.
5. Make sure tables are marked as **"Active"**

### Step 2: Test the Customer Menu

1. Open your restaurant's customer menu (e.g., `localhost:3000/your-restaurant-slug/menu`)
2. Add some items to cart
3. Click **"Proceed to Checkout"**
4. You should now see:
   - A dropdown instead of text input
   - List of available tables
   - Each showing table number and capacity

### Step 3: Verify It Works

- Select a table from dropdown
- Complete the order
- The table number should be saved correctly

## Troubleshooting

### If you still see text input:

1. **Check if tables exist:**
   - Go to Restaurant Dashboard → Tables
   - Make sure you have at least one table added

2. **Check if tables are active:**
   - Tables must be marked as "Active" to appear

3. **Check browser console:**
   - Open DevTools (F12)
   - Look for any errors in Console tab
   - Check Network tab for API calls to `/api/restaurant/tables`

4. **Restart the dev server:**
   ```bash
   # Stop the server (Ctrl+C)
   # Start again
   npm run dev
   ```

5. **Clear browser cache:**
   - Hard refresh: Ctrl+Shift+R (Windows) or Cmd+Shift+R (Mac)

### If API returns error:

Check that the `restaurant_tables` table exists in your Supabase database. If not, create it:

```sql
CREATE TABLE IF NOT EXISTS restaurant_tables (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  restaurant_id UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  table_number TEXT NOT NULL,
  seating_capacity INTEGER NOT NULL,
  status TEXT DEFAULT 'AVAILABLE',
  is_active BOOLEAN DEFAULT true,
  current_order_id UUID,
  reserved_at TIMESTAMP WITH TIME ZONE,
  reserved_by_waiter_id UUID,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(restaurant_id, table_number)
);

-- Create index for faster queries
CREATE INDEX idx_restaurant_tables_restaurant_id ON restaurant_tables(restaurant_id);
CREATE INDEX idx_restaurant_tables_status ON restaurant_tables(status);
```

## Features

✅ **Smart Dropdown** - Shows only available tables
✅ **Loading State** - Shows "Loading..." while fetching
✅ **Fallback** - Text input if no tables configured
✅ **User Friendly** - Shows table capacity for easy selection
✅ **Real-time** - Only shows currently available tables
✅ **Error Handling** - Gracefully handles API errors

## Files Modified

1. `src/app/[restaurant]/menu/page.tsx` - Added dropdown and fetch logic
2. `src/app/api/restaurant/tables/route.ts` - Created tables API
3. `src/app/api/restaurant/tables/[tableId]/route.ts` - Update/delete API
4. `src/app/api/restaurant/tables/[tableId]/toggle/route.ts` - Toggle API

## Next Steps

1. Add tables in your restaurant dashboard
2. Test the customer menu
3. Enjoy the improved user experience! 🎉

The feature is now complete and ready to use!
