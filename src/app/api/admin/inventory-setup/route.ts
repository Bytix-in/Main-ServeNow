import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

// Admin client for DDL
const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  {
    auth: { autoRefreshToken: false, persistSession: false }
  }
)

export async function POST(request: NextRequest) {
  try {
    const results: Array<{ step: string; success: boolean; error?: string }> = []

    // Create inventory_items table (production schema)
    try {
      const { error } = await supabaseAdmin.rpc('exec_sql', {
        sql: `
          CREATE TABLE IF NOT EXISTS inventory_items (
            item_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            restaurant_id uuid NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
            branch_id uuid NULL,
            item_name text NOT NULL,
            category text NOT NULL,
            unit text NOT NULL,
            quantity_available numeric(14,3) NOT NULL DEFAULT 0,
            unit_price numeric(14,2) DEFAULT 0,
            minimum_threshold numeric(14,3) NOT NULL DEFAULT 0,
            supplier_id uuid NULL,
            status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','inactive')),
            expiry_date date NULL,
            last_updated timestamptz NOT NULL DEFAULT now()
          );
          CREATE INDEX IF NOT EXISTS idx_inv_items_restaurant ON inventory_items(restaurant_id);
          CREATE INDEX IF NOT EXISTS idx_inv_items_category ON inventory_items(category);
          CREATE INDEX IF NOT EXISTS idx_inv_items_supplier ON inventory_items(supplier_id);
        `
      } as any)
      results.push({ step: 'create_inventory_items_table', success: !error, error: error?.message })
    } catch (e: any) {
      results.push({ step: 'create_inventory_items_table', success: false, error: e?.message || 'RPC failed' })
    }

    // Create stock_logs table (production schema)
    try {
      const { error } = await supabaseAdmin.rpc('exec_sql', {
        sql: `
          CREATE TABLE IF NOT EXISTS stock_logs (
            log_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            item_id uuid NOT NULL REFERENCES inventory_items(item_id) ON DELETE CASCADE,
            restaurant_id uuid NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
            branch_id uuid NULL,
            change_type text NOT NULL CHECK (change_type IN ('purchase','used','wastage','adjustment')),
            quantity_changed numeric(14,3) NOT NULL,
            cost numeric(14,2) DEFAULT 0,
            reason text,
            updated_by uuid NULL,
            timestamp timestamptz NOT NULL DEFAULT now()
          );
          CREATE INDEX IF NOT EXISTS idx_stock_logs_item ON stock_logs(item_id);
          CREATE INDEX IF NOT EXISTS idx_stock_logs_restaurant ON stock_logs(restaurant_id);
          CREATE INDEX IF NOT EXISTS idx_stock_logs_timestamp ON stock_logs(timestamp);
        `
      } as any)
      results.push({ step: 'create_stock_logs_table', success: !error, error: error?.message })
    } catch (e: any) {
      results.push({ step: 'create_stock_logs_table', success: false, error: e?.message || 'RPC failed' })
    }

    // Create suppliers table
    try {
      const { error } = await supabaseAdmin.rpc('exec_sql', {
        sql: `
          CREATE TABLE IF NOT EXISTS suppliers (
            supplier_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            restaurant_id uuid NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
            branch_id uuid NULL,
            name text NOT NULL,
            contact text,
            address text,
            payment_terms text,
            status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','inactive')),
            created_at timestamptz NOT NULL DEFAULT now()
          );
          CREATE INDEX IF NOT EXISTS idx_suppliers_restaurant ON suppliers(restaurant_id);
        `
      } as any)
      results.push({ step: 'create_suppliers_table', success: !error, error: error?.message })
    } catch (e: any) {
      results.push({ step: 'create_suppliers_table', success: false, error: e?.message || 'RPC failed' })
    }

    // Create recipes mapping table
    try {
      const { error } = await supabaseAdmin.rpc('exec_sql', {
        sql: `
          CREATE TABLE IF NOT EXISTS recipes (
            recipe_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            restaurant_id uuid NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
            dish_id uuid NOT NULL REFERENCES menu_items(id) ON DELETE CASCADE,
            ingredient_id uuid NOT NULL REFERENCES inventory_items(item_id) ON DELETE CASCADE,
            quantity_required numeric(14,3) NOT NULL,
            UNIQUE(dish_id, ingredient_id)
          );
          CREATE INDEX IF NOT EXISTS idx_recipes_dish ON recipes(dish_id);
          CREATE INDEX IF NOT EXISTS idx_recipes_restaurant ON recipes(restaurant_id);
        `
      } as any)
      results.push({ step: 'create_recipes_table', success: !error, error: error?.message })
    } catch (e: any) {
      results.push({ step: 'create_recipes_table', success: false, error: e?.message || 'RPC failed' })
    }

    // Create stock_reservations table for kitchen panel workflow
    try {
      const { error } = await supabaseAdmin.rpc('exec_sql', {
        sql: `
          CREATE TABLE IF NOT EXISTS stock_reservations (
            id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            restaurant_id uuid NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
            order_id uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
            item_id uuid NOT NULL REFERENCES inventory_items(item_id) ON DELETE CASCADE,
            quantity_reserved numeric(14,3) NOT NULL,
            status text NOT NULL DEFAULT 'reserved' CHECK (status IN ('reserved','confirmed','released')),
            created_at timestamptz NOT NULL DEFAULT now(),
            updated_at timestamptz NOT NULL DEFAULT now()
          );
          CREATE INDEX IF NOT EXISTS idx_stock_reservations_order ON stock_reservations(order_id);
        `
      } as any)
      results.push({ step: 'create_stock_reservations_table', success: !error, error: error?.message })
    } catch (e: any) {
      results.push({ step: 'create_stock_reservations_table', success: false, error: e?.message || 'RPC failed' })
    }

    return NextResponse.json({ success: true, results, manual_sql_hint: 'If RPC is unavailable, run the SQL from results in Supabase SQL Editor.' })
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error?.message || 'Unknown error' }, { status: 500 })
  }
}

export async function GET(request: NextRequest) {
  return NextResponse.json({
    success: true,
    message: 'POST to attempt automatic inventory schema creation. If it fails, use Supabase SQL Editor to run the same SQL.'
  })
}


