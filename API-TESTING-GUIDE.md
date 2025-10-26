# 🧪 API Testing Guide - Enhanced Inventory System

## Quick Test Commands

### 1. Setup Restaurant Inventory System

```bash
curl -X POST http://localhost:3000/api/inventory/setup \
  -H "Content-Type: application/json" \
  -d '{
    "restaurant_id": "test-restaurant-123"
  }'
```

**Expected Response:**
```json
{
  "success": true,
  "data": {
    "restaurant_id": "test-restaurant-123",
    "portions_created": 5,
    "portions": [...]
  },
  "message": "Inventory system initialized with 5 portions"
}
```

---

### 2. Get All Portions

```bash
curl -X GET "http://localhost:3000/api/inventory/portions?restaurant_id=test-restaurant-123"
```

---

### 3. Create a Recipe

```bash
curl -X POST http://localhost:3000/api/inventory/recipes \
  -H "Content-Type: application/json" \
  -d '{
    "restaurant_id": "test-restaurant-123",
    "dish_id": "biryani-001",
    "base_portion_label": "Medium",
    "servings": 1,
    "notes": "Chicken Biryani Recipe",
    "ingredients": [
      {
        "ingredient_id": "chicken-001",
        "quantity": 200,
        "unit": "g",
        "is_critical": true
      },
      {
        "ingredient_id": "rice-001",
        "quantity": 150,
        "unit": "g",
        "is_critical": true
      },
      {
        "ingredient_id": "spices-001",
        "quantity": 10,
        "unit": "g",
        "is_critical": false
      }
    ]
  }'
```

---

### 4. Check Availability

```bash
curl -X POST http://localhost:3000/api/inventory/check-availability \
  -H "Content-Type: application/json" \
  -d '{
    "restaurant_id": "test-restaurant-123",
    "items": [
      {
        "menu_item_id": "biryani-001",
        "quantity": 2,
        "selected_option": {
          "label": "Large"
        }
      }
    ]
  }'
```

---

### 5. Deduct Inventory

```bash
curl -X POST http://localhost:3000/api/inventory/deduct \
  -H "Content-Type: application/json" \
  -d '{
    "order_id": "order-001",
    "restaurant_id": "test-restaurant-123",
    "items": [
      {
        "menu_item_id": "biryani-001",
        "quantity": 2,
        "selected_option": {
          "label": "Large",
          "price": 299
        }
      }
    ]
  }'
```

---

### 6. Get Analytics

```bash
# Popular Portions
curl -X GET "http://localhost:3000/api/inventory/analytics?type=popular-portions&restaurant_id=test-restaurant-123&start_date=2024-01-01&end_date=2024-12-31"

# Order Deduction History
curl -X GET "http://localhost:3000/api/inventory/analytics?type=deduction-history&order_id=order-001"
```

---

### 7. Set Scaling Rule

```bash
curl -X POST http://localhost:3000/api/inventory/scaling-rules \
  -H "Content-Type: application/json" \
  -d '{
    "restaurant_id": "test-restaurant-123",
    "ingredient_id": "spices-001",
    "scaling_type": "logarithmic",
    "min_quantity": 5,
    "max_quantity": 25,
    "notes": "Spices scale logarithmically"
  }'
```

---

## 🎯 Test Scenarios

### Scenario 1: Happy Path - Complete Order Flow

```javascript
// Step 1: Setup
const setup = await fetch('/api/inventory/setup', {
  method: 'POST',
  body: JSON.stringify({ restaurant_id: 'test-123' })
})

// Step 2: Create Recipe
const recipe = await fetch('/api/inventory/recipes', {
  method: 'POST',
  body: JSON.stringify({
    restaurant_id: 'test-123',
    dish_id: 'dish-001',
    base_portion_label: 'Medium',
    ingredients: [
      { ingredient_id: 'ing-001', quantity: 100, unit: 'g', is_critical: true }
    ]
  })
})

// Step 3: Check Availability
const check = await fetch('/api/inventory/check-availability', {
  method: 'POST',
  body: JSON.stringify({
    restaurant_id: 'test-123',
    items: [
      { menu_item_id: 'dish-001', quantity: 1, selected_option: { label: 'Medium' } }
    ]
  })
})

// Step 4: Deduct Inventory
const deduct = await fetch('/api/inventory/deduct', {
  method: 'POST',
  body: JSON.stringify({
    order_id: 'order-001',
    restaurant_id: 'test-123',
    items: [
      { menu_item_id: 'dish-001', quantity: 1, selected_option: { label: 'Medium', price: 199 } }
    ]
  })
})
```

### Scenario 2: Insufficient Stock

```javascript
// Attempt to order more than available
const result = await fetch('/api/inventory/deduct', {
  method: 'POST',
  body: JSON.stringify({
    order_id: 'order-002',
    restaurant_id: 'test-123',
    items: [
      { menu_item_id: 'dish-001', quantity: 100, selected_option: { label: 'Large' } }
    ]
  })
})

// Expected: success: false, with error details
```

### Scenario 3: Multiple Portions

```javascript
// Order with different portion sizes
const result = await fetch('/api/inventory/deduct', {
  method: 'POST',
  body: JSON.stringify({
    order_id: 'order-003',
    restaurant_id: 'test-123',
    items: [
      { menu_item_id: 'dish-001', quantity: 2, selected_option: { label: 'Small' } },
      { menu_item_id: 'dish-001', quantity: 1, selected_option: { label: 'Large' } },
      { menu_item_id: 'dish-002', quantity: 3, selected_option: { label: 'Medium' } }
    ]
  })
})
```

---

## 🔍 Validation Tests

### Test Invalid Inputs

```bash
# Missing restaurant_id
curl -X POST http://localhost:3000/api/inventory/setup \
  -H "Content-Type: application/json" \
  -d '{}'

# Expected: 400 Bad Request

# Invalid multiplier
curl -X POST http://localhost:3000/api/inventory/portions \
  -H "Content-Type: application/json" \
  -d '{
    "restaurant_id": "test-123",
    "label": "Test",
    "multiplier": -1
  }'

# Expected: 400 Bad Request with error code INVALID_MULTIPLIER
```

---

## 📊 Performance Tests

### Load Test - Multiple Concurrent Orders

```javascript
// Simulate 100 concurrent orders
const promises = []
for (let i = 0; i < 100; i++) {
  promises.push(
    fetch('/api/inventory/deduct', {
      method: 'POST',
      body: JSON.stringify({
        order_id: `order-${i}`,
        restaurant_id: 'test-123',
        items: [
          { menu_item_id: 'dish-001', quantity: 1, selected_option: { label: 'Medium' } }
        ]
      })
    })
  )
}

const results = await Promise.all(promises)
console.log('Success rate:', results.filter(r => r.ok).length / 100)
```

---

## 🐛 Debugging Tips

1. **Check Database Connection**
   ```bash
   # Verify Supabase connection in .env.local
   ```

2. **Enable Detailed Logging**
   ```javascript
   // Add to route handlers
   console.log('Request body:', JSON.stringify(body, null, 2))
   ```

3. **Test Database Queries Directly**
   ```sql
   -- Check if portions exist
   SELECT * FROM portion_sizes WHERE restaurant_id = 'test-123';
   
   -- Check recipes
   SELECT * FROM recipe_bases WHERE dish_id = 'dish-001';
   ```

---

## ✅ Checklist Before Production

- [ ] All database migrations applied
- [ ] Environment variables configured
- [ ] Authentication middleware added
- [ ] Rate limiting implemented
- [ ] Error logging configured
- [ ] All test scenarios pass
- [ ] Load testing completed
- [ ] Documentation reviewed

---

**Happy Testing! 🎉**
