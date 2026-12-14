/* =========================================================
   HabitFlow — cloud configuration
   ---------------------------------------------------------
   Leave these empty to use device-only accounts.

   To enable real accounts + cross-device sync:
   1. Create a free project at supabase.com
   2. Run supabase/schema.sql in the SQL editor
   3. Paste the Project URL and the public "anon" key below
   4. Reload the site (or redeploy on GitHub Pages)

   The anon key is safe to publish — row-level security in
   schema.sql makes sure every user can only read/write their
   own row. Never put the service_role key in this file.
   ========================================================= */
window.HF_CONFIG = {
  supabaseUrl: "https://mhxxdncadyehtlknazad.supabase.co",
  // Public "publishable" / anon key — safe to ship in the browser.
  // Do NOT put the secret / service_role key here.
  supabaseAnonKey: "sb_publishable_nhSgA759Urth6fmmncDRBg_7vAjMfbM",
  table: "habitflow_states"
};
