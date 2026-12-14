# HabitFlow — a habit tracker for PC and mobile

A multi-page habit tracker built with plain **HTML, CSS and JavaScript** — no build step,
no npm install, no server required. Habits are stored in the browser with `localStorage`,
and an optional free **Supabase** account adds real sign-up/login plus cross-device sync.
Without Supabase keys the tracker still works (guest mode) and accounts work locally on
that browser.

## Pages

| File | What it is |
| --- | --- |
| `index.html` | Marketing / landing page (the green feature cards) |
| `signup.html` | Create an account (cloud sync or device-only fallback) |
| `login.html` | Sign in, forgot password, and the password-recovery form |
| `dashboard.html` | Daily habits dashboard: date strip, motivation, week review, habit cards / grid |
| `insights.html` | 7 / 30 / 90 day stats, an overall + per-habit view, and a colour-coded 13-week heatmap |
| `badges.html` | Streak medals — Flint, Ember, Spark, Kin, Blaze, Onyx |
| `focus.html` | Focus timer with 15/25/45/60 minute presets and a session log |
| `app-block.html` | Doomscrolling block setup: apps, protected window, days, type |
| `how-it-works.html` | The mechanics and roles behind every number |
| `settings.html` | Account & sync, name, theme, reminders, export, reset |

## How to run it

1. Open the folder in VS Code.
2. Recommended: install the **Live Server** extension, right-click `index.html` →
   **Open with Live Server**.
3. Or just double-click `index.html` — it also works from `file://`.

No compilation or terminal commands are needed.

The layout adapts automatically: sidebar on wide screens (`≥ 960px`), a bottom tab bar on
phones and tablets, and habit cards or a compact grid on the dashboard.

## Project structure

```
index.html
signup.html
login.html
confirmed.html         ← email-confirmation landing page
dashboard.html
insights.html
badges.html
focus.html
app-block.html
how-it-works.html
settings.html
assets/
  css/app.css          ← the whole design system (dark app + light landing + auth)
  favicon.svg          ← app icon used by every page
  js/config.js         ← paste your Supabase URL + anon key here
  js/cloud.js          ← accounts, session handling and cross-device sync
  js/auth.js           ← login / sign-up / reset form behaviour
  js/confirm.js        ← confirmation page: shows success + dashboard link
  js/store.js          ← data layer: habits, logs, streaks, badges, storage
  js/ui.js             ← icons, sidebar, mobile tab bar, rings, toasts, modals
  js/loader.js         ← short branded splash shown on first paint
  js/dashboard.js
  js/insights.js
  js/badges.js
  js/focus.js
  js/appblock.js
  js/settings.js
  js/landing.js
supabase/
  schema.sql           ← run this once in the Supabase SQL editor
legacy-single-page/    ← the earlier one-page prototype, kept as a reference
```

## Accounts & cross-device sync

GitHub Pages can only serve static files, so syncing needs a hosted backend. This project
uses **Supabase** (free Postgres + email/password auth + row-level security). The site stays
static and keeps working on GitHub Pages.

### 1. Create the project

1. Sign up at [supabase.com](https://supabase.com) and create a free project.
2. Open **SQL Editor**, paste the contents of `supabase/schema.sql`, and run it.
   This creates the `habitflow_states` table and locks it down so each user can only
   read and write their own row.
3. Open **Project Settings → API Keys** and copy:
   - **Project URL** (looks like `https://<ref>.supabase.co`)
   - the **anon public** key — on newer projects this is called the
     **publishable** key (`sb_publishable_…`). Both work.

### 2. Paste the keys

Edit `assets/js/config.js`:

```js
window.HF_CONFIG = {
  supabaseUrl: "https://YOUR-PROJECT.supabase.co",
  supabaseAnonKey: "YOUR-ANON-PUBLIC-KEY",
  table: "habitflow_states"
};
```

Commit and push that file. The **anon/publishable** key is designed to be public — row-level
security keeps every account private. Never put the `service_role` (secret) key in the front end.

### 3. Try it

- Open **`signup.html`**, create an account, then sign in on a second device with the same
  email and password. A new account starts with the starter habits but **no history**, so the
  dashboard begins at 0% and every streak, badge and stat is earned from your own check-ins.
  Habits, check-ins, badges, block settings and the focus log then follow you across devices.
- **Settings → Account & sync → Sync now** forces an immediate pull/push.
- Supabase watches the tab: when you come back to it, newer cloud data is pulled automatically.
- The auth note on the sign-up/login pages tells you which mode is active. With no keys,
  you get **device-only accounts** so you can still test the flow end to end.

### Email confirmation and password reset

- Cloud email links need an `http://` or `https://` address — use Live Server or the deployed
  site while testing confirmation and recovery. Device-only accounts work from `file://` too.
- Supabase enables email confirmation by default. New users see a “check your inbox” screen.
  The link opens `confirmed.html`, which confirms the address, signs the person in
  automatically and shows a direct **Open my dashboard** button — no second login.
- Add **`confirmed.html`** to **Authentication → URL Configuration → Redirect URLs** (or allow
  your whole site URL, e.g. `https://yourname.github.io/Personal-Habit-Tracker/**`). If the URL
  isn't allowed, Supabase falls back to the Site URL and still signs the user in.
- For quick local testing you can turn confirmation off in
  **Authentication → Providers → Email**.
- Set **Authentication → URL Configuration → Site URL** to your deployed site (for example
  `https://yourname.github.io/Personal-Habit-Tracker/`) so confirmation links come back to HabitFlow.
- “Forgot password?” sends a Supabase reset link. Add your deployed URL (for example
  `https://yourname.github.io/Personal-Habit-Tracker/login.html`) under
  **Authentication → URL Configuration → Redirect URLs** so the recovery link returns to
  the login page and shows the “choose a new password” form.

## The data model

```
state = {
  user:   { name, theme, weekStart, reminders, pro, reviewCard, streakGuard },
  habits: [{ id, title, note, intent, category, target, unit, icon, color,
             type: "good" | "quit", activeDays: [0..6], createdAt,
             logs: { "2026-12-09": 1, ... } }],
  block:  { apps, window, custom, days, type, active, step },
  focus:  { habitId, duration, remaining, endAt, running }
}
```

Everything on screen is derived from `habits[].logs`:

- **Complete** — logged value ≥ target on a scheduled day.
- **Partial** — logged value > 0 but below target (amber dot).
- **Rest day** — the weekday is not in `activeDays`; skipped by every stat.
- **Streak** — consecutive scheduled days complete; today never breaks a streak early.
- **Badge** — earned from the habit's **longest** streak, so medals stay earned.

Want to start from a clean slate? **Settings → Reset demo data** rebuilds the seeded sample.

## Customising

- **Colours** — edit the CSS variables at the top of `assets/css/app.css`
  (`--brand`, `--bg`, `--surface`, …). The light theme is the `[data-theme="light"]` block.
- **Demo habits** — edit `SEED_DEFS` in `assets/js/store.js`.
- **Badge tiers** — edit `BADGE_TIERS` in `assets/js/store.js`.
- **Quotes** — edit the `QUOTES` array in `assets/js/dashboard.js`.
- **App list** — edit `APPS` in `assets/js/appblock.js`.
- **Splash timing** — edit `FIRST_MS`, `NEXT_MS` and `MAX_MS` at the top of `assets/js/loader.js`
  (defaults: 1000 ms first page, 400 ms later pages, 2500 ms safety cap).

## Notes / limitations

- This is a front-end demo. The **app block** stores its configuration and shows the mechanic;
  real OS-level blocking needs a native mobile wrapper (Capacitor / React Native) plus the
  platform screen-time API.
- Reminders are stored but do not schedule browser notifications.
- Guest data and **device-only** accounts live in `localStorage`. Clearing site data deletes
  them — export a backup first from Settings. Cloud accounts are restored when you sign in again.
- Device-only accounts exist so the sign-up/login flow works without keys. Their password
  hashing is lightweight and they are not a substitute for the real Supabase accounts.
- Sync is last-write-wins based on the state's `updatedAt` timestamp. It is designed for one
  person on a few devices, not simultaneous collaborative editing.
