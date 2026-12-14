/* =========================================================
   App block — three-step guardian setup
   ========================================================= */
(function () {
  "use strict";

  const $ = (sel) => document.querySelector(sel);
  const { icon, escapeHTML, toast } = UI;

  UI.initChrome("appblock");

  const APPS = [
    { id: "tiktok", name: "TikTok", glyph: "T", color: "#111827" },
    { id: "instagram", name: "Instagram", glyph: "I", color: "#c13584" },
    { id: "youtube", name: "YouTube", glyph: "Y", color: "#e11d2e" },
    { id: "reddit", name: "Reddit", glyph: "R", color: "#ff4500" },
    { id: "x", name: "X", glyph: "X", color: "#0f172a" },
    { id: "facebook", name: "Facebook", glyph: "F", color: "#1877f2" },
    { id: "snapchat", name: "Snapchat", glyph: "S", color: "#e6b800" },
    { id: "twitch", name: "Twitch", glyph: "Tw", color: "#7c3aed" }
  ];

  const WINDOWS = {
    bedtime: { label: "Bedtime", time: "10 PM – 7 AM" },
    work: { label: "Work", time: "9 AM – 5 PM" },
    evening: { label: "Evening", time: "6 PM – 10 PM" },
    custom: { label: "Custom", time: "Set your own" }
  };

  const TYPE_COPY = {
    quit: { title: "Quit a habit", copy: "The goal is staying away from the blocked apps. A clean day is a completed check-in." },
    build: { title: "Build a habit", copy: "Replace the scroll with something better — a focus session, a walk, a page of a book." }
  };

  const block = HF.state.block;
  if (typeof block.active !== "boolean") block.active = true;
  let step = Number(block.step) || 1;

  function formatTime(value) {
    if (!value) return "—";
    const [hourText, minute] = value.split(":");
    const hour = Number(hourText);
    const suffix = hour >= 12 ? "PM" : "AM";
    const display = hour % 12 === 0 ? 12 : hour % 12;
    return `${display}:${minute} ${suffix}`;
  }

  const minutesOf = (value) => {
    const [hour, minute] = String(value || "0:0").split(":").map(Number);
    return hour * 60 + minute;
  };

  function customDuration() {
    if (!block.custom.start || !block.custom.end) return "Not set";
    const start = minutesOf(block.custom.start);
    let end = minutesOf(block.custom.end);
    if (start === end) return "Same time";
    if (end < start) end += 24 * 60;
    const mins = end - start;
    const hours = Math.floor(mins / 60);
    const rest = mins % 60;
    return rest ? `${hours}h ${rest}m` : `${hours}h`;
  }

  function windowLabel() {
    if (block.window === "custom") {
      return `${formatTime(block.custom.start)} – ${formatTime(block.custom.end)}`;
    }
    return WINDOWS[block.window] ? WINDOWS[block.window].time : "Not set";
  }

  function daysLabel() {
    if (!block.days.length) return "No days selected";
    if (block.days.length === 7) return "Every day";
    return block.days
      .slice()
      .sort((a, b) => a - b)
      .map((d) => HF.DAY_SHORT[d])
      .join(", ");
  }

  function appName(id) {
    const app = APPS.find((item) => item.id === id);
    return app ? app.name : id;
  }

  function save() {
    block.step = step;
    HF.save();
  }

  /* ------------------------- step content ------------------------- */
  function stepApps() {
    return `
      <section class="block-card">
        <h3>Choose apps to block</h3>
        <p class="sub">Tap the apps that pull you into doomscrolling. Pick as many as you need.</p>
        <div class="app-grid">
          ${APPS.map(
            (app) => `
            <button class="app-chip ${block.apps.includes(app.id) ? "is-active" : ""}" type="button" data-app="${app.id}">
              <span class="app-glyph" style="background:${app.color}">${app.glyph}</span>
              <span>${app.name}</span>
              <span class="block-check">${icon("check", 10)}</span>
            </button>`
          ).join("")}
        </div>
        <div class="block-next">
          <button class="btn btn-primary btn-block" type="button" id="go-step-2">Next: protected time ${icon("arrow-right", 15)}</button>
        </div>
      </section>`;
  }

  function stepSchedule() {
    const custom = block.window === "custom";
    return `
      <section class="block-card">
        <h3>Protected time</h3>
        <p class="sub">These apps stay locked during the window you choose.</p>
        <div class="window-grid">
          ${Object.keys(WINDOWS)
            .map(
              (key) => `
              <button class="window-opt ${block.window === key ? "is-active" : ""}" type="button" data-window="${key}">
                <strong>${WINDOWS[key].label}</strong>
                <span>${key === "custom" ? (custom ? windowLabel() : "Set your own") : WINDOWS[key].time}</span>
              </button>`
            )
            .join("")}
        </div>

        ${
          custom
            ? `<div class="custom-window">
                 <div class="custom-window-head">
                   <strong>Custom window</strong>
                   <span class="pill pill--muted" data-custom-duration>${customDuration()}</span>
                 </div>
                 <div class="field-row">
                   <div class="field" style="margin: 0">
                     <label for="custom-start">Lock from</label>
                     <input class="input" id="custom-start" type="time" value="${block.custom.start}" />
                   </div>
                   <div class="field" style="margin: 0">
                     <label for="custom-until">Until</label>
                     <input class="input" id="custom-until" type="time" value="${block.custom.end}" />
                   </div>
                 </div>
                 <p class="tiny dim" style="margin-top: 9px">Overnight is fine — the end time can be the next morning.</p>
               </div>`
            : ""
        }
      </section>

      <section class="block-card">
        <h3>Days</h3>
        <p class="sub">Pick the days the block should run.</p>
        <div class="day-circles">
          ${HF.DAY_SHORT.map(
            (label, index) => `
            <button class="day-circle ${block.days.includes(index) ? "is-active" : ""}" type="button" data-day="${index}" aria-pressed="${block.days.includes(index)}">
              ${label.charAt(0)}
            </button>`
          ).join("")}
        </div>
        <p class="tiny dim" style="margin-top: 10px">${block.days.length === 7 ? "Every day selected." : daysLabel()}</p>
      </section>

      <div class="block-next">
        <button class="btn btn-ghost" type="button" id="go-back-1">${icon("arrow-left", 15)} Back</button>
        <button class="btn btn-primary" type="button" id="go-step-3">Next: days &amp; type ${icon("arrow-right", 15)}</button>
      </div>`;
  }

  function stepType() {
    return `
      <section class="block-card">
        <h3>What are you building?</h3>
        <p class="sub">This decides how the block shows up in your habits.</p>
        <div class="type-options">
          ${Object.keys(TYPE_COPY)
            .map(
              (key) => `
              <button class="type-opt ${block.type === key ? "is-active" : ""}" type="button" data-type="${key}">
                ${icon(key === "quit" ? "shield" : "heart", 18)}
                <span>
                  <strong>${TYPE_COPY[key].title}</strong>
                  <span>${TYPE_COPY[key].copy}</span>
                </span>
              </button>`
            )
            .join("")}
        </div>
      </section>

      <section class="block-card">
        <h3>Review</h3>
        <p class="sub">You can change any of this later.</p>
        <div class="kv-grid" style="margin-top: 14px">
          <div class="kv"><span>Apps</span><strong>${block.apps.length} selected</strong></div>
          <div class="kv"><span>Window</span><strong>${windowLabel()}</strong></div>
          <div class="kv"><span>Days</span><strong>${daysLabel()}</strong></div>
          <div class="kv"><span>Type</span><strong>${TYPE_COPY[block.type].title}</strong></div>
        </div>
      </section>

      <div class="block-next">
        <button class="btn btn-ghost" type="button" id="go-back-2">${icon("arrow-left", 15)} Back</button>
        <button class="btn btn-primary" type="button" id="save-block">${icon("check", 15)} Save &amp; activate</button>
      </div>`;
  }

  /* ------------------------- summary ------------------------- */
  function renderSummary() {
    const activeApps = block.apps.map(appName);
    const shown = activeApps.length > 2 ? `${activeApps.slice(0, 2).join(", ")} +${activeApps.length - 2}` : activeApps.join(", ") || "None selected";

    $("#block-summary").innerHTML = `
      <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:10px">
        <div>
          <h3>Your block</h3>
          <p>${block.active ? "On" : "Paused"} · ${block.apps.length} app${block.apps.length === 1 ? "" : "s"}</p>
        </div>
        <span style="opacity:.8">${icon("shield-check", 24)}</span>
      </div>

      <div class="summary-rows">
        <div class="summary-row">${icon("lock", 15)}<span>Apps</span><b>${escapeHTML(shown)}</b></div>
        <div class="summary-row">${icon("clock", 15)}<span>Protected</span><b>${windowLabel()}</b></div>
        <div class="summary-row">${icon("calendar", 15)}<span>Days</span><b>${daysLabel()}</b></div>
        <div class="summary-row">${icon("flag", 15)}<span>Type</span><b>${TYPE_COPY[block.type].title}</b></div>
      </div>

      <button class="ghost-on-green" type="button" id="summary-toggle">
        ${icon(block.active ? "pause" : "play", 14)} ${block.active ? "Pause block" : "Resume block"}
      </button>
    `;
  }

  function renderStepper() {
    document.querySelectorAll("[data-step]").forEach((el) => {
      const number = Number(el.dataset.step);
      el.classList.toggle("is-active", number === step);
      el.classList.toggle("is-done", number < step);
    });
  }

  function renderBody() {
    const body = $("#block-body");
    if (step === 1) body.innerHTML = stepApps();
    else if (step === 2) body.innerHTML = stepSchedule();
    else body.innerHTML = stepType();
    renderStepper();
  }

  function renderAll() {
    renderBody();
    renderSummary();
    $("#block-status").textContent = block.active ? "On" : "Off";
    $("#block-status").className = "pill " + (block.active ? "pill--ok" : "pill--muted");
    const toggle = $("#active-toggle");
    if (toggle) {
      toggle.classList.toggle("is-on", block.active);
      toggle.setAttribute("aria-checked", String(block.active));
    }
  }

  /* ------------------------- events ------------------------- */
  $("#block-body").addEventListener("click", (event) => {
    const app = event.target.closest("[data-app]");
    if (app) {
      const id = app.dataset.app;
      if (block.apps.includes(id)) block.apps = block.apps.filter((item) => item !== id);
      else block.apps = block.apps.concat(id);
      app.classList.toggle("is-active");
      save();
      renderSummary();
      return;
    }

    const windowBtn = event.target.closest("[data-window]");
    if (windowBtn) {
      block.window = windowBtn.dataset.window;
      save();
      renderAll();
      if (block.window === "custom") {
        const start = document.getElementById("custom-start");
        if (start) start.focus({ preventScroll: true });
      }
      return;
    }

    const dayBtn = event.target.closest("[data-day]");
    if (dayBtn) {
      const day = Number(dayBtn.dataset.day);
      if (block.days.includes(day)) {
        if (block.days.length === 1) {
          toast("Keep at least one day active.", "error");
          return;
        }
        block.days = block.days.filter((item) => item !== day);
      } else {
        block.days = block.days.concat(day);
      }
      save();
      renderAll();
      return;
    }

    const typeBtn = event.target.closest("[data-type]");
    if (typeBtn) {
      block.type = typeBtn.dataset.type;
      save();
      renderAll();
      return;
    }

    if (event.target.closest("#go-step-2")) {
      step = 2;
      save();
      renderAll();
    }
    if (event.target.closest("#go-step-3")) {
      step = 3;
      save();
      renderAll();
    }
    if (event.target.closest("#go-back-1")) {
      step = 1;
      save();
      renderAll();
    }
    if (event.target.closest("#go-back-2")) {
      step = 2;
      save();
      renderAll();
    }
    if (event.target.closest("#save-block")) {
      if (!block.apps.length) {
        toast("Pick at least one app to block.", "error");
        return;
      }
      if (block.window === "custom") {
        if (!block.custom.start || !block.custom.end) {
          toast("Set both a start and end time for your custom window.", "error");
          return;
        }
        if (block.custom.start === block.custom.end) {
          toast("Custom start and end times can't be the same.", "error");
          return;
        }
      }
      block.active = true;
      save();
      renderAll();
      toast("App block saved. Guardian mode is on.");
    }
  });

  $("#block-body").addEventListener("change", (event) => {
    if (event.target.id === "custom-start" || event.target.id === "custom-until") {
      block.custom = {
        start: $("#custom-start").value,
        end: $("#custom-until").value
      };
      save();
      const duration = document.querySelector("[data-custom-duration]");
      if (duration) duration.textContent = customDuration();
      const cardValue = document.querySelector('[data-window="custom"] span');
      if (cardValue) cardValue.textContent = windowLabel();
      renderSummary();
    }
  });

  $("#stepper").addEventListener("click", (event) => {
    const btn = event.target.closest("[data-step]");
    if (!btn) return;
    step = Number(btn.dataset.step);
    save();
    renderAll();
  });

  $("#active-toggle").addEventListener("click", () => {
    block.active = !block.active;
    save();
    renderAll();
    toast(block.active ? "Guardian mode on." : "Guardian mode paused.");
  });

  $("#block-summary").addEventListener("click", (event) => {
    if (event.target.closest("#summary-toggle")) {
      block.active = !block.active;
      save();
      renderAll();
      toast(block.active ? "Guardian mode on." : "Guardian mode paused.");
    }
  });

  renderAll();
})();
