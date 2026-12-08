export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? ''
export const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? ''

/** True once Aamy has added the Supabase project's URL and anon key. */
export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey)
