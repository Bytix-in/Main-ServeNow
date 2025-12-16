import { createClient } from '@supabase/supabase-js'
import { Database } from '@/types/database.types'

// Server-side Supabase client with service role key
// This bypasses RLS policies and should only be used in API routes
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('Supabase server configuration missing:', {
    hasUrl: !!supabaseUrl,
    hasServiceKey: !!supabaseServiceKey
  })
  throw new Error('Missing Supabase service role key. Check SUPABASE_SERVICE_ROLE_KEY environment variable')
}

// Create server-side client with service role key (bypasses RLS)
export const supabaseServer = createClient<Database>(supabaseUrl, supabaseServiceKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false
  },
  global: {
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      'Prefer': 'return=representation'
    }
  },
  db: {
    schema: 'public'
  }
})
