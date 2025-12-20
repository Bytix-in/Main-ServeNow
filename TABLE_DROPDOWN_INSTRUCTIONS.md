# Table Dropdown Implementation Instructions

## Changes Made

### 1. Added State Variables (Already Done)
Added these state variables near the top of the component:
```typescript
// Available tables state
const [availableTables, setAvailableTables] = useState<Array<{id: string, table_number: string, seating_capacity: number}>>([])
const [loadingTables, setLoadingTables] = useState(false)
```

### 2. Updated Table Number Input (Already Done)
Replaced the text input with a dropdown that shows available tables.

### 3. Need to Add: useEffect to Fetch Tables

Add this useEffect hook after the restaurant data is fetched (around line 790):

```typescript
// Fetch available tables when restaurant is loaded
useEffect(() => {
  const fetchAvailableTables = async () => {
    if (!restaurant?.id) return

    try {
      setLoadingTables(true)
      const response = await fetch(`/api/restaurant/tables?restaurant_id=${restaurant.id}`)
      const data = await response.json()

      if (data.success && data.tables) {
        // Filter only active and available tables
        const activeTables = data.tables.filter((table: any) => 
          table.is_active && table.status === 'AVAILABLE'
        )
        setAvailableTables(activeTables)
      }
    } catch (error) {
      console.error('Error fetching tables:', error)
    } finally {
      setLoadingTables(false)
    }
  }

  fetchAvailableTables()
}, [restaurant?.id])
```

## How It Works

1. When the restaurant page loads, it fetches the restaurant data
2. Once restaurant data is available, the useEffect triggers and fetches available tables
3. The table dropdown shows:
   - "Loading tables..." while fetching
   - A dropdown with available tables if tables exist
   - A text input as fallback if no tables are configured
4. Each table option shows: "Table {number} ({capacity} seats)"
5. Only ACTIVE and AVAILABLE tables are shown to customers

## Benefits

- Customers can easily select from available tables
- Reduces errors from manual entry
- Shows table capacity to help customers choose
- Falls back to manual entry if restaurant hasn't configured tables
- Real-time availability (only shows available tables)

## Testing

1. Go to Restaurant Dashboard → Tables
2. Add some tables (e.g., Table 1, Table 2, etc.)
3. Make sure tables are marked as "Active" and "Available"
4. Go to the customer menu page
5. Add items to cart and proceed to checkout
6. You should see a dropdown with your tables instead of a text input

## File Modified

- `Main-ServeNow/src/app/[restaurant]/menu/page.tsx`
