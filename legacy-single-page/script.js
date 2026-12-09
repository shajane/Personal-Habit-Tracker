const QUOTES = [
  "Consistency beats perfection.",
  "One day at a time.",
  "Small daily improvements lead to stunning results.",
  "Don't break the chain—show up today.",
  "Focus on the process, not just the outcome."
];

const TODAY_STR = new Date().toISOString().split("T")[0];

function getOffsetDate(offsetDays) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().split("T")[0];
}

// Default starter data
const DEFAULT_DATA = {
  username: "Mary",
  theme: "dark",
  habits: [
    {
      id: "h1",
      title: "Workout Routine",
      desc: "30 mins strength or cardio session",
      category: "EXERCISE",
      target: 1,
      color: "#3b82f6",
      logs: {
        [getOffsetDate(-3)]: 1,
        [getOffsetDate(-2)]: 1,
        [getOffsetDate(-1)]: 1,
        [TODAY_STR]: 0
      }
    },
    {
      id: "h2",
      title: "Quit Doomscrolling",
      desc: "Block selected scrolling apps during protected time.",
      category: "SCREEN TIME",
      target: 1,
      color: "#ef4444",
      logs: {
        [getOffsetDate(-2)]: 1,
        [TODAY_STR]: 0
      }
    },
    {
      id: "h3",
      title: "Drink 8 Glasses",
      desc: "Stay hydrated throughout the day",
      category: "HEALTH",
      target: 8,
      color: "#10b981",
      logs: {
        [getOffsetDate(-1)]: 8,
        [TODAY_STR]: 5
      }
    }
  ]
};

let state = JSON.parse(localStorage.getItem("habitflow_data")) || DEFAULT_DATA;
let selectedDate = TODAY_STR;
let dayWindowOffset = 0;
let currentLayout = "cards";
let selectedInsightHabitId = state.habits[0]?.id || null;

function saveState() {
  localStorage.setItem("habitflow_data", JSON.stringify(state));
}

// --- INITIALIZE ---
function init() {
  document.documentElement.setAttribute("data-theme", state.theme);
  document.getElementById("display-name").textContent = state.username;
  document.getElementById("input-username").value = state.username;
  document.getElementById("btn-toggle-theme").textContent =
    state.theme === "dark" ? "Switch to Light" : "Switch to Dark";

  updateGreetingTime();
  renderCalendarStrip();
  renderHabits();
  renderInsights();
  bindEvents();
}

function updateGreetingTime() {
  const hr = new Date().getHours();
  const label = hr < 12 ? "Good morning," : hr < 18 ? "Good afternoon," : "Good evening,";
  document.getElementById("greeting-time").textContent = label;
}

// --- CALENDAR STRIP ---
function renderCalendarStrip() {
  const strip = document.getElementById("days-strip");
  strip.innerHTML = "";
  const isMobile = window.innerWidth <= 540;
  const count = isMobile ? 5 : 7;
  const startOffset = dayWindowOffset - Math.floor(count / 2);

  const centerDate = new Date();
  centerDate.setDate(centerDate.getDate() + dayWindowOffset);
  document.getElementById("month-label").textContent = centerDate.toLocaleDateString("en-US", {
    month: "short",
    year: "numeric"
  });

  for (let i = 0; i < count; i++) {
    const d = new Date();
    d.setDate(d.getDate() + startOffset + i);
    const iso = d.toISOString().split("T")[0];
    const dayName = d.toLocaleDateString("en-US", { weekday: "short" });
    const dayNum = d.getDate();

    const status = getDayCompletionStatus(iso);
    const pill = document.createElement("div");
    pill.className = `day-pill ${iso === selectedDate ? "selected" : ""}`;
    pill.innerHTML = `
      <span class="day-name">${dayName}</span>
      <span class="day-num">${dayNum}</span>
      <span class="dot ${status}"></span>
    `;
    pill.onclick = () => {
      selectedDate = iso;
      renderCalendarStrip();
      renderHabits();
    };
    strip.appendChild(pill);
  }
}

function getDayCompletionStatus(dateStr) {
  if (!state.habits.length) return "none";
  let completed = 0;
  let started = 0;
  state.habits.forEach((h) => {
    const val = h.logs[dateStr] || 0;
    if (val >= h.target) completed++;
    if (val > 0) started++;
  });
  if (completed === state.habits.length) return "complete";
  if (started > 0) return "partial";
  return "none";
}

// --- RENDER HABITS (CARDS OR GRID) ---
function renderHabits() {
  const container = document.getElementById("habits-container");
  const notice = document.getElementById("date-notice");
  container.innerHTML = "";

  if (selectedDate === TODAY_STR) {
    notice.textContent = "Showing today's habits. Tap + or - to log your progress.";
  } else {
    notice.textContent = `Viewing ${selectedDate}. You can still adjust logs or switch back to today.`;
  }

  if (currentLayout === "grid") {
    renderGridView(container);
    return;
  }

  // Group by category
  const categories = [...new Set(state.habits.map((h) => h.category))];
  categories.forEach((cat) => {
    const catHeader = document.createElement("div");
    catHeader.className = "category-heading";
    catHeader.textContent = cat;
    container.appendChild(catHeader);

    state.habits
      .filter((h) => h.category === cat)
      .forEach((habit) => {
        const current = habit.logs[selectedDate] || 0;
        const pct = Math.min(1, current / habit.target);
        const circumference = 2 * Math.PI * 28;
        const dashOffset = circumference * (1 - pct);

        const card = document.createElement("div");
        card.className = "habit-card";
        card.innerHTML = `
          <div class="habit-info">
            <h3>
              ${habit.title}
              ${current >= habit.target ? '<span class="tag-badge" style="background:rgba(18,184,134,0.18);color:#12b886;">Completed</span>' : ""}
            </h3>
            ${habit.desc ? `<p class="habit-desc">${habit.desc}</p>` : ""}
            <div class="habit-controls">
              <button class="step-btn minus" data-id="${habit.id}" aria-label="Decrease">−</button>
              <button class="step-btn plus" data-id="${habit.id}" aria-label="Increase">+</button>
              <button class="timer-trigger" data-timer-id="${habit.id}">⏱ Focus</button>
            </div>
          </div>
          <div class="ring-wrapper">
            <svg viewBox="0 0 68 68">
              <circle class="ring-track" cx="34" cy="34" r="28"></circle>
              <circle class="ring-fill" cx="34" cy="34" r="28"
                stroke="${habit.color}"
                stroke-dasharray="${circumference}"
                stroke-dashoffset="${dashOffset}"></circle>
            </svg>
            <div class="ring-center">
              <span>${current}/${habit.target}</span>
            </div>
          </div>
        `;
        container.appendChild(card);
      });
  });

  // Bind +, -, and Focus Timer buttons
  container.querySelectorAll(".step-btn.plus").forEach((btn) => {
    btn.onclick = () => updateHabitCount(btn.dataset.id, 1);
  });
  container.querySelectorAll(".step-btn.minus").forEach((btn) => {
    btn.onclick = () => updateHabitCount(btn.dataset.id, -1);
  });
  container.querySelectorAll(".timer-trigger").forEach((btn) => {
    btn.onclick = () => openFocusTimer(btn.dataset.timerId);
  });
}

function renderGridView(container) {
  state.habits.forEach((habit) => {
    const current = habit.logs[selectedDate] || 0;
    const totalDone = Object.values(habit.logs).filter((v) => v >= habit.target).length;

    let cellsHTML = "";
    for (let i = 27; i >= 0; i--) {
      const d = getOffsetDate(-i);
      const done = (habit.logs[d] || 0) >= habit.target;
      cellsHTML += `<div class="heat-cell ${done ? "done" : ""}" title="${d}"></div>`;
    }

    const card = document.createElement("div");
    card.className = "grid-card";
    card.innerHTML = `
      <div class="grid-card-top">
        <div>
          <h4>${habit.title}</h4>
          <span class="stat-sub">${current}/${habit.target} today • Days done: ${totalDone}</span>
        </div>
        <div style="display:flex;gap:6px;">
          <button class="step-btn minus" data-id="${habit.id}">−</button>
          <button class="step-btn plus" data-id="${habit.id}">+</button>
        </div>
      </div>
      <div class="heatmap-cells">${cellsHTML}</div>
    `;
    container.appendChild(card);
  });

  container.querySelectorAll(".step-btn.plus").forEach((btn) => {
    btn.onclick = () => updateHabitCount(btn.dataset.id, 1);
  });
  container.querySelectorAll(".step-btn.minus").forEach((btn) => {
    btn.onclick = () => updateHabitCount(btn.dataset.id, -1);
  });
}

function updateHabitCount(habitId, delta) {
  const habit = state.habits.find((h) => h.id === habitId);
  if (!habit) return;
  const current = habit.logs[selectedDate] || 0;
  habit.logs[selectedDate] = Math.max(0, Math.min(habit.target, current + delta));
  saveState();
  renderCalendarStrip();
  renderHabits();
  renderInsights();
}

// --- INSIGHTS VIEW ---
function renderInsights() {
  if (!state.habits.length) return;
  if (!selectedInsightHabitId) selectedInsightHabitId = state.habits[0].id;

  let totalPossible = state.habits.length * 30;
  let totalCompleted = 0;

  state.habits.forEach((h) => {
    for (let i = 0; i < 30; i++) {
      const d = getOffsetDate(-i);
      if ((h.logs[d] || 0) >= h.target) totalCompleted++;
    }
  });

  const rate = Math.round((totalCompleted / totalPossible) * 100);
  document.getElementById("insight-rate").textContent = `${rate}%`;
  document.getElementById("insight-bar").style.width = `${rate}%`;
  document.getElementById("insight-checkins").textContent = totalCompleted;
  document.getElementById("insight-total-habits").textContent = state.habits.length;

  // Habit selector chips
  const chips = document.getElementById("insight-chips");
  chips.innerHTML = "";
  state.habits.forEach((h) => {
    const btn = document.createElement("button");
    btn.className = `chip-btn ${h.id === selectedInsightHabitId ? "active" : ""}`;
    btn.textContent = h.title;
    btn.onclick = () => {
      selectedInsightHabitId = h.id;
      renderInsights();
    };
    chips.appendChild(btn);
  });

  // Selected habit stats
  const activeHabit = state.habits.find((h) => h.id === selectedInsightHabitId) || state.habits[0];
  let streak = 0;
  for (let i = 0; i < 365; i++) {
    const d = getOffsetDate(-i);
    if ((activeHabit.logs[d] || 0) >= activeHabit.target) streak++;
    else if (i > 0) break;
  }

  const checkins30 = Array.from({ length: 30 }, (_, i) => getOffsetDate(-i)).filter(
    (d) => (activeHabit.logs[d] || 0) >= activeHabit.target
  ).length;

  document.getElementById("insight-detail-card").innerHTML = `
    <h3>${activeHabit.title}</h3>
    <p class="stat-sub">${activeHabit.category}</p>
    <div class="streak-rows">
      <div><span class="stat-label">Current Streak</span><h4>${streak} days</h4></div>
      <div><span class="stat-label">30-Day Rate</span><h4>${Math.round((checkins30 / 30) * 100)}%</h4></div>
      <div><span class="stat-label">Total Check-ins</span><h4>${checkins30}</h4></div>
      <div><span class="stat-label">Daily Target</span><h4>${activeHabit.target} / day</h4></div>
    </div>
  `;

  // 30-day overall heatmap
  const heat30 = document.getElementById("heatmap-30");
  heat30.innerHTML = "";
  for (let i = 29; i >= 0; i--) {
    const d = getOffsetDate(-i);
    const status = getDayCompletionStatus(d);
    const cell = document.createElement("div");
    cell.className = `heat-cell ${status === "complete" ? "done" : ""}`;
    if (status === "partial") cell.style.background = "rgba(18, 184, 134, 0.45)";
    cell.title = d;
    heat30.appendChild(cell);
  }
}

// --- FOCUS TIMER ---
let timerSeconds = 25 * 60;
let timerTotal = 25 * 60;
let timerInterval = null;

function openFocusTimer(habitId) {
  const habit = state.habits.find((h) => h.id === habitId);
  document.getElementById("timer-habit-name").textContent = habit ? habit.title : "Focus Session";
  setTimerMinutes(25);
  document.getElementById("modal-timer").classList.add("open");
}

function setTimerMinutes(mins) {
  clearInterval(timerInterval);
  timerInterval = null;
  document.getElementById("btn-timer-toggle").innerHTML = "▶ Start";
  timerTotal = mins * 60;
  timerSeconds = timerTotal;
  updateTimerUI();
}

function updateTimerUI() {
  const m = String(Math.floor(timerSeconds / 60)).padStart(2, "0");
  const s = String(timerSeconds % 60).padStart(2, "0");
  document.getElementById("timer-display").textContent = `${m}:${s}`;
  document.getElementById("timer-total-label").textContent = `/ ${String(timerTotal / 60).padStart(2, "0")}:00`;

  const circle = document.getElementById("timer-circle");
  const offset = 440 * (1 - timerSeconds / timerTotal);
  circle.style.strokeDashoffset = offset;
}

// --- BADGES ---
function renderBadges() {
  const list = document.getElementById("badges-list");
  list.innerHTML = "";
  const tiers = [
    { days: 1, name: "Flint" },
    { days: 3, name: "Ember" },
    { days: 7, name: "Spark" },
    { days: 14, name: "Kin" }
  ];

  state.habits.forEach((h) => {
    const doneCount = Object.values(h.logs).filter((v) => v >= h.target).length;
    const row = document.createElement("div");
    row.className = "badge-row";
    row.innerHTML = `
      <strong>${h.title}</strong>
      <div class="badge-tiers">
        ${tiers
          .map(
            (t) => `
          <div>
            <div class="tier-circle ${doneCount >= t.days ? "earned" : ""}">${t.days}d</div>
            <span>${t.name}</span>
          </div>`
          )
          .join("")}
      </div>
    `;
    list.appendChild(row);
  });
}

// --- EVENTS ---
function bindEvents() {
  // Bottom Navigation
  document.querySelectorAll(".nav-item").forEach((btn) => {
    btn.onclick = () => {
      document.querySelectorAll(".nav-item").forEach((b) => b.classList.remove("active"));
      document.querySelectorAll(".main-view").forEach((v) => v.classList.remove("active"));
      btn.classList.add("active");
      document.getElementById(btn.dataset.target).classList.add("active");
    };
  });

  // Week in Review shortcut -> Insights
  document.getElementById("btn-week-review").onclick = () => {
    document.querySelector('.nav-item[data-target="view-insights"]').click();
  };

  // Motivation quote switcher
  let qIdx = 0;
  document.getElementById("motivation-card").onclick = () => {
    qIdx = (qIdx + 1) % QUOTES.length;
    document.getElementById("motivation-quote").textContent = QUOTES[qIdx];
  };

  // Cards vs Grid toggle
  document.getElementById("btn-cards-view").onclick = (e) => {
    currentLayout = "cards";
    e.currentTarget.classList.add("active");
    document.getElementById("btn-grid-view").classList.remove("active");
    renderHabits();
  };
  document.getElementById("btn-grid-view").onclick = (e) => {
    currentLayout = "grid";
    e.currentTarget.classList.add("active");
    document.getElementById("btn-cards-view").classList.remove("active");
    renderHabits();
  };

  // Calendar Prev / Next
  document.getElementById("prev-days").onclick = () => {
    dayWindowOffset -= 3;
    renderCalendarStrip();
  };
  document.getElementById("next-days").onclick = () => {
    dayWindowOffset += 3;
    renderCalendarStrip();
  };

  // Modals Open/Close
  document.getElementById("btn-open-add").onclick = () =>
    document.getElementById("modal-add").classList.add("open");

  document.getElementById("btn-badges").onclick = () => {
    renderBadges();
    document.getElementById("modal-badges").classList.add("open");
  };

  document.querySelectorAll(".close-modal").forEach((btn) => {
    btn.onclick = () => {
      clearInterval(timerInterval);
      document.getElementById(btn.dataset.close).classList.remove("open");
    };
  });

  // Add Habit Submit
  document.getElementById("form-add-habit").onsubmit = (e) => {
    e.preventDefault();
    const newHabit = {
      id: "h" + Date.now(),
      title: document.getElementById("habit-title").value.trim(),
      desc: document.getElementById("habit-desc").value.trim(),
      category: document.getElementById("habit-category").value,
      target: parseInt(document.getElementById("habit-target").value, 10) || 1,
      color: document.getElementById("habit-color").value,
      logs: {}
    };
    state.habits.push(newHabit);
    saveState();
    e.target.reset();
    document.getElementById("modal-add").classList.remove("open");
    renderCalendarStrip();
    renderHabits();
    renderInsights();
  };

  // Timer Presets & Start/Pause
  document.querySelectorAll(".preset-btn").forEach((btn) => {
    btn.onclick = () => {
      document.querySelectorAll(".preset-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      setTimerMinutes(parseInt(btn.dataset.mins, 10));
    };
  });

  document.getElementById("btn-timer-toggle").onclick = (e) => {
    if (timerInterval) {
      clearInterval(timerInterval);
      timerInterval = null;
      e.target.innerHTML = "▶ Resume";
    } else {
      e.target.innerHTML = "❚❚ Pause";
      timerInterval = setInterval(() => {
        if (timerSeconds > 0) {
          timerSeconds--;
          updateTimerUI();
        } else {
          clearInterval(timerInterval);
          timerInterval = null;
          e.target.innerHTML = "Done!";
        }
      }, 1000);
    }
  };

  // Settings: Name, Theme, Reset
  document.getElementById("input-username").oninput = (e) => {
    state.username = e.target.value || "User";
    document.getElementById("display-name").textContent = state.username;
    saveState();
  };

  document.getElementById("btn-toggle-theme").onclick = (e) => {
    state.theme = state.theme === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", state.theme);
    e.target.textContent = state.theme === "dark" ? "Switch to Light" : "Switch to Dark";
    saveState();
  };

  document.getElementById("btn-reset-data").onclick = () => {
    localStorage.removeItem("habitflow_data");
    location.reload();
  };

  window.addEventListener("resize", renderCalendarStrip);
}

init();