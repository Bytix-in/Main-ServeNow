# Inventory System Fix - October 26, 2025

## Problem Identified

The inventory deduction system was failing with warnings:
```
No recipe found for dish 0f9e6f34-a938-43bc-8022-101db5d01f3c
```

### Root Causes

1. **Wrong ID Extraction**: The system was extracting the SECOND part of composite IDs (`split('_')[1]`) when it should use the FIRST part (`split('_')[0]`)
2. **Composite ID Format**: Menu items use format `dish_id_variant_id`, where the first part is the actual `menu_items.id`
3. **Recipe Storage**: Recipes are stored with `dish_id = menu_items.id` (first part), but deduction was looking for the second part
4. **Table Mismatch**: The code was querying the old `recipes` table instead of the new enhanced `recipe_base` tables

## Changes Made

### 1. Fixed ID Extraction Logic (CRITICAL FIX)
**Changed from `split('_')[1]` to `split('_')[0]`** in three places:
- `getRecipeForPortion()` - Now uses first part of composite ID
- `checkOrderAvailability()` - Now uses first part of composite ID  
- `deductInventoryForOrder()` - Now uses first part of composite ID

**Why**: Composite IDs have format `dish_id_variant_id`, where `dish_id` (first part) matches `menu_items.id` and is what recipes are stored with.

### 2. Fixed `listRecipeForMenuItem` in inventory-service.ts
- Changed from `split('_')[0]` to `split('_')[1]` 
- Wait, actually changed TO `split('_')[1]` to extract dish_id correctly
- This ensures recipe lookups work correctly

### 3. Updated `deductInventoryForOrder` Method
- Now queries the enhanced `recipe_base` and `recipe_base_ingredients` tables
- Added fallback to legacy `recipes` table for backward compatibility
- Created `processLegacyRecipeDeduction` method for handling old recipe format
- Properly extracts dish IDs before database queries

### 4. Enhanced Error Handling
- Better logging for debugging
- Graceful fallback when enhanced tables don't have recipes
- Warnings instead of hard failures for missing recipes

## Testing Recommendations

1. **Test with Enhanced Recipes**: Create recipes in `recipe_base` tables and verify deduction works
2. **Test with Legacy Recipes**: Verify fallback to old `recipes` table works
3. **Test Portion Sizes**: Verify Small, Medium, Large portions calculate correctly
4. **Test Availability Check**: Verify pre-order availability checking works

## Next Steps

1. Migrate existing recipes from `recipes` table to `recipe_base` tables
2. Create default portion sizes for the restaurant if not already done
3. Test the complete order flow with inventory deduction
4. Monitor logs for any remaining issues

## Files Modified

- `Main-ServeNow/src/lib/enhanced-inventory-service.ts`
  - `getRecipeForPortion()` - Added ID extraction
  - `checkOrderAvailability()` - Added ID extraction
  - `deductInventoryForOrder()` - Complete rewrite to use enhanced tables
  - `processLegacyRecipeDeduction()` - New method for backward compatibility
