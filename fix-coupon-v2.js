// Quick script to fix the expired SAVE20 coupon - Version 2
// Run with: node fix-coupon-v2.js

const { createClient } = require('@supabase/supabase-js')
require('dotenv').config({ path: '.env.local' })

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  }
)

async function fixCoupon() {
  console.log('🔧 Fixing SAVE20 coupon...')
  
  const offerId = '9c158a79-1fd5-42ef-bf41-7b172e86b8d6'
  
  // First, check current state
  console.log('\n📋 Current state:')
  const { data: current } = await supabase
    .from('offers')
    .select('*')
    .eq('id', offerId)
    .single()
  
  if (!current) {
    console.error('❌ Offer not found!')
    process.exit(1)
  }
  
  console.log('  Code:', current.code)
  console.log('  Current end_date:', current.end_date)
  console.log('  Status:', current.status)
  
  // Calculate new end date (60 days from now, end of day)
  const newEndDate = new Date()
  newEndDate.setDate(newEndDate.getDate() + 60)
  newEndDate.setHours(23, 59, 59, 999)
  
  console.log('\n📅 New end date will be:', newEndDate.toISOString())
  console.log('   That is:', newEndDate.toLocaleDateString(), 'at', newEndDate.toLocaleTimeString())
  
  // Update using RPC or direct update
  const { data: updated, error } = await supabase
    .from('offers')
    .update({
      end_date: newEndDate.toISOString()
    })
    .eq('id', offerId)
    .select()
    .single()
  
  if (error) {
    console.error('❌ Error updating:', error)
    
    // Try alternative method using raw SQL
    console.log('\n🔄 Trying alternative method with RPC...')
    const { data: rpcResult, error: rpcError } = await supabase.rpc('exec_sql', {
      sql: `UPDATE offers SET end_date = '${newEndDate.toISOString()}' WHERE id = '${offerId}' RETURNING *`
    })
    
    if (rpcError) {
      console.error('❌ RPC also failed:', rpcError)
      console.log('\n📝 Please run this SQL manually in Supabase:')
      console.log(`
UPDATE offers 
SET end_date = '${newEndDate.toISOString()}'
WHERE id = '${offerId}';
      `)
      process.exit(1)
    }
  }
  
  // Verify the update
  console.log('\n✅ Update successful!')
  
  const { data: verified } = await supabase
    .from('offers')
    .select('code, title, end_date, status')
    .eq('id', offerId)
    .single()
  
  console.log('\n✓ Verification:')
  console.log('  Code:', verified.code)
  console.log('  Title:', verified.title)
  console.log('  Status:', verified.status)
  console.log('  End Date:', verified.end_date)
  console.log('  Valid until:', new Date(verified.end_date).toLocaleDateString())
  
  const now = new Date()
  const endDate = new Date(verified.end_date)
  const isValid = now < endDate
  
  console.log('\n🎯 Status:', isValid ? '✅ VALID' : '❌ STILL EXPIRED')
  
  if (isValid) {
    console.log('🎉 Coupon is now working! Try applying it again.')
  }
  
  process.exit(0)
}

fixCoupon().catch(console.error)
