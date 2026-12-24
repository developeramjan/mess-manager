/**
 * মেস ম্যানেজার (Mess Manager) - Supabase Configuration
 * ----------------------------------------------------------------------------
 * Connected to Supabase Project: mess-manager (ap-southeast-1 / Singapore)
 * Note: Publishable Key পাবলিক GitHub Pages অ্যাপে ব্যবহারের জন্য নিরাপদ,
 * কারণ সব ডেটা অ্যাক্সেস PostgreSQL Row Level Security (RLS) দ্বারা নিয়ন্ত্রিত।
 */
export const CONFIG = {
  APP_NAME: 'মেস ম্যানেজার',
  APP_SUBTITLE: 'ডিজিটাল মেস হিসাব ও ম্যানেজমেন্ট সিস্টেম',
  TIMEZONE: 'Asia/Dhaka',

  SUPABASE_URL: 'https://uedyqbguxmhfzhrbcngf.supabase.co',
  SUPABASE_ANON_KEY: 'sb_publishable_0mcQXn4C18B17anjkXml-w_rYyqUGm_',
};

export function isSupabaseConfigured() {
  const url = (CONFIG.SUPABASE_URL || '').trim();
  const key = (CONFIG.SUPABASE_ANON_KEY || '').trim();
  return (
    url.startsWith('https://') &&
    !url.includes('YOUR_SUPABASE_URL') &&
    key.length > 20 &&
    !key.includes('YOUR_SUPABASE_ANON_KEY')
  );
}
