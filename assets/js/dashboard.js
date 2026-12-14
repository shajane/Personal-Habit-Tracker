/* =========================================================
   Dashboard — daily habits, date strip, week review, add form
   ========================================================= */
(function () {
  "use strict";

  const $ = (sel, root) => (root || document).querySelector(sel);
  const { icon, ring, escapeHTML, toast, inkFor } = UI;

  UI.initChrome("dashboard");

  const QUOTES = [
    "Consistency beats perfection.",
    "One day at a time — that's the whole trick.",
    "Small daily improvements lead to stunning results.",
    "Don't break the chain. Just show up today.",
    "You don't need motivation, you need a system.",
    "Missed yesterday? Start again today.",
    "Make it easy to start and hard to skip."
  ];

  const LAYOUT_KEY = "habitflow.layout";

  let selectedDate = HF.today();
  const weekStart = typeof HF.state.user.weekStart === "number" ? HF.state.user.weekStart : 1;
  const defaultStripOffset = () => -(((new Date().getDay() - weekStart + 7) % 7));
  let stripOffset = defaultStripOffset();
  let layout = localStorage.getItem(LAYOUT_KEY) === "grid" ? "grid" : "cards";
  let quoteIndex = 0;

  const form = {
    intent: "Build a Habit",
    days: [0, 1, 2, 3, 4, 5, 6],
    color: HF.PALETTE[0],
    icon: "target"
  };

  let editingId = null;

  const FORM_ICONS = ["target", "run", "dumbbell", "droplet", "phone-off", "lotus", "book", "heart", "sun", "moon", "flag", "zap", "shield", "clock"];

  /* ------------------------- helpers ------------------------- */
  const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

  function scheduleLabel(habit) {
    const days = HF.scheduleOf(habit);
    if (days.length === 7) return "Every day";
    return days
      .slice()
      .sort((a, b) => a - b)
      .map((d) => HF.DAY_SHORT[d])
      .join(", ");
  }

  function longDate(key) {
    return HF.parseKey(key).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
  }

  /* ------------------------- top bar ------------------------- */
  $("#greeting").textContent = UI.greeting();
  $("#hero-name").textContent = HF.state.user.name || "Friend";

  /* ------------------------- calendar strip ------------------------- */
  function renderCalendar() {
    const strip = $("#day-strip");
    strip.innerHTML = "";

    for (let i = 0; i < 7; i++) {
      const date = HF.shiftDays(stripOffset + i);
      const key = HF.keyOf(date);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "day-pill";
      if (key === selectedDate) btn.classList.add("is-selected");
      if (key === HF.today()) btn.classList.add("is-today");
      btn.setAttribute("aria-pressed", key === selectedDate ? "true" : "false");
      btn.setAttribute("aria-label", longDate(key));
      btn.innerHTML = `
        <span class="day-name">${date.toLocaleDateString("en-US", { weekday: "short" })}</span>
        <span class="day-num">${date.getDate()}</span>
        <i class="dot dot--${HF.dayStatus(key)}"></i>
      `;
      btn.addEventListener("click", () => {
        selectedDate = key;
        renderAll();
      });
      strip.appendChild(btn);
    }

    const middle = HF.shiftDays(stripOffset + 3);
    $("#cal-month").textContent = HF.monthLabel(middle);
    const first = HF.shiftDays(stripOffset);
    const last = HF.shiftDays(stripOffset + 6);
    $("#cal-range").textContent = `${first.toLocaleDateString("en-US", { month: "short", day: "numeric" })} – ${last.toLocaleDateString("en-US", { month: "short", day: "numeric" })}`;

    const active = strip.querySelector(".is-selected");
    if (active && active.scrollIntoView) {
      active.scrollIntoView({ block: "nearest", inline: "center" });
    }
  }

  /* ------------------------- habit cards ------------------------- */
  function habitCard(habit) {
    const editable = selectedDate === HF.today();
    const rest = !HF.isScheduled(habit, selectedDate);
    const value = HF.count(habit, selectedDate);
    const done = !rest && value >= habit.target;
    const pct = Math.min(1, value / (habit.target || 1));

    const card = document.createElement("article");
    card.className = "habit" + (rest ? " is-rest" : "") + (done ? " is-done" : "");
    card.setAttribute("data-habit-card", habit.id);
    card.style.setProperty("--habit-color", habit.color || HF.PALETTE[0]);
    card.style.setProperty("--habit-ink", inkFor(habit.color));

    const statusPill = rest
      ? '<span class="pill pill--rest">Rest day</span>'
      : done
      ? `<span class="pill pill--ok">${icon("check", 11)} Done</span>`
      : "";

    const ringColor = rest ? "var(--dim)" : habit.color;
    const ringLabel = `
      <span class="ring-ic" style="color:${habit.color || "var(--muted)"}">${icon(habit.icon, 17)}</span>
      <span>${value}/${habit.target}</span>`;

    let actions = "";
    if (editable && !rest) {
      actions = `
        <div class="habit-actions">
          <button class="step" type="button" data-step="-1" data-id="${habit.id}" ${value <= 0 ? "disabled" : ""} aria-label="Decrease ${escapeHTML(habit.title)}">
            ${icon("minus", 16)}
          </button>
          <button class="step step--plus" type="button" data-step="1" data-id="${habit.id}" ${value >= habit.target ? "disabled" : ""} aria-label="Increase ${escapeHTML(habit.title)}">
            ${icon("plus", 16)}
          </button>
          <a class="focus-link" href="focus.html?habit=${encodeURIComponent(habit.id)}">${icon("timer", 14)} Focus</a>
        </div>`;
    } else if (rest) {
      actions = `<p class="habit-meta">${icon("moon", 13)} Scheduled for ${scheduleLabel(habit)}</p>`;
    } else {
      actions = `<p class="habit-meta">${icon("lock", 13)} Read-only — check-ins happen on the day</p>`;
    }

    card.innerHTML = `
      <div class="habit-main">
        <div class="habit-title-row">
          <h3 class="habit-title">${escapeHTML(habit.title)}</h3>
          ${statusPill}
          <button class="habit-edit" type="button" data-edit-habit="${habit.id}" aria-label="Edit ${escapeHTML(habit.title)}" title="Edit habit">${icon("gear", 14)}</button>
        </div>
        ${habit.note ? `<p class="habit-note">${escapeHTML(habit.note)}</p>` : ""}
        ${habit.target > 1 ? `<p class="habit-meta">${value} of ${habit.target} ${escapeHTML(habit.unit)} logged</p>` : ""}
        ${actions}
      </div>
      <div class="habit-ring">
        ${ring(pct, ringColor, ringLabel, { size: 88, stroke: 7 })}
      </div>
    `;
    return card;
  }

  function renderCards(wrapper) {
    const groups = new Map();
    HF.habits().forEach((habit) => {
      if (!groups.has(habit.category)) groups.set(habit.category, []);
      groups.get(habit.category).push(habit);
    });

    groups.forEach((list, category) => {
      const done = list.filter((habit) => HF.isComplete(habit, selectedDate)).length;
      const heading = document.createElement("div");
      heading.className = "cat-row";
      heading.innerHTML = `<span>${escapeHTML(category)}</span><em>${done} of ${list.length} done</em>`;
      wrapper.appendChild(heading);
      list.forEach((habit) => wrapper.appendChild(habitCard(habit)));
    });
  }

  function renderGridView(wrapper) {
    const editable = selectedDate === HF.today();

    HF.habits().forEach((habit) => {
      const value = HF.count(habit, selectedDate);
      const rest = !HF.isScheduled(habit, selectedDate);
      const { cells } = HF.contribution(habit, 13);
      const done = HF.daysDone(habit);
      const total = HF.daysScheduled(habit);

      const card = document.createElement("article");
      card.className = "grid-card";
      card.setAttribute("data-habit-card", habit.id);
      card.style.setProperty("--heat", habit.color || HF.PALETTE[0]);
      card.style.setProperty("--habit-color", habit.color || HF.PALETTE[0]);
      card.innerHTML = `
        <div class="grid-card-top">
          <div>
            <div class="grid-title-row">
              <h4>${escapeHTML(habit.title)}</h4>
              <button class="habit-edit" type="button" data-edit-habit="${habit.id}" aria-label="Edit ${escapeHTML(habit.title)}" title="Edit habit">${icon("gear", 14)}</button>
            </div>
            <p class="sub">${done} of ${total} days done · ${scheduleLabel(habit)}</p>
          </div>
          ${
            editable && !rest
              ? `<div style="display:flex;gap:6px">
                   <button class="step" type="button" data-step="-1" data-id="${habit.id}" ${value <= 0 ? "disabled" : ""} aria-label="Decrease">${icon("minus", 15)}</button>
                   <button class="step step--plus" type="button" data-step="1" data-id="${habit.id}" ${value >= habit.target ? "disabled" : ""} aria-label="Increase">${icon("plus", 15)}</button>
                 </div>`
              : `<span class="pill ${rest ? "pill--rest" : "pill--muted"}">${rest ? "Rest day" : value + "/" + habit.target}</span>`
          }
        </div>

        <div class="heat-wrap">
          <div class="heat-days"><span>S</span><span>M</span><span>T</span><span>W</span><span>T</span><span>F</span><span>S</span></div>
          <div class="heat" role="img" aria-label="Last 13 weeks for ${escapeHTML(habit.title)}">
            ${cells
              .map((cell) => {
                if (cell.future) return '<span class="future"></span>';
                if (!cell.scheduled && !cell.value) return '<span class="rest"></span>';
                return `<span class="l${cell.level}" title="${cell.key}: ${cell.value}/${habit.target}"></span>`;
              })
              .join("")}
          </div>
        </div>

        <div class="mini-legend">
          <span>Days done: <strong>${done}/${total}</strong></span>
          <span class="dotes">
            <span class="sw"></span>
            <span class="sw" style="background: color-mix(in srgb, var(--heat, var(--brand)) 30%, var(--surface-3))"></span>
            <span class="sw" style="background: color-mix(in srgb, var(--heat, var(--brand)) 60%, var(--surface-3))"></span>
            <span class="sw" style="background: var(--heat, var(--brand))"></span>
          </span>
        </div>
      `;
      wrapper.appendChild(card);
    });
  }

  function renderHabits() {
    const wrapper = $("#habits");
    wrapper.innerHTML = "";

    if (!HF.habits().length) {
      wrapper.innerHTML = `<div class="empty" style="grid-column:1/-1"><strong>No habits yet</strong>Add your first habit to start a streak.<div style="margin-top:14px"><button class="btn btn-primary" type="button" data-open="modal-add">Add a habit</button></div></div>`;
      return;
    }

    const isToday = selectedDate === HF.today();
    $("#hint").innerHTML = isToday
      ? `Logging <strong>today, ${longDate(selectedDate)}</strong>. Tap + to check in — every check-in feeds your streak.`
      : `Viewing <strong>${longDate(selectedDate)}</strong>. Past and future days are read-only.`;

    if (layout === "grid") renderGridView(wrapper);
    else renderCards(wrapper);
  }

  /* ------------------------- rail ------------------------- */
  function renderRail() {
    const today = HF.today();
    const progress = HF.dayProgress(today);

    $("#rail-date").textContent = longDate(today);
    $("#rail-ring").innerHTML = ring(
      progress.pct,
      "var(--brand)",
      `<strong style="font-size:1.15rem;letter-spacing:-.03em">${Math.round(progress.pct * 100)}%</strong><span style="font-size:.6rem;font-weight:600;color:var(--muted)">complete</span>`,
      { size: 86, stroke: 7 }
    );
    $("#rail-summary").textContent = `${progress.done} of ${progress.total}`;

    const scheduled = HF.habits().filter((habit) => HF.isScheduled(habit, today));
    $("#rail-list").innerHTML = scheduled.length
      ? scheduled
          .map((habit) => {
            const done = HF.isComplete(habit, today);
            return `
              <div class="rail-item ${done ? "is-done" : ""}">
                <span class="tick">${icon("check", 10)}</span>
                <span class="rail-name">${escapeHTML(habit.title)}</span>
                <span class="rail-count">${HF.count(habit, today)}/${habit.target}</span>
              </div>`;
          })
          .join("")
      : '<p class="tiny dim">Rest day — nothing scheduled.</p>';

    const ranked = HF.habits()
      .map((habit) => ({ habit, streak: HF.streak(habit) }))
      .sort((a, b) => b.streak - a.streak);

    $("#rail-best").textContent = plural(ranked[0] ? ranked[0].streak : 0, "day");

    let streakHtml = ranked
      .slice(0, 4)
      .map(
        (row) => `
        <div class="rail-item">
          <span class="rail-name">${escapeHTML(row.habit.title)}</span>
          <span class="rail-count" style="color:var(--amber)">${icon("flame", 11)} ${row.streak}d</span>
        </div>`
      )
      .join("");

    const atRisk = HF.habits().filter(
      (habit) => HF.streak(habit) >= 3 && HF.isScheduled(habit, today) && !HF.isComplete(habit, today)
    );
    if (HF.state.user.streakGuard !== false && atRisk.length) {
      streakHtml += `<p class="tiny" style="color:var(--amber);margin-top:10px;display:flex;align-items:center;gap:6px">
        ${icon("flame", 12)} ${atRisk.length} streak${atRisk.length === 1 ? "" : "s"} at risk today
      </p>`;
    }

    $("#rail-streaks").innerHTML = streakHtml;
  }

  function renderAll() {
    renderCalendar();
    renderHabits();
    renderRail();
  }

  /* ------------------------- week review ------------------------- */
  function openWeekReview() {
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const key = HF.keyOffset(-i);
      days.push({ key, ...HF.dayProgress(key) });
    }
    const totalDone = days.reduce((sum, day) => sum + day.done, 0);
    const totalSlots = days.reduce((sum, day) => sum + day.total, 0);
    const pct = totalSlots ? Math.round((totalDone / totalSlots) * 100) : 0;

    $("#review-sub").textContent = `${longDate(days[0].key)} – ${longDate(days[6].key)}`;
    $("#review-body").innerHTML = `
      <div class="review-hero">
        <div>
          <span class="tiny muted">Completion this week</span>
          <strong>${pct}%</strong>
        </div>
        <div class="review-hero-meta">
          <span>${totalDone} check-ins</span>
          <span>${plural(HF.bestStreak(), "day")} best streak</span>
        </div>
      </div>
      <div class="stack">
        ${days
          .map((day) => {
            const dayPct = day.total ? Math.round((day.done / day.total) * 100) : 0;
            return `
              <div class="review-row">
                <span class="review-day">${HF.parseKey(day.key).toLocaleDateString("en-US", { weekday: "short" })}<em>${HF.parseKey(day.key).getDate()}</em></span>
                <span class="progress" style="flex:1"><span style="width:${dayPct}%;background:${dayPct === 100 ? "var(--brand)" : "var(--amber)"}"></span></span>
                <strong class="review-count">${day.done}/${day.total}</strong>
              </div>`;
          })
          .join("")}
      </div>
    `;
    UI.openModal("modal-review");
  }

  /* ------------------------- add / edit habit form ------------------------- */
  function buildFormOptions() {
    $("#habit-category").innerHTML = HF.CATEGORIES.map((cat) => `<option value="${cat}">${cat}</option>`).join("");

    $("#weekday-picker").innerHTML = HF.DAY_SHORT.map(
      (label, index) => `<button type="button" data-day="${index}" class="${form.days.includes(index) ? "is-active" : ""}" aria-pressed="${form.days.includes(index)}">${label.charAt(0)}</button>`
    ).join("");

    $("#swatches").innerHTML = HF.PALETTE.map(
      (color) => `<button type="button" class="swatch ${form.color === color ? "is-active" : ""}" data-color="${color}" style="background:${color}" aria-label="Colour ${color}"></button>`
    ).join("");

    $("#icon-picker").innerHTML = FORM_ICONS.map(
      (name) => `<button type="button" class="icon-choice ${form.icon === name ? "is-active" : ""}" data-icon-choice="${name}" aria-label="${name}">${icon(name, 17)}</button>`
    ).join("");
  }

  function syncIntentChoice() {
    $("#intent-choices").querySelectorAll(".choice").forEach((el) => {
      el.classList.toggle("is-active", el.dataset.intent === form.intent);
    });
  }

  function resetAddForm() {
    editingId = null;
    form.intent = "Build a Habit";
    form.days = [0, 1, 2, 3, 4, 5, 6];
    form.color = HF.PALETTE[0];
    form.icon = "target";

    $("#habit-form").reset();
    $("#habit-target").value = 1;
    $("#add-title").textContent = "Create a habit";
    $("#add-sub").textContent = "Small, repeatable, easy to check off.";
    $("#habit-submit").textContent = "Add habit";
    $("#habit-delete").hidden = true;
    $("#habit-delete-confirm").hidden = true;

    buildFormOptions();
    syncIntentChoice();
    $("#habit-category").value = "GENERAL";
  }

  function openEditor(id) {
    const habit = HF.habit(id);
    if (!habit) return;

    editingId = habit.id;
    form.intent = habit.intent || (habit.type === "quit" ? "Quit a Habit" : "Build a Habit");
    form.days = HF.scheduleOf(habit).slice();
    form.color = habit.color || HF.PALETTE[0];
    form.icon = habit.icon || "target";

    buildFormOptions();
    syncIntentChoice();

    $("#habit-title").value = habit.title || "";
    $("#habit-note").value = habit.note || "";
    $("#habit-category").value = habit.category || "GENERAL";
    $("#habit-target").value = habit.target || 1;

    $("#add-title").textContent = "Edit habit";
    $("#add-sub").textContent = "Adjust the details, schedule or style.";
    $("#habit-submit").textContent = "Save changes";
    $("#habit-delete").hidden = false;
    $("#habit-delete-confirm").hidden = true;
    $("#habit-delete-name").textContent = habit.title || "this habit";

    UI.openModal("modal-add");
  }

  function bindForm() {
    $("#weekday-picker").addEventListener("click", (event) => {
      const btn = event.target.closest("[data-day]");
      if (!btn) return;
      const day = Number(btn.dataset.day);
      if (form.days.includes(day)) {
        if (form.days.length === 1) return; // keep at least one active day
        form.days = form.days.filter((d) => d !== day);
      } else {
        form.days = form.days.concat(day);
      }
      btn.classList.toggle("is-active");
      btn.setAttribute("aria-pressed", btn.classList.contains("is-active"));
    });

    $("#swatches").addEventListener("click", (event) => {
      const btn = event.target.closest("[data-color]");
      if (!btn) return;
      form.color = btn.dataset.color;
      $("#swatches").querySelectorAll(".swatch").forEach((el) => el.classList.toggle("is-active", el === btn));
    });

    $("#icon-picker").addEventListener("click", (event) => {
      const btn = event.target.closest("[data-icon-choice]");
      if (!btn) return;
      form.icon = btn.dataset.iconChoice;
      $("#icon-picker").querySelectorAll(".icon-choice").forEach((el) => el.classList.toggle("is-active", el === btn));
    });

    $("#intent-choices").addEventListener("click", (event) => {
      const btn = event.target.closest("[data-intent]");
      if (!btn) return;
      form.intent = btn.dataset.intent;
      $("#intent-choices").querySelectorAll(".choice").forEach((el) => el.classList.toggle("is-active", el === btn));
    });

    $("#habit-form").addEventListener("submit", (event) => {
      event.preventDefault();
      const title = $("#habit-title").value.trim();
      if (!title) return;

      const target = Math.max(1, Math.min(50, Number($("#habit-target").value) || 1));
      const payload = {
        title,
        note: $("#habit-note").value.trim(),
        intent: form.intent,
        category: $("#habit-category").value,
        target,
        unit: target > 1 ? "times" : "check",
        color: form.color,
        icon: form.icon,
        type: form.intent === "Quit a Habit" ? "quit" : "good",
        activeDays: form.days.slice().sort((a, b) => a - b)
      };

      if (editingId) {
        HF.updateHabit(editingId, payload);
        editingId = null;
        UI.closeModal("modal-add");
        renderAll();
        toast(`${title} updated.`);
        return;
      }

      const created = HF.addHabit(Object.assign({ logs: {} }, payload));
      resetAddForm();
      UI.closeModal("modal-add");
      selectedDate = HF.today();
      stripOffset = defaultStripOffset();
      renderAll();
      toast(`${created.title} added — let's build it.`);
    });

    $("#habit-delete").addEventListener("click", () => {
      $("#habit-delete").hidden = true;
      $("#habit-delete-confirm").hidden = false;
      $("#habit-delete-cancel").focus();
    });

    $("#habit-delete-cancel").addEventListener("click", () => {
      $("#habit-delete-confirm").hidden = true;
      $("#habit-delete").hidden = false;
      $("#habit-delete").focus();
    });

    $("#habit-delete-yes").addEventListener("click", () => {
      if (!editingId) return;
      const habit = HF.habit(editingId);
      if (!habit) return;
      HF.removeHabit(editingId);
      editingId = null;
      UI.closeModal("modal-add");
      renderAll();
      toast(`${habit.title} deleted.`);
    });
  }

  /* ------------------------- events ------------------------- */
  $("#prev-week").addEventListener("click", () => {
    stripOffset -= 7;
    renderCalendar();
  });

  $("#next-week").addEventListener("click", () => {
    stripOffset += 7;
    renderCalendar();
  });

  $("#habits").addEventListener("click", (event) => {
    const editBtn = event.target.closest("[data-edit-habit]");
    if (editBtn) {
      event.preventDefault();
      openEditor(editBtn.getAttribute("data-edit-habit"));
      return;
    }

    const btn = event.target.closest("[data-step]");
    if (btn) {
      if (selectedDate !== HF.today()) {
        toast("Check-ins only happen on the day itself.", "error");
        return;
      }
      const habit = HF.habit(btn.dataset.id);
      const before = HF.count(habit, selectedDate);
      HF.increment(btn.dataset.id, selectedDate, Number(btn.dataset.step));
      const after = HF.count(habit, selectedDate);
      renderAll();
      if (after >= habit.target && before < habit.target) {
        toast(`${habit.title} complete — streak ${HF.streak(habit)} days.`);
      }
      return;
    }

    const card = event.target.closest("[data-habit-card]");
    if (card && !event.target.closest("a, input, select, label")) {
      openEditor(card.getAttribute("data-habit-card"));
    }
  });

  /* reset the shared form whenever the add button opens the modal */
  document.addEventListener("click", (event) => {
    const trigger = event.target.closest && event.target.closest('[data-open="modal-add"]');
    if (trigger) resetAddForm();
  });

  $("#layout-cards").addEventListener("click", () => setLayout("cards"));
  $("#layout-grid").addEventListener("click", () => setLayout("grid"));

  function setLayout(next) {
    layout = next;
    localStorage.setItem(LAYOUT_KEY, next);
    $("#layout-cards").classList.toggle("is-active", next === "cards");
    $("#layout-grid").classList.toggle("is-active", next === "grid");
    renderHabits();
  }

  $("#motivation").addEventListener("click", () => {
    quoteIndex = (quoteIndex + 1) % QUOTES.length;
    $("#motivation-quote").textContent = QUOTES[quoteIndex];
  });

  $("#week-review").addEventListener("click", openWeekReview);

  /* keep the greeting and dashboard honest if the tab stays open past midnight */
  window.addEventListener("focus", () => {
    $("#greeting").textContent = UI.greeting();
    renderAll();
  });

  /* ------------------------- init ------------------------- */
  $("#layout-cards").classList.toggle("is-active", layout === "cards");
  $("#layout-grid").classList.toggle("is-active", layout === "grid");
  $("#review-range").textContent = `${longDate(HF.keyOffset(-6))} – ${longDate(HF.today())}`;

  if (HF.state.user.reviewCard === false) {
    $("#week-review").style.display = "none";
    document.querySelector(".banners").classList.add("is-single");
  }

  resetAddForm();
  bindForm();
  renderAll();
})();
