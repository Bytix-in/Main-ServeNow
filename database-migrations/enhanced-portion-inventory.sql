-- =============================================
-- ENHANCED MULTI-PORTION INVENTORY SYSTEM
-- =============================================
-- This migration adds support for flexible portion-based inventory management

-- 1. Portion Size Definitions (Restaurant-specific)
CREATE TABLE IF NOT EXISTS portion_sizes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  label TEXT NOT NULL, -- "Small", "Medium", "Large", "XL", "Family"
  multiplier DECIMAL(5,2) NOT NULL, -- 0.6, 1.0, 1.4, 1.8, 3.0
  is_default BOOLEAN DEFAULT FALSE,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(restaurant_id, label)
); 

-- 2. Ingredient Scaling Rules
CREATE TABLE IF NOT EXISTS ingredient_scaling_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  ingredient_id UUID NOT NULL REFERENCES inventory_items(item_id) ON DELETE CASCADE,
  scaling_type TEXT DEFAULT 'linear', -- 'linear', 'logarithmic', 'fixed', 'custom'
  min_quantity DECIMAL(10,2), -- Minimum quantity regardless of portion
  max_quantity DECIMAL(10,2), -- Maximum quantity regardless of portion
  notes TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(restaurant_id, ingredient_id)
);

-- 3. Enhanced Recipe Base (One recipe per dish, not per portion)
CREATE TABLE IF NOT EXISTS recipe_base (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  dish_id UUID NOT NULL REFERENCES menu_items(id) ON DELETE CASCADE,
  base_portion_size UUID REFERENCES portion_sizes(id), -- Which portion is this recipe for?
  servings INTEGER DEFAULT 1, -- How many servings this recipe makes
  notes TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(restaurant_id, dish_id)
);

-- 4. Recipe Ingredients (Base quantities)
CREATE TABLE IF NOT EXISTS recipe_base_ingredients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  recipe_base_id UUID NOT NULL REFERENCES recipe_base(id) ON DELETE CASCADE,
  ingredient_id UUID NOT NULL REFERENCES inventory_items(item_id) ON DELETE CASCADE,
  quantity DECIMAL(10,2) NOT NULL, -- Base quantity for the base portion
  unit TEXT NOT NULL,
  is_critical BOOLEAN DEFAULT TRUE, -- If false, dish can be made without this ingredient
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(recipe_base_id, ingredient_id)
);

-- 5. Custom Portion Overrides (Optional - for non-linear scaling)
CREATE TABLE IF NOT EXISTS recipe_portion_overrides (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  recipe_base_ingredient_id UUID NOT NULL REFERENCES recipe_base_ingredients(id) ON DELETE CASCADE,
  portion_size_id UUID NOT NULL REFERENCES portion_sizes(id) ON DELETE CASCADE,
  custom_quantity DECIMAL(10,2) NOT NULL, -- Override quantity for this specific portion
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(recipe_base_ingredient_id, portion_size_id)
);

-- 6. Inventory Deduction Log (Enhanced with portion tracking)
CREATE TABLE IF NOT EXISTS inventory_deduction_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  restaurant_id UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  menu_item_id UUID NOT NULL REFERENCES menu_items(id),
  portion_size_id UUID REFERENCES portion_sizes(id),
  portion_label TEXT, -- Store label for historical reference
  quantity_ordered INTEGER NOT NULL,
  deduction_status TEXT DEFAULT 'pending', -- 'pending', 'completed', 'failed', 'rolled_back'
  error_message TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  completed_at TIMESTAMP
);

-- 7. Inventory Deduction Details (Track each ingredient deduction)
CREATE TABLE IF NOT EXISTS inventory_deduction_details (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deduction_log_id UUID NOT NULL REFERENCES inventory_deduction_log(id) ON DELETE CASCADE,
  ingredient_id UUID NOT NULL REFERENCES inventory_items(item_id),
  quantity_deducted DECIMAL(10,2) NOT NULL,
  unit TEXT NOT NULL,
  previous_quantity DECIMAL(10,2),
  new_quantity DECIMAL(10,2),
  created_at TIMESTAMP DEFAULT NOW()
);

-- =============================================
-- INDEXES FOR PERFORMANCE
-- =============================================

CREATE INDEX IF NOT EXISTS idx_portion_sizes_restaurant ON portion_sizes(restaurant_id);
CREATE INDEX IF NOT EXISTS idx_recipe_base_dish ON recipe_base(dish_id);
CREATE INDEX IF NOT EXISTS idx_recipe_base_restaurant ON recipe_base(restaurant_id);
CREATE INDEX IF NOT EXISTS idx_recipe_base_ingredients_recipe ON recipe_base_ingredients(recipe_base_id);
CREATE INDEX IF NOT EXISTS idx_recipe_portion_overrides_ingredient ON recipe_portion_overrides(recipe_base_ingredient_id);
CREATE INDEX IF NOT EXISTS idx_inventory_deduction_log_order ON inventory_deduction_log(order_id);
CREATE INDEX IF NOT EXISTS idx_inventory_deduction_details_log ON inventory_deduction_details(deduction_log_id);

-- =============================================
-- DEFAULT PORTION SIZES (Can be customized per restaurant)
-- =============================================

-- Function to create default portion sizes for a restaurant
CREATE OR REPLACE FUNCTION create_default_portion_sizes(p_restaurant_id UUID)
RETURNS void AS $$
BEGIN
  INSERT INTO portion_sizes (restaurant_id, label, multiplier, is_default, sort_order)
  VALUES 
    (p_restaurant_id, 'Small', 0.6, FALSE, 1),
    (p_restaurant_id, 'Medium', 1.0, TRUE, 2),
    (p_restaurant_id, 'Large', 1.4, FALSE, 3),
    (p_restaurant_id, 'XL', 1.8, FALSE, 4),
    (p_restaurant_id, 'Family', 3.0, FALSE, 5)
  ON CONFLICT (restaurant_id, label) DO NOTHING;
END;
$$ LANGUAGE plpgsql;

-- =============================================
-- SMART INVENTORY DEDUCTION FUNCTION
-- =============================================

CREATE OR REPLACE FUNCTION calculate_ingredient_quantity(
  p_base_quantity DECIMAL,
  p_portion_multiplier DECIMAL,
  p_scaling_type TEXT,
  p_min_quantity DECIMAL,
  p_max_quantity DECIMAL
)
RETURNS DECIMAL AS $$
DECLARE
  v_calculated_quantity DECIMAL;
BEGIN
  -- Calculate based on scaling type
  CASE p_scaling_type
    WHEN 'linear' THEN
      v_calculated_quantity := p_base_quantity * p_portion_multiplier;
    
    WHEN 'logarithmic' THEN
      -- Logarithmic scaling: smaller portions get relatively more, larger get relatively less
      -- Formula: base * (1 + log(multiplier + 1))
      v_calculated_quantity := p_base_quantity * (1 + LOG(p_portion_multiplier + 1));
    
    WHEN 'fixed' THEN
      -- Fixed quantity regardless of portion size
      v_calculated_quantity := p_base_quantity;
    
    ELSE
      -- Default to linear
      v_calculated_quantity := p_base_quantity * p_portion_multiplier;
  END CASE;
  
  -- Apply min/max constraints
  IF p_min_quantity IS NOT NULL AND v_calculated_quantity < p_min_quantity THEN
    v_calculated_quantity := p_min_quantity;
  END IF;
  
  IF p_max_quantity IS NOT NULL AND v_calculated_quantity > p_max_quantity THEN
    v_calculated_quantity := p_max_quantity;
  END IF;
  
  RETURN ROUND(v_calculated_quantity, 2);
END;
$$ LANGUAGE plpgsql;

-- =============================================
-- ATOMIC INVENTORY DEDUCTION FUNCTION
-- =============================================

CREATE OR REPLACE FUNCTION deduct_inventory_for_order_item(
  p_order_id UUID,
  p_restaurant_id UUID,
  p_menu_item_id UUID,
  p_portion_label TEXT,
  p_quantity INTEGER
)
RETURNS JSON AS $$
DECLARE
  v_recipe_base_id UUID;
  v_portion_size_id UUID;
  v_portion_multiplier DECIMAL;
  v_base_portion_multiplier DECIMAL;
  v_deduction_log_id UUID;
  v_ingredient RECORD;
  v_calculated_qty DECIMAL;
  v_current_stock DECIMAL;
  v_new_stock DECIMAL;
  v_scaling_rule RECORD;
  v_override_qty DECIMAL;
  v_result JSON;
  v_ingredients_deducted INTEGER := 0;
  v_errors TEXT[] := ARRAY[]::TEXT[];
BEGIN
  -- 1. Get recipe base for this dish
  SELECT id INTO v_recipe_base_id
  FROM recipe_base
  WHERE dish_id = p_menu_item_id AND restaurant_id = p_restaurant_id;
  
  IF v_recipe_base_id IS NULL THEN
    RETURN json_build_object(
      'success', false,
      'error', 'No recipe found for this dish',
      'ingredients_deducted', 0
    );
  END IF;
  
  -- 2. Get portion size and multiplier
  SELECT id, multiplier INTO v_portion_size_id, v_portion_multiplier
  FROM portion_sizes
  WHERE restaurant_id = p_restaurant_id 
    AND LOWER(label) = LOWER(p_portion_label);
  
  IF v_portion_size_id IS NULL THEN
    -- Try to get default portion
    SELECT id, multiplier INTO v_portion_size_id, v_portion_multiplier
    FROM portion_sizes
    WHERE restaurant_id = p_restaurant_id AND is_default = TRUE
    LIMIT 1;
  END IF;
  
  IF v_portion_size_id IS NULL THEN
    RETURN json_build_object(
      'success', false,
      'error', 'Portion size not found',
      'ingredients_deducted', 0
    );
  END IF;
  
  -- 3. Create deduction log entry
  INSERT INTO inventory_deduction_log (
    order_id, restaurant_id, menu_item_id, portion_size_id, 
    portion_label, quantity_ordered, deduction_status
  )
  VALUES (
    p_order_id, p_restaurant_id, p_menu_item_id, v_portion_size_id,
    p_portion_label, p_quantity, 'pending'
  )
  RETURNING id INTO v_deduction_log_id;
  
  -- 4. Get base portion multiplier (if recipe is defined for a specific portion)
  SELECT ps.multiplier INTO v_base_portion_multiplier
  FROM recipe_base rb
  LEFT JOIN portion_sizes ps ON rb.base_portion_size = ps.id
  WHERE rb.id = v_recipe_base_id;
  
  v_base_portion_multiplier := COALESCE(v_base_portion_multiplier, 1.0);
  
  -- 5. Process each ingredient
  FOR v_ingredient IN
    SELECT 
      rbi.id as recipe_ingredient_id,
      rbi.ingredient_id,
      rbi.quantity as base_quantity,
      rbi.unit,
      rbi.is_critical,
      ii.item_name,
      ii.quantity_available
    FROM recipe_base_ingredients rbi
    JOIN inventory_items ii ON rbi.ingredient_id = ii.item_id
    WHERE rbi.recipe_base_id = v_recipe_base_id
      AND ii.status = 'active'
  LOOP
    BEGIN
      -- Check for custom override for this portion
      SELECT custom_quantity INTO v_override_qty
      FROM recipe_portion_overrides
      WHERE recipe_base_ingredient_id = v_ingredient.recipe_ingredient_id
        AND portion_size_id = v_portion_size_id;
      
      IF v_override_qty IS NOT NULL THEN
        -- Use custom override quantity
        v_calculated_qty := v_override_qty * p_quantity;
      ELSE
        -- Get scaling rule for this ingredient
        SELECT scaling_type, min_quantity, max_quantity INTO v_scaling_rule
        FROM ingredient_scaling_rules
        WHERE ingredient_id = v_ingredient.ingredient_id
          AND restaurant_id = p_restaurant_id;
        
        -- Calculate quantity based on scaling rules
        -- Adjust for base portion if recipe is not for "Medium" (1.0x)
        v_calculated_qty := calculate_ingredient_quantity(
          v_ingredient.base_quantity * (v_portion_multiplier / v_base_portion_multiplier),
          1.0, -- Already adjusted above
          COALESCE(v_scaling_rule.scaling_type, 'linear'),
          v_scaling_rule.min_quantity,
          v_scaling_rule.max_quantity
        ) * p_quantity;
      END IF;
      
      -- Get current stock
      SELECT quantity_available INTO v_current_stock
      FROM inventory_items
      WHERE item_id = v_ingredient.ingredient_id
        AND restaurant_id = p_restaurant_id
        AND status = 'active'
      FOR UPDATE; -- Lock row for atomic update
      
      -- Check if enough stock
      IF v_current_stock < v_calculated_qty THEN
        IF v_ingredient.is_critical THEN
          v_errors := array_append(v_errors, 
            format('Insufficient %s: need %s%s, have %s%s', 
              v_ingredient.item_name, v_calculated_qty, v_ingredient.unit,
              v_current_stock, v_ingredient.unit));
          CONTINUE;
        ELSE
          -- Non-critical ingredient, skip but log warning
          v_errors := array_append(v_errors,
            format('Warning: Skipped non-critical ingredient %s', v_ingredient.item_name));
          CONTINUE;
        END IF;
      END IF;
      
      -- Calculate new stock
      v_new_stock := v_current_stock - v_calculated_qty;
      
      -- Update inventory
      UPDATE inventory_items
      SET quantity_available = v_new_stock,
          last_updated = NOW()
      WHERE item_id = v_ingredient.ingredient_id
        AND restaurant_id = p_restaurant_id;
      
      -- Log deduction detail
      INSERT INTO inventory_deduction_details (
        deduction_log_id, ingredient_id, quantity_deducted, unit,
        previous_quantity, new_quantity
      )
      VALUES (
        v_deduction_log_id, v_ingredient.ingredient_id, v_calculated_qty,
        v_ingredient.unit, v_current_stock, v_new_stock
      );
      
      -- Log to stock_logs for audit trail
      INSERT INTO stock_logs (
        item_id, restaurant_id, change_type, quantity_changed,
        reason, order_id
      )
      VALUES (
        v_ingredient.ingredient_id, p_restaurant_id, 'used', v_calculated_qty,
        format('Order deduction - %s portion', p_portion_label), p_order_id
      );
      
      v_ingredients_deducted := v_ingredients_deducted + 1;
      
    EXCEPTION WHEN OTHERS THEN
      v_errors := array_append(v_errors, 
        format('Error processing %s: %s', v_ingredient.item_name, SQLERRM));
    END;
  END LOOP;
  
  -- 6. Update deduction log status
  IF array_length(v_errors, 1) > 0 AND v_ingredients_deducted = 0 THEN
    UPDATE inventory_deduction_log
    SET deduction_status = 'failed',
        error_message = array_to_string(v_errors, '; '),
        completed_at = NOW()
    WHERE id = v_deduction_log_id;
    
    RETURN json_build_object(
      'success', false,
      'error', array_to_string(v_errors, '; '),
      'ingredients_deducted', v_ingredients_deducted
    );
  ELSE
    UPDATE inventory_deduction_log
    SET deduction_status = 'completed',
        error_message = CASE WHEN array_length(v_errors, 1) > 0 
                             THEN array_to_string(v_errors, '; ') 
                             ELSE NULL END,
        completed_at = NOW()
    WHERE id = v_deduction_log_id;
    
    RETURN json_build_object(
      'success', true,
      'ingredients_deducted', v_ingredients_deducted,
      'warnings', v_errors
    );
  END IF;
END;
$$ LANGUAGE plpgsql;

-- =============================================
-- HELPER FUNCTIONS
-- =============================================

-- Get all portions for a restaurant
CREATE OR REPLACE FUNCTION get_restaurant_portions(p_restaurant_id UUID)
RETURNS TABLE (
  id UUID,
  label TEXT,
  multiplier DECIMAL,
  is_default BOOLEAN,
  sort_order INTEGER
) AS $$
BEGIN
  RETURN QUERY
  SELECT ps.id, ps.label, ps.multiplier, ps.is_default, ps.sort_order
  FROM portion_sizes ps
  WHERE ps.restaurant_id = p_restaurant_id
  ORDER BY ps.sort_order;
END;
$$ LANGUAGE plpgsql;

-- Get calculated recipe for a specific portion
CREATE OR REPLACE FUNCTION get_recipe_for_portion(
  p_dish_id UUID,
  p_portion_label TEXT
)
RETURNS TABLE (
  ingredient_id UUID,
  ingredient_name TEXT,
  calculated_quantity DECIMAL,
  unit TEXT
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    rbi.ingredient_id,
    ii.item_name,
    calculate_ingredient_quantity(
      rbi.quantity,
      ps.multiplier,
      COALESCE(isr.scaling_type, 'linear'),
      isr.min_quantity,
      isr.max_quantity
    ) as calculated_quantity,
    rbi.unit
  FROM recipe_base rb
  JOIN recipe_base_ingredients rbi ON rb.id = rbi.recipe_base_id
  JOIN inventory_items ii ON rbi.ingredient_id = ii.item_id
  JOIN portion_sizes ps ON ps.restaurant_id = rb.restaurant_id 
    AND LOWER(ps.label) = LOWER(p_portion_label)
  LEFT JOIN ingredient_scaling_rules isr ON isr.ingredient_id = rbi.ingredient_id
    AND isr.restaurant_id = rb.restaurant_id
  WHERE rb.dish_id = p_dish_id;
END;
$$ LANGUAGE plpgsql;

-- =============================================
-- MIGRATION NOTES
-- =============================================
-- 1. Run this migration to create new tables
-- 2. Migrate existing recipes to new structure using migration script
-- 3. Create default portion sizes for all restaurants
-- 4. Update API endpoints to use new deduction function
