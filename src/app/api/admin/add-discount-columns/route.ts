import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

// Create a Supabase client with service role key for admin operations
const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  }
)

export async function POST(request: NextRequest) {
  try {
    console.log('🔄 Adding discount columns to orders table...')
    
    const results = []
    
    // Try to add each column individually
    try {
      const { error: subtotalError } = await supabaseAdmin.rpc('exec_sql', {
        sql_query: 'ALTER TABLE orders ADD COLUMN IF NOT EXISTS subtotal DECIMAL(10,2);'
      })
      results.push({ column: 'subtotal', success: !subtotalError, error: subtotalError?.message })
    } catch (e) {
      results.push({ column: 'subtotal', success: false, error: 'exec_sql not available' })
    }

    try {
      const { error: discountAmountError } = await supabaseAdmin.rpc('exec_sql', {
        sql_query: 'ALTER TABLE orders ADD COLUMN IF NOT EXISTS discount_amount DECIMAL(10,2) DEFAULT 0;'
      })
      results.push({ column: 'discount_amount', success: !discountAmountError, error: discountAmountError?.message })
    } catch (e) {
      results.push({ column: 'discount_amount', success: false, error: 'exec_sql not available' })
    }

    try {
      const { error: discountCodeError } = await supabaseAdmin.rpc('exec_sql', {
        sql_query: 'ALTER TABLE orders ADD COLUMN IF NOT EXISTS discount_code VARCHAR(50);'
      })
      results.push({ column: 'discount_code', success: !discountCodeError, error: discountCodeError?.message })
    } catch (e) {
      results.push({ column: 'discount_code', success: false, error: 'exec_sql not available' })
    }

    try {
      const { error: offerIdError } = await supabaseAdmin.rpc('exec_sql', {
        sql_query: 'ALTER TABLE orders ADD COLUMN IF NOT EXISTS offer_id UUID;'
      })
      results.push({ column: 'offer_id', success: !offerIdError, error: offerIdError?.message })
    } catch (e) {
      results.push({ column: 'offer_id', success: false, error: 'exec_sql not available' })
    }

    console.log('✅ Migration attempt completed!')
    
    return NextResponse.json({
      success: true,
      message: 'Migration attempt completed - please check Supabase dashboard to add columns manually if needed',
      results,
      manual_sql: `
-- Run this SQL in your Supabase SQL Editor:
ALTER TABLE orders 
ADD COLUMN IF NOT EXISTS subtotal DECIMAL(10,2),
ADD COLUMN IF NOT EXISTS discount_amount DECIMAL(10,2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS discount_code VARCHAR(50),
ADD COLUMN IF NOT EXISTS offer_id UUID;

-- Add indexes
CREATE INDEX IF NOT EXISTS idx_orders_discount_code ON orders(discount_code);
CREATE INDEX IF NOT EXISTS idx_orders_offer_id ON orders(offer_id);

-- Update existing orders
UPDATE orders 
SET 
    subtotal = COALESCE(subtotal, total_amount),
    discount_amount = COALESCE(discount_amount, 0)
WHERE subtotal IS NULL OR discount_amount IS NULL;
      `
    })

  } catch (error) {
    console.error('❌ Error in add-discount-columns:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: 'Internal server error',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}

export async function GET(request: NextRequest) {
  return NextResponse.json({
    success: true,
    message: 'Use POST to attempt automatic migration, or run the SQL manually in Supabase',
    manual_instructions: {
      step1: 'Go to your Supabase Dashboard',
      step2: 'Navigate to SQL Editor',
      step3: 'Run the SQL provided in the POST response',
      sql: `
ALTER TABLE orders 
ADD COLUMN IF NOT EXISTS subtotal DECIMAL(10,2),
ADD COLUMN IF NOT EXISTS discount_amount DECIMAL(10,2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS discount_code VARCHAR(50),
ADD COLUMN IF NOT EXISTS offer_id UUID;

CREATE INDEX IF NOT EXISTS idx_orders_discount_code ON orders(discount_code);
CREATE INDEX IF NOT EXISTS idx_orders_offer_id ON orders(offer_id);

UPDATE orders 
SET 
    subtotal = COALESCE(subtotal, total_amount),
    discount_amount = COALESCE(discount_amount, 0)
WHERE subtotal IS NULL OR discount_amount IS NULL;
      `
    }
  })
}