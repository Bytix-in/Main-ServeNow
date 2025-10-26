# 🚀 Enhanced Inventory System - Complete API Documentation

## Base URL
```
/api/inventory/
```

---

## 📋 API Endpoints Overview

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/portions` | GET, POST, DELETE | Manage portion sizes |
| `/recipes` | GET, POST, PUT, DELETE | Manage recipes |
| `/deduct` | POST | Deduct inventory for orders |
| `/check-availability` | POST | Check item availability |
| `/scaling-rules` | GET, POST | Manage ingredient scaling |
| `/analytics` | GET | Get analytics data |
| `/setup` | POST | Initialize system |

---

## 🔧 Complete Workflow Example

```javascript
// 1. Initialize system for new restaurant
const setupResponse = await fetch('/api/inventory/setup', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    restaurant_id: 'restaurant-123'
  })
})

// 2. Create a recipe
const recipeResponse = await fetch('/api/inventory/recipes', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    restaurant_id: 'restaurant-123',
    dish_id: 'biryani-dish',
    base_portion_label: 'Medium',
    ingredients: [
      {
        ingredient_id: 'chicken-ingredient',
        quantity: 200,
        unit: 'g',
        is_critical: true
      }
    ]
  })
})

// 3. Check availability before order
const availabilityResponse = await fetch('/api/inventory/check-availability', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    restaurant_id: 'restaurant-123',
    items: [
      {
        menu_item_id: 'biryani-dish',
        quantity: 2,
        selected_option: { label: 'Large' }
      }
    ]
  })
})

// 4. Deduct inventory after order confirmation
const deductResponse = await fetch('/api/inventory/deduct', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    order_id: 'order-123',
    restaurant_id: 'restaurant-123',
    items: [
      {
        menu_item_id: 'biryani-dish',
        quantity: 2,
        selected_option: { label: 'Large', price: 299 }
      }
    ]
  })
})
```

---

**Last Updated**: October 2025  
**API Version**: 1.0  
**Status**: Production Ready ✅
