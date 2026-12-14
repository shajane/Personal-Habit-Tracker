/* =========================================================
   Insights — good/quit split, per-habit detail, heatmap
   ========================================================= */
(function () {
  "use strict";

  const $ = (sel, root) => (root || document).querySelector(sel);
  const { icon, ring, escapeHTML, inkFor } = UI;

  UI.initChrome("insights");

  const RANGE_LABEL = { 7: "Last 7 days", 30: "Last 30 days", 90: "Last 90 days" };
  const OVERALL = "overall";

  let range = 30;
  let selectedId = HF.habits().length ? OVERALL : null;
  let query = "";

  const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

  function selectedHabit() {
    return HF.habit(selectedId) || HF.habits()[0] || null;
  }

  const bestCurrentStreak = () =>
    HF.habits().reduce((best, habit) => Math.max(best, HF.streak(habit)), 0);

  /* completion rate over a window (daysAgoFrom is the oldest offset) */
  function windowRate(habit, fromDaysAgo, toDaysAgo) {
    let done = 0;
    let total = 0;
    for (let i = fromDaysAgo; i >= toDaysAgo; i--) {
      const key = HF.keyOffset(-i);
      if (!HF.isScheduled(habit, key)) continue;
      total++;
      if (HF.count(habit, key) >= habit.target) done++;
    }
    return { done, total, pct: total ? Math.round((done / total) * 100) : 0 };
  }

  function trendFor(habit) {
    const half = Math.max(3, Math.floor(range / 2));
    return trendBetween(windowRate(habit, range - 1, half).pct, windowRate(habit, half - 1, 0).pct);
  }

  function trendBetween(older, recent) {
    const delta = recent - older;
    if (delta >= 8) return { dir: "up", label: "Improving" };
    if (delta <= -8) return { dir: "down", label: "Slipping" };
    return { dir: "flat", label: "Steady" };
  }

  /* every habit combined, over an offset window */
  function overallRate(fromDaysAgo, toDaysAgo) {
    const sum = { done: 0, total: 0 };
    HF.habits().forEach((habit) => {
      const r = windowRate(habit, fromDaysAgo, toDaysAgo);
      sum.done += r.done;
      sum.total += r.total;
    });
    return { ...sum, pct: sum.total ? Math.round((sum.done / sum.total) * 100) : 0 };
  }

  function overallTrend() {
    const half = Math.max(3, Math.floor(range / 2));
    return trendBetween(overallRate(range - 1, half).pct, overallRate(half - 1, 0).pct);
  }

  /* Every habit merged into one 13-week grid: completed vs scheduled habits per day. */
  function overallContribution(weeks) {
    const habits = HF.habits();
    if (!habits.length) return { cells: [] };

    const merged = new Map();
    habits.forEach((habit) => {
      HF.contribution(habit, weeks).cells.forEach((cell) => {
        const row = merged.get(cell.key) || { key: cell.key, done: 0, target: 0, future: cell.future };
        if (cell.scheduled) row.target++;
        if (cell.scheduled && cell.value >= habit.target) row.done++;
        merged.set(cell.key, row);
      });
    });

    const cells = Array.from(merged.values()).map((row) => {
      const ratio = row.target ? row.done / row.target : 0;
      let level = 0;
      if (row.done > 0) level = ratio >= 1 ? 4 : ratio >= 0.66 ? 3 : ratio >= 0.33 ? 2 : 1;
      return { ...row, value: row.done, level, scheduled: row.target > 0 };
    });

    return { cells };
  }

  function renderSummary() {
    const split = HF.typeSplit(range);
    const totals = HF.overview(range);

    $("#good-count").textContent = `(${split.good.count})`;
    $("#good-pct").textContent = `${split.good.pct}%`;
    $("#good-bar").style.width = `${split.good.pct}%`;
    $("#good-foot").textContent = `${split.good.done} of ${split.good.total} scheduled days`;

    $("#quit-count").textContent = `(${split.quit.count})`;
    $("#quit-pct").textContent = `${split.quit.pct}%`;
    $("#quit-bar").style.width = `${split.quit.pct}%`;
    $("#quit-foot").textContent = `${split.quit.done} of ${split.quit.total} scheduled days`;

    $("#overall-count").textContent = `(${totals.habits})`;
    $("#overall-pct").textContent = `${totals.pct}%`;
    $("#overall-bar").style.width = `${totals.pct}%`;
    $("#total-foot").textContent = `${plural(totals.habits, "habit")} · best streak ${plural(HF.bestStreak(), "day")}`;

    $("#range-label").textContent = RANGE_LABEL[range] || `Last ${range} days`;
  }

  function renderChips() {
    const wrap = $("#habit-chips");
    const hasHabits = HF.habits().length > 0;
    const filtered = HF.habits().filter((habit) => habit.title.toLowerCase().includes(query));

    if (!hasHabits) {
      wrap.innerHTML = '<span class="tiny dim" style="padding: 6px 2px">No habits yet — add one on the dashboard.</span>';
      return;
    }

    const overallChip = `<button type="button" class="chip chip--overall ${selectedId === OVERALL ? "is-active" : ""}" data-habit="${OVERALL}" style="--habit-color:var(--brand);--habit-ink:#fff">
           <span data-habit-icon="layers"></span>
           Overall
         </button>`;

    wrap.innerHTML =
      overallChip +
      filtered
        .map((habit) => {
          const color = habit.color || HF.PALETTE[0];
          return `
        <button type="button" class="chip ${habit.id === selectedId ? "is-active" : ""}" data-habit="${habit.id}" style="--habit-color:${color};--habit-ink:${inkFor(color)}">
          <span data-habit-icon="${habit.icon}"></span>
          ${escapeHTML(habit.title)}
        </button>`;
        })
        .join("") +
      (!filtered.length
        ? '<span class="tiny dim" style="padding: 6px 2px">No habits match that search.</span>'
        : "");

    wrap.querySelectorAll("[data-habit-icon]").forEach((slot) => {
      slot.innerHTML = icon(slot.getAttribute("data-habit-icon"), 13);
    });
  }

  function renderOverallDetail() {
    const panel = $("#detail");
    const totals = HF.overview(range);
    const trend = overallTrend();
    const current = bestCurrentStreak();

    panel.innerHTML = `
      <div class="detail-left">
        ${ring(
          totals.pct / 100,
          "var(--brand)",
          `<strong style="font-size:1.35rem;letter-spacing:-.03em">${totals.pct}%</strong><span style="font-size:.6rem;font-weight:600;color:var(--muted)">${totals.done}/${totals.total} days</span>`,
          { size: 128, stroke: 9 }
        )}
        <h3>Overall</h3>
        <p class="sub">${plural(totals.habits, "habit")} combined · ${RANGE_LABEL[range] || `Last ${range} days`}</p>
        <span class="trend ${trend.dir}">
          ${icon(trend.dir === "up" ? "trend-up" : trend.dir === "down" ? "trend-down" : "chart", 12)}
          ${trend.label}
        </span>
      </div>

      <div>
        <div class="kv-grid">
          <div class="kv"><span>Best current streak</span><strong>${plural(current, "day")}</strong></div>
          <div class="kv"><span>Longest streak</span><strong>${plural(HF.bestStreak(), "day")}</strong></div>
          <div class="kv"><span>Check-ins</span><strong>${totals.checkins}</strong></div>
          <div class="kv"><span>Habits tracked</span><strong>${totals.habits}</strong></div>
        </div>
        <p class="small muted" style="margin-top: 12px">
          Your combined completion rate across every habit. Rest days never count against you.
        </p>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">
          <a class="btn btn-ghost btn-sm" href="dashboard.html">${icon("home", 14)} Open dashboard</a>
          <span class="pill pill--muted">${RANGE_LABEL[range] || `Last ${range} days`}</span>
        </div>
      </div>
    `;
  }

  function renderDetail() {
    if (selectedId === OVERALL) {
      renderOverallDetail();
      return;
    }

    const habit = selectedHabit();
    const panel = $("#detail");

    if (!habit) {
      panel.innerHTML = '<div class="empty"><strong>No habits yet</strong>Add a habit on the dashboard to see insights.</div>';
      return;
    }

    const stat = HF.rate(habit, range);
    const trend = trendFor(habit);
    const current = HF.streak(habit);
    const longest = HF.longestStreak(habit);
    const allTime = HF.daysDone(habit);

    panel.innerHTML = `
      <div class="detail-left">
        ${ring(
          stat.pct / 100,
          habit.color,
          `<strong style="font-size:1.35rem;letter-spacing:-.03em">${stat.pct}%</strong><span style="font-size:.6rem;font-weight:600;color:var(--muted)">${stat.done}/${stat.total} days</span>`,
          { size: 128, stroke: 9 }
        )}
        <h3>${escapeHTML(habit.title)}</h3>
        <p class="sub">${escapeHTML(habit.intent)} · ${escapeHTML(habit.category)}</p>
        <span class="trend ${trend.dir}">
          ${icon(trend.dir === "up" ? "trend-up" : trend.dir === "down" ? "trend-down" : "chart", 12)}
          ${trend.label}
        </span>
      </div>

      <div>
        <div class="kv-grid">
          <div class="kv"><span>Current streak</span><strong>${plural(current, "day")}</strong></div>
          <div class="kv"><span>Longest streak</span><strong>${plural(longest, "day")}</strong></div>
          <div class="kv"><span>Completed days</span><strong>${allTime}</strong></div>
          <div class="kv"><span>Best day</span><strong>${HF.bestDay(habit)}</strong></div>
        </div>
        <p class="small muted" style="margin-top: 12px">
          ${escapeHTML(habit.note || "No description yet.")}
        </p>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">
          <a class="btn btn-ghost btn-sm" href="focus.html?habit=${encodeURIComponent(habit.id)}">${icon("timer", 14)} Focus on this</a>
          <span class="pill pill--muted">${HF.scheduleOf(habit).length === 7 ? "Every day" : HF.scheduleOf(habit).map((d) => HF.DAY_SHORT[d]).join(", ")}</span>
        </div>
      </div>
    `;
  }

  function renderHeatmap() {
    const overall = selectedId === OVERALL;
    const habit = overall ? null : selectedHabit();
    const wrap = $("#heatmap");
    const months = $("#month-row");
    const panel = document.querySelector(".heatmap-panel");

    if (!overall && !habit) {
      wrap.innerHTML = "";
      months.innerHTML = "";
      return;
    }

    const cells = overall ? overallContribution(13).cells : HF.contribution(habit, 13).cells;
    if (panel) {
      if (overall) panel.style.removeProperty("--heat");
      else panel.style.setProperty("--heat", habit.color || HF.PALETTE[0]);
    }

    wrap.innerHTML = cells
      .map((cell) => {
        if (cell.future) return '<span class="future"></span>';
        if (!cell.scheduled && !cell.value) return '<span class="rest"></span>';
        const label = overall
          ? `${cell.value}/${cell.target} habits`
          : `${cell.value}/${habit.target}`;
        return `<span class="l${cell.level}" title="${cell.key} · ${label}"></span>`;
      })
      .join("");

    $("#heat-sub").innerHTML = overall
      ? 'All habits combined — <strong style="color:var(--text)">completed vs scheduled</strong> for the last 13 weeks.'
      : `Day-by-day history for <strong style="color:var(--text)">${escapeHTML(habit.title)}</strong> — last 13 weeks.`;

    const samples = [0, 28, 56, 84].map((index) => HF.parseKey(cells[index].key));
    months.innerHTML = samples.map((date) => `<span>${date.toLocaleDateString("en-US", { month: "short" })}</span>`).join("");
  }

  function renderAll() {
    renderSummary();
    renderChips();
    renderDetail();
    renderHeatmap();
  }

  /* ------------------------- events ------------------------- */
  $("#range-toggle").addEventListener("click", (event) => {
    const btn = event.target.closest("[data-range]");
    if (!btn) return;
    range = Number(btn.dataset.range);
    $("#range-toggle").querySelectorAll("button").forEach((el) => el.classList.toggle("is-active", el === btn));
    renderAll();
  });

  $("#habit-chips").addEventListener("click", (event) => {
    const chip = event.target.closest("[data-habit]");
    if (!chip) return;
    selectedId = chip.dataset.habit;
    renderChips();
    renderDetail();
    renderHeatmap();
  });

  $("#habit-search").addEventListener("input", (event) => {
    query = event.target.value.trim().toLowerCase();
    renderChips();
  });

  /* ------------------------- init ------------------------- */
  if (!selectedId) {
    const first = HF.habits()[0];
    selectedId = first ? first.id : null;
  }
  renderAll();
})();
