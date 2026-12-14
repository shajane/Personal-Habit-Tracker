/* =========================================================
   HabitFlow — data layer
   Everything is stored in localStorage so the site works
   without a server. Numbers/streaks/badges are all derived
   from the habit log, never hard-coded in the UI.
   ========================================================= */
(function (window) {
  "use strict";

  const STORAGE_KEY = "habitflow.v1";

  /* ---------- badge tiers (streak length required) ---------- */
  const BADGE_TIERS = [
    { id: "flint", name: "Flint", days: 1, color: "#f3c969", soft: "rgba(243,201,105,.18)" },
    { id: "ember", name: "Ember", days: 3, color: "#ff8a5c", soft: "rgba(255,138,92,.18)" },
    { id: "spark", name: "Spark", days: 7, color: "#ffb020", soft: "rgba(255,176,32,.2)" },
    { id: "kin", name: "Kin", days: 14, color: "#f6c445", soft: "rgba(246,196,69,.2)" },
    { id: "blaze", name: "Blaze", days: 30, color: "#ff7a45", soft: "rgba(255,122,69,.2)" },
    { id: "onyx", name: "Onyx", days: 60, color: "#a78bfa", soft: "rgba(167,139,250,.2)" }
  ];

  const PALETTE = ["#12b886", "#4f9dff", "#a78bfa", "#f0b429", "#f05a5a", "#22c1c3", "#ff8a3d", "#7bc86c"];

  const CATEGORIES = ["EXERCISE", "HEALTH", "SCREEN TIME", "MINDFULNESS", "LEARNING", "WORK", "CREATIVE", "GENERAL"];

  const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const DAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  /* ------------------------- dates ------------------------- */
  const pad = (n) => String(n).padStart(2, "0");

  function keyOf(d) {
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }

  function parseKey(key) {
    const parts = String(key).split("-").map(Number);
    return new Date(parts[0], parts[1] - 1, parts[2], 12, 0, 0, 0);
  }

  function atNoon(date) {
    const d = new Date(date);
    d.setHours(12, 0, 0, 0);
    return d;
  }

  function shiftDays(amount, from) {
    const d = atNoon(from || new Date());
    d.setDate(d.getDate() + amount);
    return d;
  }

  function keyOffset(amount) {
    return keyOf(shiftDays(amount));
  }

  const todayKey = () => keyOf(new Date());

  function monthLabel(date) {
    return atNoon(date).toLocaleDateString("en-US", { month: "short", year: "numeric" });
  }

  function prettyDate(key) {
    const d = parseKey(key);
    const today = todayKey();
    if (key === today) return "Today";
    if (key === keyOffset(-1)) return "Yesterday";
    if (key === keyOffset(1)) return "Tomorrow";
    return d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
  }

  /* ------------------------- seed ------------------------- */
  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function scheduleOf(habit) {
    const days = habit && habit.activeDays;
    return Array.isArray(days) && days.length ? days : [0, 1, 2, 3, 4, 5, 6];
  }

  function isScheduledOn(days, key) {
    return scheduleOf({ activeDays: days }).includes(parseKey(key).getDay());
  }

  function buildLogs(def) {
    const logs = {};
    const span = 130;

    for (let i = span; i >= 1; i--) {
      const key = keyOffset(-i);
      if (!isScheduledOn(def.activeDays, key)) continue;

      if (Math.random() < def.chance) {
        logs[key] = def.partial ? randInt(5, def.target) : def.target;
      } else if (def.partial && Math.random() < 0.55) {
        logs[key] = randInt(2, 4);
      }
    }

    // Guarantee a believable current streak so the demo looks alive.
    let remaining = def.forceStreak || 0;
    for (let i = 1; i <= span && remaining > 0; i++) {
      const key = keyOffset(-i);
      if (!isScheduledOn(def.activeDays, key)) continue;
      logs[key] = def.target;
      remaining--;
    }
    return logs;
  }

  const SEED_DEFS = [
    {
      id: "morning-run",
      title: "Morning Run",
      note: "Easy 20–30 minute run before breakfast.",
      intent: "Build a Habit",
      category: "EXERCISE",
      target: 1,
      unit: "run",
      icon: "run",
      color: "#12b886",
      type: "good",
      activeDays: [1, 3, 5],
      chance: 0.82,
      forceStreak: 24
    },
    {
      id: "workout-routine",
      title: "Workout Routine",
      note: "Strength session at the gym.",
      intent: "Build a Habit",
      category: "EXERCISE",
      target: 1,
      unit: "session",
      icon: "dumbbell",
      color: "#4f9dff",
      type: "good",
      activeDays: [1, 2, 4, 5],
      chance: 0.72,
      forceStreak: 3
    },
    {
      id: "drink-water",
      title: "Drink 8 Glasses",
      note: "Stay hydrated throughout the day.",
      intent: "Build a Habit",
      category: "HEALTH",
      target: 8,
      unit: "glasses",
      icon: "droplet",
      color: "#22c1c3",
      type: "good",
      activeDays: [0, 1, 2, 3, 4, 5, 6],
      chance: 0.86,
      forceStreak: 6,
      partial: true
    },
    {
      id: "quit-scrolling",
      title: "Quit Doomscrolling",
      note: "Block selected scrolling apps during protected time.",
      intent: "Quit a Habit",
      category: "SCREEN TIME",
      target: 1,
      unit: "day",
      icon: "phone-off",
      color: "#f05a5a",
      type: "quit",
      activeDays: [0, 1, 2, 3, 4, 5, 6],
      chance: 0.74,
      forceStreak: 9
    },
    {
      id: "meditate",
      title: "Meditate 10 min",
      note: "A short breathing session to reset.",
      intent: "Build a Habit",
      category: "MINDFULNESS",
      target: 1,
      unit: "session",
      icon: "lotus",
      color: "#a78bfa",
      type: "good",
      activeDays: [0, 1, 2, 3, 4, 5, 6],
      chance: 0.66,
      forceStreak: 4
    },
    {
      id: "read-pages",
      title: "Read 20 Pages",
      note: "Fiction before bed, no phone.",
      intent: "Build a Habit",
      category: "LEARNING",
      target: 1,
      unit: "chapter",
      icon: "book",
      color: "#f0b429",
      type: "good",
      activeDays: [0, 1, 2, 3, 4, 5, 6],
      chance: 0.6,
      forceStreak: 2
    }
  ];

  function createHabit(def, createdAt) {
    return {
      id: def.id || "h-" + Math.random().toString(36).slice(2, 8),
      title: def.title,
      note: def.note || "",
      intent: def.intent || "Build a Habit",
      category: def.category || "GENERAL",
      target: Number(def.target) || 1,
      unit: def.unit || "check",
      icon: def.icon || "target",
      color: def.color || PALETTE[0],
      type: def.type || "good",
      activeDays: def.activeDays || [0, 1, 2, 3, 4, 5, 6],
      createdAt: createdAt || keyOffset(-120),
      logs: def.logs || {}
    };
  }

  function defaultBlock() {
    return {
      apps: ["tiktok", "instagram", "youtube"],
      window: "bedtime",
      custom: { start: "22:00", end: "07:00" },
      days: [0, 1, 2, 3, 4, 5, 6],
      type: "quit",
      active: true,
      step: 1
    };
  }

  function createState() {
    const createdAt = keyOffset(-130);
    return {
      version: 1,
      demo: true,
      user: {
        name: "Mary",
        theme: "dark",
        pro: true,
        reminders: true,
        weekStart: 1,
        reviewCard: true,
        streakGuard: true
      },
      habits: SEED_DEFS.map((def) => createHabit(Object.assign({}, def, { logs: buildLogs(def) }), createdAt)),
      block: defaultBlock(),
      focus: null,
      updatedAt: Date.now()
    };
  }

  /* A brand-new account: starter habits, but no history at all, so
     progress genuinely begins on day one. */
  function freshState(name) {
    const today = todayKey();
    const next = createState();
    next.demo = false;
    if (name && String(name).trim()) next.user.name = String(name).trim();
    next.habits = SEED_DEFS.map((def) => createHabit(Object.assign({}, def, { logs: {} }), today));
    next.focus = null;
    next.updatedAt = Date.now();
    return next;
  }

  /* ------------------------- load / save ------------------------- */
  function migrate(raw) {
    const next = Object.assign(createState(), raw);
    next.user = Object.assign(
      { name: "Mary", theme: "dark", pro: true, reminders: true, weekStart: 1, reviewCard: true, streakGuard: true },
      raw.user || {}
    );
    next.habits = (raw.habits || []).map((h) => createHabit(h, h.createdAt));
    next.block = Object.assign(defaultBlock(), raw.block || {});
    next.focus = raw.focus || null;
    return next;
  }

  function read() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.habits)) return migrate(parsed);
      }
    } catch (err) {
      /* corrupted storage — fall through to fresh state */
    }
    const fresh = createState();
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    } catch (err) {}
    return fresh;
  }

  let state = read();

  function save() {
    state.updatedAt = Date.now();
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      /* storage might be full / disabled — app keeps working in memory */
    }
    if (typeof window.habitFlowAfterSave === "function") {
      try {
        window.habitFlowAfterSave(state);
      } catch (err) {}
    }
  }

  function replaceState(next) {
    if (!next || !Array.isArray(next.habits)) return false;
    state = migrate(next);
    save();
    return true;
  }

  function reset() {
    state = createState();
    save();
    return state;
  }

  /* ------------------------- habit helpers ------------------------- */
  const habits = () => state.habits;
  const habit = (id) => state.habits.find((h) => h.id === id);

  function count(h, key) {
    if (!h || !h.logs) return 0;
    return Number(h.logs[key]) || 0;
  }

  function isScheduled(h, key) {
    return scheduleOf(h).includes(parseKey(key).getDay());
  }

  function isComplete(h, key) {
    return isScheduled(h, key) && count(h, key) >= h.target;
  }

  function setCount(id, key, value) {
    const h = habit(id);
    if (!h) return;
    const max = h.target;
    const next = Math.max(0, Math.min(max, Number(value) || 0));
    if (next <= 0) delete h.logs[key];
    else h.logs[key] = next;
    save();
  }

  function increment(id, key, delta) {
    const h = habit(id);
    if (!h) return;
    setCount(id, key, count(h, key) + delta);
  }

  function addHabit(input) {
    const def = Object.assign(
      {
        title: "New habit",
        intent: "Build a Habit",
        category: "GENERAL",
        target: 1,
        unit: "check",
        icon: "target",
        color: PALETTE[state.habits.length % PALETTE.length],
        type: "good",
        activeDays: [0, 1, 2, 3, 4, 5, 6]
      },
      input
    );
    const created = createHabit(def, todayKey());
    state.habits.unshift(created);
    save();
    return created;
  }

  function updateHabit(id, patch) {
    const h = habit(id);
    if (!h) return null;
    Object.assign(h, patch);
    save();
    return h;
  }

  function removeHabit(id) {
    state.habits = state.habits.filter((h) => h.id !== id);
    save();
  }

  /* ------------------------- stats ------------------------- */
  function streak(h) {
    if (!h) return 0;
    let total = 0;
    for (let i = 0; i < 3650; i++) {
      const key = keyOffset(-i);
      if (!isScheduled(h, key)) continue;
      if (isComplete(h, key)) {
        total++;
      } else if (i === 0) {
        continue; // today still has time left — don't break the streak yet
      } else {
        break;
      }
    }
    return total;
  }

  function longestStreak(h) {
    if (!h) return 0;
    let best = 0;
    let run = 0;
    const start = parseKey(h.createdAt || keyOffset(-130));
    const end = todayKey();
    for (let d = atNoon(start); keyOf(d) <= end; d = shiftDays(1, d)) {
      const key = keyOf(d);
      if (!isScheduled(h, key)) continue;
      if (count(h, key) >= h.target) {
        run++;
        if (run > best) best = run;
      } else {
        run = 0;
      }
    }
    return best;
  }

  function dayProgress(key) {
    const list = state.habits.filter((h) => isScheduled(h, key));
    const done = list.filter((h) => isComplete(h, key)).length;
    return { done, total: list.length, pct: list.length ? done / list.length : 0 };
  }

  function dayStatus(key) {
    const { done, total } = dayProgress(key);
    if (!total) return "none";
    if (done === total) return "complete";
    const started = state.habits.filter((h) => isScheduled(h, key) && count(h, key) > 0).length;
    return started > 0 ? "partial" : "none";
  }

  function rate(h, days) {
    let done = 0;
    let total = 0;
    for (let i = days - 1; i >= 0; i--) {
      const key = keyOffset(-i);
      if (!isScheduled(h, key)) continue;
      total++;
      if (count(h, key) >= h.target) done++;
    }
    return { done, total, pct: total ? Math.round((done / total) * 100) : 0 };
  }

  function bestDay(h) {
    const totals = [0, 0, 0, 0, 0, 0, 0];
    const wins = [0, 0, 0, 0, 0, 0, 0];
    for (let i = 120; i >= 0; i--) {
      const key = keyOffset(-i);
      if (!isScheduled(h, key)) continue;
      const wd = parseKey(key).getDay();
      totals[wd]++;
      if (count(h, key) >= h.target) wins[wd]++;
    }
    let bestIdx = -1;
    let bestRatio = -1;
    totals.forEach((t, idx) => {
      if (!t) return;
      const ratio = wins[idx] / t;
      if (ratio > bestRatio) {
        bestRatio = ratio;
        bestIdx = idx;
      }
    });
    return bestIdx === -1 ? "—" : DAY_NAMES[bestIdx];
  }

  function daysDone(h) {
    return Object.keys(h.logs || {}).filter((k) => Number(h.logs[k]) >= h.target).length;
  }

  function daysScheduled(h) {
    let total = 0;
    const start = parseKey(h.createdAt || keyOffset(-130));
    for (let d = atNoon(start); keyOf(d) <= todayKey(); d = shiftDays(1, d)) {
      if (isScheduled(h, keyOf(d))) total++;
    }
    return total;
  }

  function badges(h) {
    const best = longestStreak(h);
    return BADGE_TIERS.map((tier) => ({
      ...tier,
      earned: best >= tier.days,
      progress: Math.min(1, best / tier.days)
    }));
  }

  function allBadges() {
    let earned = 0;
    state.habits.forEach((h) => {
      earned += badges(h).filter((b) => b.earned).length;
    });
    return { earned, total: state.habits.length * BADGE_TIERS.length };
  }

  function overview(days) {
    const range = days || 30;
    let done = 0;
    let total = 0;
    let checkins = 0;
    state.habits.forEach((h) => {
      const r = rate(h, range);
      done += r.done;
      total += r.total;
      checkins += r.done;
    });
    return {
      pct: total ? Math.round((done / total) * 100) : 0,
      done,
      total,
      checkins,
      habits: state.habits.length
    };
  }

  function typeSplit(days) {
    const range = days || 30;
    const groups = { good: { done: 0, total: 0, count: 0 }, quit: { done: 0, total: 0, count: 0 } };
    state.habits.forEach((h) => {
      const bucket = h.type === "quit" ? groups.quit : groups.good;
      const r = rate(h, range);
      bucket.done += r.done;
      bucket.total += r.total;
      bucket.count++;
    });
    return {
      good: { ...groups.good, pct: groups.good.total ? Math.round((groups.good.done / groups.good.total) * 100) : 0 },
      quit: { ...groups.quit, pct: groups.quit.total ? Math.round((groups.quit.done / groups.quit.total) * 100) : 0 }
    };
  }

  function bestStreak() {
    return state.habits.reduce((best, h) => Math.max(best, longestStreak(h)), 0);
  }

  /* 90-day contribution grid: 13 columns of 7 days, Sunday-first */
  function contribution(h, weeks) {
    const cols = weeks || 13;
    const today = atNoon(new Date());
    const endOfWeek = shiftDays(6 - today.getDay(), today);
    const start = shiftDays(-(cols * 7 - 1), endOfWeek);
    const cells = [];
    for (let i = 0; i < cols * 7; i++) {
      const key = keyOf(shiftDays(i, start));
      const value = count(h, key);
      const ratio = h.target ? value / h.target : 0;
      let level = 0;
      if (value > 0) level = ratio >= 1 ? 4 : ratio >= 0.66 ? 3 : ratio >= 0.33 ? 2 : 1;
      cells.push({ key, value, level, future: key > keyOf(today), scheduled: isScheduled(h, key) });
    }
    return { cells, weeks: cols };
  }

  function heatCells(h, days) {
    const out = [];
    for (let i = days - 1; i >= 0; i--) {
      const key = keyOffset(-i);
      const value = count(h, key);
      const ratio = h.target ? value / h.target : 0;
      let level = 0;
      if (value > 0) level = ratio >= 1 ? 4 : ratio >= 0.66 ? 3 : ratio >= 0.33 ? 2 : 1;
      out.push({ key, value, level, scheduled: isScheduled(h, key) });
    }
    return out;
  }

  /* ------------------------- focus ------------------------- */
  function saveFocus(focus) {
    state.focus = focus;
    save();
  }

  /* ------------------------- app block ------------------------- */
  function saveBlock(patch) {
    state.block = Object.assign(state.block, patch);
    save();
    return state.block;
  }

  /* ------------------------- export ------------------------- */
  function exportJSON() {
    return JSON.stringify(state, null, 2);
  }

  window.HF = {
    STORAGE_KEY,
    BADGE_TIERS,
    PALETTE,
    CATEGORIES,
    DAY_NAMES,
    DAY_SHORT,

    // state
    get state() {
      return state;
    },
    save,
    reset,
    replaceState,
    freshState,
    exportJSON,

    // dates
    today: todayKey,
    keyOf,
    parseKey,
    keyOffset,
    shiftDays,
    atNoon,
    monthLabel,
    prettyDate,

    // habits
    habits,
    habit,
    addHabit,
    updateHabit,
    removeHabit,
    scheduleOf,
    isScheduled,

    // logs
    count,
    isComplete,
    setCount,
    increment,

    // stats
    streak,
    longestStreak,
    dayProgress,
    dayStatus,
    rate,
    bestDay,
    daysDone,
    daysScheduled,
    badges,
    allBadges,
    overview,
    typeSplit,
    bestStreak,
    contribution,
    heatCells,

    // settings
    saveFocus,
    saveBlock
  };
})(window);
