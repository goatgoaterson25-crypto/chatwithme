import { createClient } from '@supabase/supabase-js'
import { SUPA_URL, SUPA_KEY } from './config'
export const sb = createClient(SUPA_URL, SUPA_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
})
