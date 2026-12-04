// Shared database connection (Supabase → Project Settings → API).
// Leave both empty to keep using this phone's own storage only.
// The anon key is meant to be public: access is protected by logins and the
// team list (app_members) in supabase/schema.sql. Never put the service_role key here.
window.APP_CONFIG = {
  SUPABASE_URL: 'https://fyjtjcptoszlpfuyqbvz.supabase.co',
  SUPABASE_ANON_KEY: 'sb_publishable_B2X6tcV1FyZ0nL__xne2XA_eO55_9lk'   // the "anon public" key
};
