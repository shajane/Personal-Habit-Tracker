# HabitFlow — a habit tracker for PC and mobile

A multi-page habit tracker built with plain **HTML, CSS and JavaScript** — no build step,
no npm install, no server required. Everything is stored in the browser with `localStorage`.

## Pages

| File | What it is |
| --- | --- |
| `index.html` | Marketing / landing page (the green feature cards) |
| `dashboard.html` | Daily habits dashboard: date strip, motivation, week review, habit cards / grid |
| `insights.html` | 7 / 30 / 90 day stats, per-habit detail, 13-week heatmap |
| `badges.html` | Streak medals — Flint, Ember, Spark, Kin, Blaze, Onyx |
| `focus.html` | Focus timer with 15/25/45/60 minute presets and a session log |
| `app-block.html` | Doomscrolling block setup: apps, protected window, days, type |
| `how-it-works.html` | The mechanics and roles behind every number |
| `settings.html` | Name, theme, reminders, export, reset |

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
dashboard.html
insights.html
badges.html
focus.html
app-block.html
how-it-works.html
settings.html
assets/
  css/app.css          ← the whole design system (dark app + light landing)
  favicon.svg          ← app icon used by every page
  js/store.js          ← data layer: habits, logs, streaks, badges, storage
  js/ui.js             ← icons, sidebar, mobile tab bar, rings, toasts, modals
  js/dashboard.js
  js/insights.js
  js/badges.js
  js/focus.js
  js/appblock.js
  js/settings.js
  js/landing.js
legacy-single-page/    ← the earlier one-page prototype, kept as a reference
```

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

## Notes / limitations

- This is a front-end demo. The **app block** stores its configuration and shows the mechanic;
  real OS-level blocking needs a native mobile wrapper (Capacitor / React Native) plus the
  platform screen-time API.
- Reminders are stored but do not schedule browser notifications.
- Clearing site data deletes your habits. Export a backup first from Settings.
