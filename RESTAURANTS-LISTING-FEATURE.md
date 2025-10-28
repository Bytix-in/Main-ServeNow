# Restaurants Listing Feature

## Overview
A new public-facing page that displays all active restaurants in the system, allowing users to browse and directly access restaurant menus.

## Files Created

### 1. API Route: `/api/restaurants`
**File:** `src/app/api/restaurants/route.ts`

**Endpoint:** `GET /api/restaurants`

**Features:**
- Fetches all active restaurants from the database
- Filters by `restaurant_is_active = true`
- Returns restaurant details including name, slug, address, cuisine tags, and ordering status
- Sorted alphabetically by name

**Response Format:**
```json
{
  "restaurants": [
    {
      "id": "uuid",
      "name": "Restaurant Name",
      "slug": "restaurant-slug",
      "address": "123 Main St",
      "cuisine_tags": "[\"Italian\", \"Pizza\"]",
      "seating_capacity": 50,
      "restaurant_is_active": true,
      "online_ordering_enabled": true
    }
  ]
}
```

### 2. Public Page: `/restaurants`
**File:** `src/app/restaurants/page.tsx`

**Features:**
- Displays all active restaurants in a responsive grid layout
- Search functionality (by name, address, or cuisine)
- Shows restaurant details:
  - Name
  - Address
  - Cuisine tags
  - Seating capacity
  - Online ordering status
- Click on any restaurant card to view its menu
- Direct "View Menu" button for each restaurant
- Smooth animations and hover effects
- Responsive design (mobile, tablet, desktop)

## Usage

### For Users
1. Navigate to `/restaurants` in your browser
2. Browse all available restaurants
3. Use the search bar to filter by name, location, or cuisine
4. Click on any restaurant card or "View Menu" button to access the menu
5. You'll be redirected to `/{restaurant-slug}/menu`

### For Developers
```typescript
// Fetch all restaurants
const response = await fetch('/api/restaurants')
const data = await response.json()
console.log(data.restaurants)
```

## Design Features
- Dark theme with gradient background
- Glass-morphism effects
- Smooth animations using Framer Motion
- Hover effects with color transitions
- Responsive grid layout
- Search with real-time filtering
- Loading states
- Empty states for no results

## Navigation
- Home button in header to return to main page
- Each restaurant card is clickable
- Direct menu access via button
- **NEW:** "All Restaurants" button added to menu page header for easy navigation back to restaurant listing

## Future Enhancements
- Add restaurant images/logos
- Filter by cuisine type
- Sort options (name, rating, distance)
- Restaurant ratings and reviews
- Opening hours display
- Distance calculation (if user location available)
- Favorite restaurants feature
