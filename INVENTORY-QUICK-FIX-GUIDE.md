# Quick Fix Guide - Inventory System

## What Was Fixed

The inventory system was failing because it was extracting the WRONG part of composite menu item IDs. 

**The Problem**: 
- Composite IDs have format: `dish_id_variant_id` (e.g., `98d5ea72-..._0f9e6f34-...`)
- Recipes are stored with the FIRST part (the actual `menu_items.id`)
- But the code was extracting the SECOND part, causing "recipe not found" errors

**The Fix**: Changed ID extraction from `split('_')[1]` to `split('_')[0]` in:

1. **getRecipeForPortion** - Now extracts correct dish ID from composite IDs
2. **checkOrderAvailability** - Now extracts correct dish ID before checking recipes
3. **deductInventoryForOrder** - Now uses correct dish ID with fallback to legacy
4. **listRecipeForMenuItem** - Now extracts correct dish ID for recipe lookups

## What You Need To Do Now

### Option 1: Quick Test (Recommended First)
Just try placing an order again. The system now has:
- Better error handling
- Automatic fallback to legacy recipes table
- Proper ID extraction

### Option 2: Full Migration (For Best Results)

If you want to use the enhanced portion-based inventory system:

1. **Run the migration script** in your Supabase SQL editor:
   ```bash
   # Copy contents of this file and run in Supabase:
   database-migrations/migrate-to-enhanced-inventory.sql
   ```

2. **Verify the migration** worked:
   - Check that `recipe_base` table has your recipes
   - Check that `portion_sizes` table has Small/Medium/Large/XL/Family
   - Check that `recipe_base_ingredients` has all ingredients

3. **Test an order** with different portion sizes

## Current Behavior

The system will now:
1. Try to find recipes in the new `recipe_base` tables
2. If not found, fall back to the old `recipes` table
3. Log warnings instead of crashing
4. Continue processing even if some recipes are missing

## Logs to Watch

When you place an order, look for these logs:
```
[INVENTORY] Processing item: <menu_item_id>, portion: <size>
[INVENTORY] Portion multiplier: <number>
[INVENTORY] Extracted dish ID: <uuid>
[INVENTORY] Found X ingredients in recipe
```

If you see:
- "No recipe_base found, trying legacy recipes table" - System is using old recipes
- "No recipe found for dish" - Recipe doesn't exist in either table
- "Low stock for X" - Ingredient shortage warning

## Need Help?

If orders still fail:
1. Check the server logs for the exact error
2. Verify recipes exist in either `recipes` or `recipe_base` table
3. Check that menu_item_id matches dish_id in your database
4. Ensure portion_sizes table has entries for your restaurant

## Files Changed
- `src/lib/enhanced-inventory-service.ts` - Fixed ID extraction (3 places: changed `[1]` to `[0]`)
- `src/lib/inventory-service.ts` - Fixed ID extraction in `listRecipeForMenuItem` (changed `[1]` to `[0]`)
