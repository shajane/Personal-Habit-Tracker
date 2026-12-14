/* =========================================================
   Focus timer — persistent countdown with presets
   ========================================================= */
(function () {
  "use strict";

  const $ = (sel) => document.querySelector(sel);
  const { icon, escapeHTML, toast, inkFor } = UI;

  UI.initChrome("focus");

  const CIRCUMFERENCE = 2 * Math.PI * 108;
  const SESSION_KEY = "habitflow.sessions";
  const params = new URLSearchParams(window.location.search);

  let habitId = params.get("habit") || (HF.habits()[0] && HF.habits()[0].id) || null;
  let duration = 25 * 60;
  let remaining = duration;
  let running = false;
  let endAt = 0;
  let ticker = null;
  let finished = false;

  $("#clock-arc").style.strokeDasharray = CIRCUMFERENCE.toFixed(2);

  const pad = (n) => String(n).padStart(2, "0");

  function format(seconds) {
    const safe = Math.max(0, Math.floor(seconds));
    const mins = Math.floor(safe / 60);
    const secs = safe % 60;
    return `${pad(mins)}:${pad(secs)}`;
  }

  function currentHabit() {
    return HF.habit(habitId) || HF.habits()[0] || null;
  }

  function stopTicker() {
    if (ticker) clearInterval(ticker);
    ticker = null;
  }

  function startTicker() {
    stopTicker();
    ticker = setInterval(tick, 250);
  }

  function persist() {
    HF.saveFocus({
      habitId,
      duration,
      remaining,
      endAt,
      running,
      updatedAt: Date.now()
    });
  }

  function paintClock() {
    const clock = $("#clock-time");
    clock.textContent = format(remaining);
    $("#clock-total").textContent = `/ ${format(duration)}`;

    const ratio = duration ? Math.min(1, Math.max(0, remaining / duration)) : 0;
    const arc = $("#clock-arc");
    arc.style.strokeDashoffset = (CIRCUMFERENCE * (1 - ratio)).toFixed(2);
    arc.style.stroke = remaining <= 60 && remaining > 0 ? "var(--amber)" : "var(--brand)";

    document.title = running ? `${format(remaining)} · HabitFlow` : "Focus timer · HabitFlow";
  }

  function paintButton() {
    const label = running ? "Pause" : finished ? "Start again" : remaining < duration ? "Resume" : "Start";
    $("#btn-toggle").innerHTML = `${icon(running ? "pause" : "play", 16)} ${label}`;
    $("#btn-toggle").classList.toggle("btn-primary", !running);
  }

  function tick() {
    remaining = Math.max(0, Math.round((endAt - Date.now()) / 1000));
    paintClock();
    if (remaining <= 0) {
      running = false;
      finished = true;
      stopTicker();
      addSession();
      paintButton();
      persist();
      toast("Session complete — nice work. Log the check-in when you are ready.");
      $("#focus-note").textContent = "Focus session finished. Add the check-in below to feed your streak.";
    }
  }

  function setDuration(minutes, options) {
    const opts = options || {};
    duration = Math.max(1, Math.min(180, Math.round(minutes))) * 60;
    remaining = duration;
    running = false;
    finished = false;
    stopTicker();
    paintClock();
    paintButton();
    persist();
    $("#focus-note").textContent = "Close the other tabs. One habit, one block of time.";
    if (!opts.silent) {
      document.querySelectorAll(".preset").forEach((el) => el.classList.remove("is-active"));
    }
  }

  function start() {
    if (finished) {
      remaining = duration;
      finished = false;
    }
    if (remaining <= 0) return;
    endAt = Date.now() + remaining * 1000;
    running = true;
    startTicker();
    paintButton();
    persist();
  }

  function pause() {
    remaining = Math.max(0, Math.round((endAt - Date.now()) / 1000));
    running = false;
    stopTicker();
    paintClock();
    paintButton();
    persist();
  }

  function reset() {
    running = false;
    finished = false;
    stopTicker();
    remaining = duration;
    paintClock();
    paintButton();
    persist();
  }

  /* ------------------------- habit chips ------------------------- */
  function renderHabits() {
    const wrap = $("#focus-habits");
    if (!HF.habits().length) {
      wrap.innerHTML = '<a class="chip is-active" href="dashboard.html">Add a habit first</a>';
      return;
    }
    wrap.innerHTML = HF.habits()
      .map((habit) => {
        const color = habit.color || HF.PALETTE[0];
        return `
        <button type="button" class="chip ${habit.id === habitId ? "is-active" : ""}" data-habit="${habit.id}" style="--habit-color:${color};--habit-ink:${inkFor(color)}">
          ${escapeHTML(habit.title)}
        </button>`;
      })
      .join("");
  }

  $("#focus-habits").addEventListener("click", (event) => {
    const chip = event.target.closest("[data-habit]");
    if (!chip) return;
    habitId = chip.dataset.habit;
    renderHabits();
    reset();
    toast(`Focusing on ${(HF.habit(habitId) || {}).title || "habit"}`);
  });

  /* ------------------------- presets ------------------------- */
  $("#presets").addEventListener("click", (event) => {
    const customBtn = event.target.closest("#custom-preset");
    if (customBtn) {
      const wrap = $("#custom-wrap");
      wrap.style.display = wrap.style.display === "none" || !wrap.style.display ? "flex" : "none";
      if (wrap.style.display === "flex") $("#custom-min").focus();
      return;
    }
    const btn = event.target.closest("[data-min]");
    if (!btn) return;
    document.querySelectorAll(".preset").forEach((el) => el.classList.toggle("is-active", el === btn));
    setDuration(Number(btn.dataset.min), { silent: true });
  });

  $("#custom-apply").addEventListener("click", () => {
    const minutes = Number($("#custom-min").value) || 90;
    setDuration(minutes);
    document.querySelectorAll(".preset").forEach((el) => el.classList.remove("is-active"));
    $("#custom-preset").classList.add("is-active");
  });

  /* ------------------------- controls ------------------------- */
  $("#btn-toggle").addEventListener("click", () => {
    if (running) pause();
    else start();
  });

  $("#btn-reset").addEventListener("click", reset);

  $("#btn-log").addEventListener("click", () => {
    const habit = currentHabit();
    if (!habit) {
      toast("Add a habit on the dashboard first.", "error");
      return;
    }
    if (!HF.isScheduled(habit, HF.today())) {
      toast(`${habit.title} is resting today.`, "error");
      return;
    }
    if (HF.count(habit, HF.today()) >= habit.target) {
      toast(`${habit.title} is already complete today.`);
      return;
    }
    HF.increment(habit.id, HF.today(), 1);
    toast(`Check-in logged — ${HF.count(habit, HF.today())}/${habit.target} today.`);
    $("#focus-note").textContent = `${habit.title}: ${HF.count(habit, HF.today())}/${habit.target} logged today.`;
  });

  /* ------------------------- sessions ------------------------- */
  function loadSessions() {
    try {
      const raw = JSON.parse(localStorage.getItem(SESSION_KEY) || "[]");
      return Array.isArray(raw) ? raw : [];
    } catch (err) {
      return [];
    }
  }

  function addSession() {
    const habit = currentHabit();
    const list = loadSessions();
    list.unshift({
      habitId: habit ? habit.id : null,
      title: habit ? habit.title : "Focus session",
      minutes: Math.round(duration / 60),
      at: Date.now()
    });
    try {
      localStorage.setItem(SESSION_KEY, JSON.stringify(list.slice(0, 24)));
    } catch (err) {}
    renderSessions();
  }

  function timeAgo(ts) {
    const diff = Math.round((Date.now() - ts) / 60000);
    if (diff < 1) return "just now";
    if (diff < 60) return `${diff} min ago`;
    const hours = Math.round(diff / 60);
    if (hours < 24) return `${hours}h ago`;
    return HF.parseKey(HF.keyOf(new Date(ts))).toLocaleDateString("en-US", { month: "short", day: "numeric" });
  }

  function renderSessions() {
    const list = loadSessions();
    const wrap = $("#sessions");
    const todayCount = list.filter((session) => HF.keyOf(new Date(session.at)) === HF.today()).length;
    $("#session-count").textContent = `${todayCount} today`;

    if (!list.length) {
      wrap.innerHTML = '<p class="small muted">No sessions yet. Your finished focus blocks will appear here.</p>';
      return;
    }

    wrap.innerHTML = list
      .slice(0, 5)
      .map(
        (session) => `
        <div class="session-item">
          <span class="si-ic">${icon("timer", 15)}</span>
          <span class="si-copy">
            <strong>${escapeHTML(session.title)}</strong>
            <span>${session.minutes} min · ${timeAgo(session.at)}</span>
          </span>
          ${icon("check", 14)}
        </div>`
      )
      .join("");
  }

  /* ------------------------- restore ------------------------- */
  function restore() {
    const saved = HF.state.focus;
    if (!saved || !saved.duration) return;

    if (saved.habitId && HF.habit(saved.habitId)) habitId = saved.habitId;
    duration = Number(saved.duration) || duration;

    if (saved.running && saved.endAt) {
      const left = Math.round((saved.endAt - Date.now()) / 1000);
      if (left > 0) {
        remaining = left;
        endAt = saved.endAt;
        running = true;
        startTicker();
      } else {
        remaining = 0;
        finished = true;
      }
    } else {
      remaining = Math.max(0, Math.min(duration, Number(saved.remaining) || 0));
    }

    const minutes = Math.round(duration / 60);
    document.querySelectorAll("[data-min]").forEach((el) => {
      el.classList.toggle("is-active", Number(el.dataset.min) === minutes);
    });
    if (![15, 25, 45, 60].includes(minutes)) {
      $("#custom-preset").classList.add("is-active");
      $("#custom-min").value = minutes;
    }
  }

  /* ------------------------- init ------------------------- */
  restore();
  renderHabits();
  renderSessions();
  paintClock();
  paintButton();

  window.addEventListener("beforeunload", persist);
})();
