-- Add latitude and longitude columns to restaurants table for location-based features
-- This will enable more accurate distance calculations and mapping features

-- Add latitude column
ALTER TABLE restaurants 
ADD COLUMN IF NOT EXISTS latitude DECIMAL(10, 8) NULL;

-- Add longitude column
ALTER TABLE restaurants 
ADD COLUMN IF NOT EXISTS longitude DECIMAL(11, 8) NULL;

-- Add index for location-based queries
CREATE INDEX IF NOT EXISTS idx_restaurants_location 
ON restaurants(latitude, longitude) 
WHERE latitude IS NOT NULL AND longitude IS NOT NULL;

-- Add comment to explain the columns
COMMENT ON COLUMN restaurants.latitude IS 'Restaurant latitude coordinate for location-based features';
COMMENT ON COLUMN restaurants.longitude IS 'Restaurant longitude coordinate for location-based features';

-- Example: Update existing restaurants with coordinates (you'll need to geocode addresses)
-- UPDATE restaurants 
-- SET latitude = 20.2961, longitude = 85.8245 
-- WHERE slug = 'servenow' AND latitude IS NULL;
