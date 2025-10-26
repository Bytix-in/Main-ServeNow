#!/bin/bash

# Enhanced Inventory System - Quick Test Script
# Replace YOUR_RESTAURANT_ID with your actual restaurant ID

RESTAURANT_ID="YOUR_RESTAURANT_ID"
BASE_URL="http://localhost:3000"

echo "========================================="
echo "  Enhanced Inventory System - Test"
echo "========================================="
echo ""

# Test 1: Check if portions exist
echo "Test 1: Checking portions..."
curl -s "${BASE_URL}/api/inventory/portions?restaurant_id=${RESTAURANT_ID}" | json_pp
echo ""
echo "Expected: Should show 5 portions (Small, Medium, Large, XL, Family)"
echo "If empty, run: curl -X POST ${BASE_URL}/api/inventory/setup -H 'Content-Type: application/json' -d '{\"restaurant_id\":\"${RESTAURANT_ID}\"}'"
echo ""
read -p "Press Enter to continue..."

# Test 2: List your dishes
echo ""
echo "Test 2: Your dishes..."
echo "Run this in Supabase SQL Editor:"
echo "SELECT id, name, has_quantity_options FROM menu_items WHERE restaurant_id = '${RESTAURANT_ID}';"
echo ""
read -p "Press Enter to continue..."

# Test 3: List your ingredients
echo ""
echo "Test 3: Your ingredients..."
echo "Run this in Supabase SQL Editor:"
echo "SELECT id, name, unit FROM inventory_items WHERE restaurant_id = '${RESTAURANT_ID}';"
echo ""
read -p "Press Enter to continue..."

# Test 4: Create a sample recipe
echo ""
echo "Test 4: Create a recipe..."
echo "Replace DISH_ID and INGREDIENT_IDs with actual values:"
echo ""
echo "curl -X POST ${BASE_URL}/api/inventory/recipes \\"
echo "  -H 'Content-Type: application/json' \\"
echo "  -d '{"
echo "    \"restaurant_id\": \"${RESTAURANT_ID}\","
echo "    \"dish_id\": \"YOUR_DISH_ID\","
echo "    \"base_portion_label\": \"Medium\","
echo "    \"ingredients\": ["
echo "      {"
echo "        \"ingredient_id\": \"YOUR_INGREDIENT_ID\","
echo "        \"quantity\": 200,"
echo "        \"unit\": \"g\","
echo "        \"is_critical\": true"
echo "      }"
echo "    ]"
echo "  }'"
echo ""

echo "========================================="
echo "  Next Steps:"
echo "========================================="
echo "1. Initialize portions (if empty)"
echo "2. Create recipes for your dishes"
echo "3. Enable portions on dishes in UI"
echo "4. Place a test order"
echo "5. Check inventory history"
echo ""
