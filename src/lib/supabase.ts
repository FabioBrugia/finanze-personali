import { createClient } from '@supabase/supabase-js'

// La chiave "publishable" è pensata per stare nel codice del browser: i dati sono
// protetti dalle regole RLS nel database. Le variabili d'ambiente, se presenti, hanno la precedenza.
const url = import.meta.env.VITE_SUPABASE_URL || 'https://kyileyiousmnqbpjaxrt.supabase.co'
const key = import.meta.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_t1IKnakFNo4Zy48rXuWWnA_yZRT2eIn'

export const isConfigured = Boolean(url && key)

export const supabase = createClient(url, key)
