import { createClient } from "@supabase/supabase-js";

// The anon (publishable) key is safe in the browser: Postgres row level
// security guards the data. These defaults let the site start when the
// hosting build has no environment variables set. A real VITE_SUPABASE_*
// value always wins over a default.
const DEFAULT_URL = "https://fdeaqjnltjbgvjmatouu.supabase.co";
const DEFAULT_KEY = "sb_publishable_6Cb4msQWniKVZErOAsxs5Q_NgIL5RD7";

const url = (import.meta.env.VITE_SUPABASE_URL as string | undefined) || DEFAULT_URL;
const key = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) || DEFAULT_KEY;

// Keep the check so a broken build shows a message and not a blank page.
export const supabaseConfigured = Boolean(url && key);

export const supabase = createClient(url, key, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});
