import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY

// Fallback to avoid app crash if .env is missing or invalid
// The auth calls will fail, but the page won't white-screen.
export const supabase = (supabaseUrl && supabaseKey && supabaseUrl !== 'your_project_url_here')
  ? createClient(supabaseUrl, supabaseKey)
  : createClient('https://placeholder.supabase.co', 'placeholder')
