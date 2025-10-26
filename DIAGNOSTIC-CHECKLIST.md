# 🔍 Enhanced Inventory Diagnostic Checklist

## Why History Still Shows Old Format

The enhanced inventory system requires **3 things** to work:

1. ✅ Database migrated (you did this)
2. ❓ Portions initialized for restaurant
3. ❓ Recipes created for dishes
4. ❓ Dishes have portions enabled

---

## 🔍 Step-by-Step Diagnosis

### Check 1: Are Portions Initialized?

**Run this query in Supabase:**
```sql
SELECT * FROM portion_sizes 
WHERE restaurant_id = 'YOUR_RESTAURANT_ID';
```

**Expected Result:**
- Should show 5 rows: Small, Medium, Large, XL, Family
- If **empty** → Need to run `/api/inventory/setup`

**Fix:**
```bash
curl -X POST http://localhost:3000/api/inventory/setup \
  -H "Content-Type: application/json" \
  -d '{
    "restaurant_id": "YOUR_RESTAURANT_ID"
  }'
```

---

### Check 2: Do Dishes Have Recipes?

**Run this query in Supabase:**
```sql
SELECT 
  rb.id,
  rb.dish_id,
  mi.name as dish_name,
  rb.base_portion_size,
  COUNT(ri.id) as ingredient_count
FROM recipe_bases rb
LEFT JOIN menu_items mi ON mi.id = rb.dish_id
LEFT JOIN recipe_ingredients ri ON ri.recipe_base_id = rb.id
WHERE rb.restaurant_id = 'YOUR_RESTAURANT_ID'
GROUP BY rb.id, rb.dish_id, mi.name, rb.base_portion_size;
```

**Expected Result:**
- Should show recipes for your dishes
- Each recipe should have ingredients
- If **empty** → Need to create recipes

**Fix:**
```bash
# For each dish, create a recipe
curl -X POST http://localhost:3000/api/inventory/recipes \
  -H "Content-Type: application/json" \
  -d '{
    "restaurant_id": "YOUR_RESTAURANT_ID",
    "dish_id": "DISH_ID",
    "base_portion_label": "Medium",
    "ingredients": [
      {
        "ingredient_id": "INGREDIENT_ID",
        "quantity": 200,
        "unit": "g",
        "is_critical": true
      }
    ]
  }'
```

---

### Check 3: Do Dishes Have Portions Enabled?

**Run this query in Supabase:**
```sql
SELECT 
  id,
  name,
  has_quantity_options,
  quantity_options
FROM menu_items
WHERE restaurant_id = 'YOUR_RESTAURANT_ID'
AND has_quantity_options = true;
```

**Expected Result:**
- Should show dishes with `has_quantity_options = true`
- Should have `quantity_options` array with portions
- If **empty** → Need to enable portions on dishes

**Fix:**
1. Go to Restaurant Dashboard → Dish Management
2. Edit a dish
3. Check "This dish has multiple quantity options"
4. Select portions from dropdown
5. Set prices
6. Save

---

### Check 4: Are Orders Including Portion Info?

**Check the last order in database:**
```sql
SELECT 
  id,
  unique_order_id,
  items
FROM orders
WHERE restaurant_id = 'YOUR_RESTAURANT_ID'
ORDER BY created_at DESC
LIMIT 1;
```

**Look at the `items` field:**

**❌ Old Format (not working):**
```json
[
  {
    "dish_id": "123",
    "quantity": 2,
    "price": 199
  }
]
```

**✅ New Format (working):**
```json
[
  {
    "dish_id": "123",
    "menu_item_id": "123",
    "quantity": 2,
    "price": 279,
    "selected_option": {
      "label": "Large",
      "price": 279
    }
  }
]
```

If `selected_option` is **missing** → Orders not including portion info

---

## 🎯 Quick Test

### Test 1: Check if Portions Exist

```bash
curl "http://localhost:3000/api/inventory/portions?restaurant_id=YOUR_RESTAURANT_ID"
```

**Expected:**
```json
{
  "success": true,
  "data": [
    {"label": "Small", "multiplier": 0.6},
    {"label": "Medium", "multiplier": 1.0},
    ...
  ]
}
```

**If empty:** Run setup endpoint first

---

### Test 2: Check if Recipe Exists

```bash
curl "http://localhost:3000/api/inventory/recipes?dish_id=YOUR_DISH_ID"
```

**Expected:**
```json
{
  "success": true,
  "data": {
    "recipe": {...},
    "ingredients": [...]
  }
}
```

**If not found:** Create recipe for that dish

---

### Test 3: Place Test Order

1. Go to customer menu
2. Select a dish
3. **Check:** Do you see portion options (Small, Medium, Large)?
   - **YES** → Portions enabled ✅
   - **NO** → Need to enable portions on dish ❌

4. Select a portion
5. Add to cart
6. Place order
7. Check inventory history

---

## 🔧 Most Common Issue

**Problem:** Dishes don't have recipes yet

**Solution:**
1. Find your ingredient IDs:
```sql
SELECT id, name FROM inventory_items 
WHERE restaurant_id = 'YOUR_RESTAURANT_ID';
```

2. Find your dish IDs:
```sql
SELECT id, name FROM menu_items 
WHERE restaurant_id = 'YOUR_RESTAURANT_ID';
```

3. Create recipe linking dish to ingredients:
```bash
curl -X POST http://localhost:3000/api/inventory/recipes \
  -H "Content-Type: application/json" \
  -d '{
    "restaurant_id": "YOUR_RESTAURANT_ID",
    "dish_id": "biryani-dish-id",
    "base_portion_label": "Medium",
    "ingredients": [
      {
        "ingredient_id": "chicken-ingredient-id",
        "quantity": 200,
        "unit": "g",
        "is_critical": true
      },
      {
        "ingredient_id": "rice-ingredient-id",
        "quantity": 150,
        "unit": "g",
        "is_critical": true
      }
    ]
  }'
```

---

## 📊 Debug Console Logs

Add this to check what's happening:

**In browser console when placing order:**
```javascript
// Should see:
"Using enhanced inventory service (portions detected)"
// OR
"Using legacy inventory service (no portions)"
```

**In server logs:**
```bash
# Check if portions detected
grep "hasPortions" logs.txt

# Check if enhanced service called
grep "enhancedInventoryService" logs.txt
```

---

## ✅ Success Indicators

You'll know it's working when:

1. ✅ Portions API returns data
2. ✅ Recipes API returns data for dishes
3. ✅ Customer menu shows portion options
4. ✅ Orders include `selected_option` field
5. ✅ Inventory history shows: "Chicken: -280g (Large)"
6. ✅ Console logs show: "Using enhanced inventory service"

---

## 🆘 Still Not Working?

**Share these details:**
1. Result of portions API call
2. Result of recipes API call
3. Screenshot of dish with portions enabled
4. Sample order JSON from database
5. Inventory history screenshot

---

**Most likely issue:** No recipes created yet for dishes!

Create recipes first, then test again.
