import { CONFIG, isSupabaseConfigured } from './config.js';

let supabaseInstance = null;

export async function getSupabase() {
  if (!isSupabaseConfigured()) return null;
  if (supabaseInstance) return supabaseInstance;

  const { createClient } = await import(
    'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm'
  );

  supabaseInstance = createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  });

  return supabaseInstance;
}

export async function signInWithGoogle() {
  const sb = await getSupabase();
  if (!sb) {
    throw new Error('Supabase এখনো কনফিগার করা হয়নি। js/config.js-এ URL এবং Key যোগ করুন।');
  }
  const redirectTo = window.location.origin + window.location.pathname;
  const { error } = await sb.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo,
      queryParams: {
        prompt: 'select_account',
      },
    },
  });
  if (error) throw error;
}

export async function signOutSupabase() {
  const sb = await getSupabase();
  if (!sb) return;
  const { error } = await sb.auth.signOut();
  if (error) throw error;
}
