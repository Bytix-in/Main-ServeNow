-- =============================================
-- MIGRATION SCRIPT: Old Inventory → Enhanced Multi-Portion System
-- =============================================
-- This script helps migrate from the old inventory system to the new one

-- Step 1: Create default portion sizes for all existing restaurants
DO $$
DECLARE
  restaurant_record RECORD;
BEGIN
  FOR restaurant_record IN SELECT id FROM restaurants
  LOOP
    -- Create default portions if they don't exist
    INSERT INTO portion_sizes (restaurant_id, label, multiplier, is_default, sort_order)
    VALUES 
      (restaurant_record.id, 'Small', 0.6, FALSE, 1),
      (restaurant_record.id, 'Medium', 1.0, TRUE, 2),
      (restaurant_record.id, 'Large', 1.4, FALSE, 3),
      (restaurant_record.id, 'XL', 1.8, FALSE, 4),
      (restaurant_record.id, 'Family', 3.0, FALSE, 5)
    ON CONFLICT (restaurant_id, label) DO NOTHING;
    
    RAISE NOTICE 'Created portions for restaurant: %', restaurant_record.id;
  END LOOP;
END $$;

-- Step 2: Migrate existing recipes to new structure
-- This assumes your old recipes table has: recipe_id, restaurant_id, dish_id, ingredient_id, quantity_required

DO $$
DECLARE
  old_recipe RECORD;
  new_recipe_base_id UUID;
  medium_portion_id UUID;
BEGIN
  -- For each unique dish in old recipes
  FOR old_recipe IN 
    SELECT DISTINCT restaurant_id, dish_id 
    FROM recipes 
    WHERE dish_id IS NOT NULL
  LOOP
    -- Get Medium portion ID for this restaurant
    SELECT id INTO medium_portion_id
    FROM portion_sizes
    WHERE restaurant_id = old_recipe.restaurant_id 
      AND label = 'Medium'
    LIMIT 1;
    
    -- Create recipe base (if not exists)
    INSERT INTO recipe_base (restaurant_id, dish_id, base_portion_size, servings)
    VALUES (old_recipe.restaurant_id, old_recipe.dish_id, medium_portion_id, 1)
    ON CONFLICT DO NOTHING
    RETURNING id INTO new_recipe_base_id;
    
    -- If recipe base already exists, get its ID
    IF new_recipe_base_id IS NULL THEN
      SELECT id INTO new_recipe_base_id
      FROM recipe_base
      WHERE restaurant_id = old_recipe.restaurant_id 
        AND dish_id = old_recipe.dish_id;
    END IF;
    
    -- Migrate ingredients for this recipe
    INSERT INTO recipe_base_ingredients (
      recipe_base_id, 
      ingredient_id, 
      quantity, 
      unit, 
      is_critical
    )
    SELECT 
      new_recipe_base_id,
      r.ingredient_id,
      r.quantity_required,
      COALESCE(ii.unit, 'unit'), -- Use inventory item unit or default to 'unit'
      TRUE -- Assume all ingredients are critical by default
    FROM recipes r
    LEFT JOIN inventory_items ii ON r.ingredient_id = ii.item_id
    WHERE r.restaurant_id = old_recipe.restaurant_id 
      AND r.dish_id = old_recipe.dish_id
    ON CONFLICT DO NOTHING;
    
    RAISE NOTICE 'Migrated recipe for dish: %', old_recipe.dish_id;
  END LOOP;
END $$;

-- Step 3: Set default scaling rules for common ingredient types
-- You can customize these based on your needs

-- Spices and seasonings: logarithmic scaling (don't double for double portion)
INSERT INTO ingredient_scaling_rules (restaurant_id, ingredient_id, scaling_type, notes)
SELECT DISTINCT 
  ii.restaurant_id,
  ii.item_id,
  'logarithmic',
  'Spices scale logarithmically - larger portions need relatively less'
FROM inventory_items ii
WHERE LOWER(ii.category) IN ('spices', 'seasonings', 'herbs')
  AND NOT EXISTS (
    SELECT 1 FROM ingredient_scaling_rules isr 
    WHERE isr.ingredient_id = ii.item_id
  );

-- Garnishes: fixed quantity (same amount regardless of portion)
INSERT INTO ingredient_scaling_rules (restaurant_id, ingredient_id, scaling_type, notes)
SELECT DISTINCT 
  ii.restaurant_id,
  ii.item_id,
  'fixed',
  'Garnish amount stays constant regardless of portion size'
FROM inventory_items ii
WHERE LOWER(ii.category) IN ('garnish', 'decoration')
  AND NOT EXISTS (
    SELECT 1 FROM ingredient_scaling_rules isr 
    WHERE isr.ingredient_id = ii.item_id
  );

-- Everything else: linear scaling (default)
INSERT INTO ingredient_scaling_rules (restaurant_id, ingredient_id, scaling_type, notes)
SELECT DISTINCT 
  ii.restaurant_id,
  ii.item_id,
  'linear',
  'Scales proportionally with portion size'
FROM inventory_items ii
WHERE NOT EXISTS (
  SELECT 1 FROM ingredient_scaling_rules isr 
  WHERE isr.ingredient_id = ii.item_id
);

-- Step 4: Create indexes for better performance (if not already created)
CREATE INDEX IF NOT EXISTS idx_recipe_base_restaurant_dish 
  ON recipe_base(restaurant_id, dish_id);

CREATE INDEX IF NOT EXISTS idx_recipe_base_ingredients_recipe_ingredient 
  ON recipe_base_ingredients(recipe_base_id, ingredient_id);

CREATE INDEX IF NOT EXISTS idx_portion_sizes_restaurant_label 
  ON portion_sizes(restaurant_id, label);

-- Step 5: Verify migration
DO $$
DECLARE
  old_recipe_count INTEGER;
  new_recipe_count INTEGER;
  portion_count INTEGER;
BEGIN
  -- Count old recipes
  SELECT COUNT(DISTINCT dish_id) INTO old_recipe_count
  FROM recipes;
  
  -- Count new recipe bases
  SELECT COUNT(*) INTO new_recipe_count
  FROM recipe_base;
  
  -- Count portion sizes
  SELECT COUNT(*) INTO portion_count
  FROM portion_sizes;
  
  RAISE NOTICE '=== MIGRATION SUMMARY ===';
  RAISE NOTICE 'Old recipes (unique dishes): %', old_recipe_count;
  RAISE NOTICE 'New recipe bases created: %', new_recipe_count;
  RAISE NOTICE 'Portion sizes created: %', portion_count;
  RAISE NOTICE '========================';
  
  IF new_recipe_count < old_recipe_count THEN
    RAISE WARNING 'Some recipes may not have been migrated. Please review.';
  END IF;
END $$;

-- =============================================
-- POST-MIGRATION CLEANUP (Optional - Run after verification)
-- =============================================

-- Uncomment these lines ONLY after verifying the new system works correctly

-- -- Rename old tables for backup
-- ALTER TABLE recipes RENAME TO recipes_old_backup;
-- ALTER TABLE stock_logs RENAME TO stock_logs_old_backup;

-- -- Or drop old tables if you're confident
-- -- DROP TABLE recipes;
-- -- DROP TABLE stock_logs;

-- =============================================
-- VERIFICATION QUERIES
-- =============================================

-- Check recipe migration
SELECT 
  rb.restaurant_id,
  mi.name as dish_name,
  COUNT(rbi.id) as ingredient_count,
  ps.label as base_portion
FROM recipe_base rb
JOIN menu_items mi ON rb.dish_id = mi.id
LEFT JOIN recipe_base_ingredients rbi ON rb.id = rbi.recipe_base_id
LEFT JOIN portion_sizes ps ON rb.base_portion_size = ps.id
GROUP BY rb.restaurant_id, mi.name, ps.label
ORDER BY rb.restaurant_id, mi.name;

-- Check portion sizes per restaurant
SELECT 
  r.name as restaurant_name,
  ps.label,
  ps.multiplier,
  ps.is_default
FROM portion_sizes ps
JOIN restaurants r ON ps.restaurant_id = r.id
ORDER BY r.name, ps.sort_order;

-- Check scaling rules
SELECT 
  ii.item_name,
  ii.category,
  isr.scaling_type,
  isr.notes
FROM ingredient_scaling_rules isr
JOIN inventory_items ii ON isr.ingredient_id = ii.item_id
ORDER BY isr.scaling_type, ii.category;
