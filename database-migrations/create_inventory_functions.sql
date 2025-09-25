-- Create function for atomic inventory quantity updates
CREATE OR REPLACE FUNCTION update_inventory_quantity(
  p_item_id UUID,
  p_restaurant_id UUID,
  p_quantity_change DECIMAL
)
RETURNS TABLE(
  item_id UUID,
  restaurant_id UUID,
  item_name TEXT,
  category TEXT,
  unit TEXT,
  quantity_available DECIMAL,
  minimum_threshold DECIMAL,
  status TEXT,
  last_updated TIMESTAMP WITH TIME ZONE
)
LANGUAGE plpgsql
AS $$
BEGIN
  -- Update the inventory item atomically
  UPDATE inventory_items 
  SET 
    quantity_available = quantity_available + p_quantity_change,
    last_updated = NOW()
  WHERE 
    inventory_items.item_id = p_item_id 
    AND inventory_items.restaurant_id = p_restaurant_id
    AND inventory_items.status = 'active';

  -- Check if the update affected any rows
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Inventory item not found or inactive: item_id=%, restaurant_id=%', p_item_id, p_restaurant_id;
  END IF;

  -- Return the updated item
  RETURN QUERY
  SELECT 
    i.item_id,
    i.restaurant_id,
    i.item_name,
    i.category,
    i.unit,
    i.quantity_available,
    i.minimum_threshold,
    i.status,
    i.last_updated
  FROM inventory_items i
  WHERE 
    i.item_id = p_item_id 
    AND i.restaurant_id = p_restaurant_id;
END;
$$;

-- Create function to check inventory availability for multiple items
CREATE OR REPLACE FUNCTION check_inventory_availability(
  p_restaurant_id UUID,
  p_requirements JSONB
)
RETURNS TABLE(
  ingredient_id UUID,
  item_name TEXT,
  required_quantity DECIMAL,
  available_quantity DECIMAL,
  unit TEXT,
  is_sufficient BOOLEAN
)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    (req->>'ingredient_id')::UUID as ingredient_id,
    i.item_name,
    (req->>'quantity')::DECIMAL as required_quantity,
    i.quantity_available as available_quantity,
    i.unit,
    (i.quantity_available >= (req->>'quantity')::DECIMAL) as is_sufficient
  FROM jsonb_array_elements(p_requirements) as req
  LEFT JOIN inventory_items i ON 
    i.item_id = (req->>'ingredient_id')::UUID 
    AND i.restaurant_id = p_restaurant_id
    AND i.status = 'active';
END;
$$;

-- Create function to get low stock items
CREATE OR REPLACE FUNCTION get_low_stock_items(p_restaurant_id UUID)
RETURNS TABLE(
  item_id UUID,
  item_name TEXT,
  category TEXT,
  unit TEXT,
  quantity_available DECIMAL,
  minimum_threshold DECIMAL,
  shortage_amount DECIMAL
)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    i.item_id,
    i.item_name,
    i.category,
    i.unit,
    i.quantity_available,
    i.minimum_threshold,
    (i.minimum_threshold - i.quantity_available) as shortage_amount
  FROM inventory_items i
  WHERE 
    i.restaurant_id = p_restaurant_id
    AND i.status = 'active'
    AND i.quantity_available <= i.minimum_threshold
  ORDER BY shortage_amount DESC;
END;
$$;

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_inventory_items_restaurant_status 
ON inventory_items(restaurant_id, status);

CREATE INDEX IF NOT EXISTS idx_inventory_items_low_stock 
ON inventory_items(restaurant_id, status) 
WHERE quantity_available <= minimum_threshold;

CREATE INDEX IF NOT EXISTS idx_stock_logs_item_timestamp 
ON stock_logs(item_id, timestamp DESC);

CREATE INDEX IF NOT EXISTS idx_recipes_dish_id 
ON recipes(dish_id);

-- Add helpful comments
COMMENT ON FUNCTION update_inventory_quantity IS 'Atomically updates inventory quantity and returns the updated item';
COMMENT ON FUNCTION check_inventory_availability IS 'Checks if required ingredients are available in sufficient quantities';
COMMENT ON FUNCTION get_low_stock_items IS 'Returns items that are at or below their minimum threshold';