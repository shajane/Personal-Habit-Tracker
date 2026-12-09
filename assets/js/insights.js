/* =========================================================
   Insights — good/quit split, per-habit detail, heatmap
   ========================================================= */
(function () {
  "use strict";

  const $ = (sel, root) => (root || document).querySelector(sel);
  const { icon, ring, escapeHTML } = UI;

  UI.initChrome("insights");

  const RANGE_LABEL = { 7: "Last 7 days", 30: "Last 30 days", 90: "Last 90 days" };

  let range = 30;
  let selectedId = HF.habits()[0] ? HF.habits()[0].id : null;
  let query = "";

  const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

  function selectedHabit() {
    return HF.habit(selectedId) || HF.habits()[0] || null;
  }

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
    const older = windowRate(habit, range - 1, half).pct;
    const recent = windowRate(habit, half - 1, 0).pct;
    const delta = recent - older;
    if (delta >= 8) return { dir: "up", label: "Improving" };
    if (delta <= -8) return { dir: "down", label: "Slipping" };
    return { dir: "flat", label: "Steady" };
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

    $("#total-habits").textContent = totals.habits;
    $("#total-foot").textContent = `Best streak across habits: ${plural(HF.bestStreak(), "day")}`;

    $("#range-label").textContent = RANGE_LABEL[range] || `Last ${range} days`;
  }

  function renderChips() {
    const wrap = $("#habit-chips");
    const filtered = HF.habits().filter((habit) => habit.title.toLowerCase().includes(query));

    if (!filtered.length) {
      wrap.innerHTML = '<span class="tiny dim" style="padding: 6px 2px">No habits match that search.</span>';
      return;
    }

    wrap.innerHTML = filtered
      .map(
        (habit) => `
        <button type="button" class="chip ${habit.id === selectedId ? "is-active" : ""}" data-habit="${habit.id}">
          <span data-habit-icon="${habit.icon}"></span>
          ${escapeHTML(habit.title)}
        </button>`
      )
      .join("");

    wrap.querySelectorAll("[data-habit-icon]").forEach((slot) => {
      slot.innerHTML = icon(slot.getAttribute("data-habit-icon"), 13);
    });
  }

  function renderDetail() {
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
    const habit = selectedHabit();
    const wrap = $("#heatmap");
    const months = $("#month-row");

    if (!habit) {
      wrap.innerHTML = "";
      months.innerHTML = "";
      return;
    }

    const { cells } = HF.contribution(habit, 13);
    wrap.innerHTML = cells
      .map((cell) => {
        if (cell.future) return '<span class="future"></span>';
        if (!cell.scheduled && !cell.value) return '<span class="rest"></span>';
        return `<span class="l${cell.level}" title="${cell.key} · ${cell.value}/${habit.target}"></span>`;
      })
      .join("");

    $("#heat-sub").innerHTML = `Day-by-day history for <strong style="color:var(--text)">${escapeHTML(habit.title)}</strong> — last 13 weeks.`;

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
