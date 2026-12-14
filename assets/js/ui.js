/* =========================================================
   HabitFlow — shared UI
   Icons, app chrome (sidebar + mobile tab bar), progress rings
   and small helpers used by every page.
   ========================================================= */
(function (window, document) {
  "use strict";

  /* ------------------------- icons ------------------------- */
  const PATHS = {
    check: '<polyline points="20 6 9 17 4 12"/>',
    plus: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
    minus: '<line x1="5" y1="12" x2="19" y2="12"/>',
    close: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
    "arrow-left": '<line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>',
    "arrow-right": '<line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>',
    "chevron-left": '<polyline points="15 18 9 12 15 6"/>',
    "chevron-right": '<polyline points="9 18 15 12 9 6"/>',
    calendar:
      '<rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>',
    chart:
      '<line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/>',
    gear:
      '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
    trophy:
      '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>',
    flame:
      '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
    run:
      '<circle cx="16.5" cy="4.5" r="2"/><path d="M13 9.5 9.5 13l2.5 2.5 1.5 5"/><path d="M9.5 13 6.5 16"/><path d="M9 8.5 5.5 10"/><path d="M11.5 8.5 16 11l2.5-1"/>',
    dumbbell:
      '<path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"/>',
    droplet: '<path d="M12 2.7s6 6.3 6 10.3a6 6 0 0 1-12 0c0-4 6-10.3 6-10.3z"/>',
    "phone-off":
      '<path d="M10.68 13.31a16 16 0 0 0 3.41 2.6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.42 19.42 0 0 1-3.33-2.67m-2.67-3.34a19.79 19.79 0 0 1-3.07-8.63A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91"/><line x1="23" y1="1" x2="1" y2="23"/>',
    lotus:
      '<circle cx="12" cy="12" r="3"/><path d="M12 2v4M12 18v4M4.9 4.9l2.8 2.8M16.3 16.3l2.8 2.8M2 12h4M18 12h4M4.9 19.1l2.8-2.8M16.3 7.7l2.8-2.8"/>',
    book:
      '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
    target:
      '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.4"/>',
    timer: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2"/><path d="M9 2h6"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    search: '<circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/>',
    cards:
      '<rect x="3" y="5" width="18" height="14" rx="2"/><line x1="7" y1="10" x2="17" y2="10"/><line x1="7" y1="14" x2="14" y2="14"/>',
    sun:
      '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    moon: '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>',
    home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/>',
    info: '<circle cx="12" cy="12" r="9"/><line x1="12" y1="11" x2="12" y2="16"/><line x1="12" y1="8" x2="12" y2="8.01"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    bell:
      '<path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/>',
    download:
      '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
    trash:
      '<polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
    play: '<polygon points="7 4 20 12 7 20 7 4"/>',
    pause: '<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>',
    refresh:
      '<polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/>',
    lock: '<rect x="3" y="11" width="18" height="10" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    zap: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
    flag: '<path d="M4 22V4"/><path d="M4 4h13l-2 4 2 4H4"/>',
    "trend-up": '<polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/>',
    "trend-down": '<polyline points="23 18 13.5 8.5 8.5 13.5 1 6"/><polyline points="17 18 23 18 23 12"/>',
    layers:
      '<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>',
    sparkle:
      '<path d="M12 3l1.9 4.8L19 9.7l-4.1 3.1L16 18l-4-2.6L8 18l1.1-5.2L5 9.7l5.1-1.9L12 3z"/>',
    clock: '<circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/>',
    menu: '<line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/>',
    "shield-check":
      '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><polyline points="9 12 11 14 15 10"/>',
    heart: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8z"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><polyline points="3.5 7 12 13 20.5 7"/>',
    eye: '<path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="2.6"/>',
    "eye-off": '<path d="M10.6 6.1A10.9 10.9 0 0 1 12 5.5c6.5 0 10 6.5 10 6.5a17.4 17.4 0 0 1-3 3.8M6.6 6.6C3.7 8.4 2 12 2 12s3.5 6.5 10 6.5a10.8 10.8 0 0 0 4.2-.8"/><line x1="3" y1="3" x2="21" y2="21"/>',
    cloud: '<path d="M17.5 19a4.5 4.5 0 0 0 .5-9 6.5 6.5 0 0 0-12.6 1.5A4 4 0 0 0 6 19z"/>',
    "cloud-off": '<path d="M17.5 19a4.5 4.5 0 0 0 2.6-8.2M15 5.6a6.5 6.5 0 0 0-9.6 5.9A4 4 0 0 0 6 19h8"/><line x1="3" y1="3" x2="21" y2="21"/>',
    key: '<circle cx="7.5" cy="15.5" r="4.5"/><path d="m11 12 9-9"/><path d="m16.5 6.5 3 3"/><path d="m14 9 3 3"/>',
    "log-out": '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>',
    "alert-circle": '<circle cx="12" cy="12" r="9"/><line x1="12" y1="7" x2="12" y2="13"/><line x1="12" y1="16.5" x2="12" y2="16.51"/>',
    "user-plus": '<circle cx="9" cy="8" r="4"/><path d="M2 21a7 7 0 0 1 14 0"/><line x1="19" y1="8" x2="19" y2="14"/><line x1="16" y1="11" x2="22" y2="11"/>',
    sync: '<polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.5 9a9 9 0 0 1 14.8-3.4L23 10M1 14l4.7 4.4A9 9 0 0 0 20.5 15"/>',
    moon2: '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>'
  };

  function icon(name, size) {
    const s = size || 20;
    const body = PATHS[name] || PATHS.target;
    return `<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
  }

  /* ------------------------- nav config ------------------------- */
  const NAV_GROUPS = [
    {
      group: "Tracker",
      items: [
        { id: "dashboard", label: "Dashboard", href: "dashboard.html", icon: "home" },
        { id: "insights", label: "Insights", href: "insights.html", icon: "chart" },
        { id: "badges", label: "Badges", href: "badges.html", icon: "trophy" }
      ]
    },
    {
      group: "Tools",
      items: [
        { id: "focus", label: "Focus timer", href: "focus.html", icon: "timer" },
        { id: "appblock", label: "App block", href: "app-block.html", icon: "shield" }
      ]
    },
    {
      group: "System",
      items: [
        { id: "how", label: "How it works", href: "how-it-works.html", icon: "layers" },
        { id: "settings", label: "Settings", href: "settings.html", icon: "gear" }
      ]
    }
  ];

  const TABS = [
    { id: "dashboard", label: "Habits", href: "dashboard.html", icon: "check" },
    { id: "insights", label: "Insights", href: "insights.html", icon: "chart" },
    { id: "badges", label: "Badges", href: "badges.html", icon: "trophy" },
    { id: "settings", label: "Settings", href: "settings.html", icon: "gear" }
  ];

  /* ------------------------- theme ------------------------- */
  function applyTheme() {
    const theme = (HF.state.user && HF.state.user.theme) || "dark";
    document.documentElement.setAttribute("data-theme", theme);
    document.querySelectorAll("[data-theme-label]").forEach((el) => {
      el.textContent = theme === "dark" ? "Dark" : "Light";
    });
    document.querySelectorAll("[data-theme-toggle]").forEach((btn) => {
      btn.innerHTML = icon(theme === "dark" ? "sun" : "moon", 18);
      btn.setAttribute("aria-label", theme === "dark" ? "Switch to light theme" : "Switch to dark theme");
    });
  }

  function toggleTheme() {
    HF.state.user.theme = HF.state.user.theme === "dark" ? "light" : "dark";
    HF.save();
    applyTheme();
  }

  /* ------------------------- chrome ------------------------- */
  function renderSidebar(active) {
    const mount = document.querySelector("[data-sidebar]");
    if (!mount) return;
    const user = HF.state.user;
    const initial = (user.name || "U").trim().charAt(0).toUpperCase();

    mount.innerHTML = `
      <aside class="sidebar">
        <a class="brand" href="index.html" aria-label="HabitFlow home">
          <span class="brand-mark">${icon("zap", 18)}</span>
          <span class="brand-text">Habit<span>Flow</span></span>
        </a>

        <a class="side-user" href="settings.html" title="Account & sync">
          <div class="avatar">${initial}</div>
          <div class="side-user-meta">
            <strong>${escapeHTML(user.name || "Friend")}</strong>
            <span data-sync-label>Local only</span>
          </div>
          ${user.pro ? '<span class="pro-dot" title="Pro">PRO</span>' : ""}
        </a>

        <nav class="side-nav">
          ${NAV_GROUPS.map(
            (group) => `
            <div class="nav-group">
              <p class="nav-group-label">${group.group}</p>
              ${group.items
                .map(
                  (item) => `
                <a class="side-link ${item.id === active ? "is-active" : ""}" href="${item.href}">
                  ${icon(item.icon, 18)}
                  <span>${item.label}</span>
                  ${item.id === active ? '<i class="active-bar"></i>' : ""}
                </a>`
                )
                .join("")}
            </div>`
          ).join("")}
        </nav>

        <div class="side-foot">
          <button class="theme-switch" type="button" data-theme-toggle>
            ${icon("sun", 18)}
          </button>
          <div class="theme-switch-text">
            <span>Appearance</span>
            <strong data-theme-label>Dark</strong>
          </div>
        </div>
      </aside>
    `;
  }

  function renderTabbar(active) {
    const mount = document.querySelector("[data-tabbar]");
    if (!mount) return;
    mount.innerHTML = `
      <nav class="tabbar" aria-label="Primary">
        ${TABS.map(
          (tab) => `
          <a class="tab ${tab.id === active ? "is-active" : ""}" href="${tab.href}">
            <span class="tab-icon">${icon(tab.icon, 19)}</span>
            <span>${tab.label}</span>
          </a>`
        ).join("")}
      </nav>
    `;
  }

  function hydrateIcons(root) {
    (root || document).querySelectorAll("[data-icon]").forEach((el) => {
      el.innerHTML = icon(el.getAttribute("data-icon"), Number(el.getAttribute("data-size")) || 20);
    });
  }

  function initChrome(active, options) {
    const opts = options || {};
    applyTheme();
    renderSidebar(active);
    if (opts.tabbar !== false) renderTabbar(active);
    hydrateIcons();
    applyTheme();

    document.querySelectorAll("[data-theme-toggle]").forEach((btn) => {
      btn.addEventListener("click", toggleTheme);
    });
    if (opts.tabbar === false) document.body.classList.add("no-tabbar");

    if (window.HFCloud && window.HFCloud.subscribe) {
      window.HFCloud.subscribe((status) => {
        const label =
          status.mode === "cloud"
            ? status.sync === "error"
              ? "Sync issue"
              : "Cloud sync"
            : status.mode === "local"
              ? "This device"
              : "Sign in to sync";
        document.querySelectorAll("[data-sync-label]").forEach((el) => {
          el.textContent = label;
        });
        document.querySelectorAll("a.side-user").forEach((link) => {
          link.setAttribute("href", status.user ? "settings.html" : "login.html");
          link.setAttribute("title", status.user ? "Account & sync" : "Sign in to sync your habits");
        });
      });
    }
  }

  /* ------------------------- helpers ------------------------- */
  function inkFor(hex) {
    const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || ""));
    if (!m) return "#ffffff";
    const n = parseInt(m[1], 16);
    const r = (n >> 16) & 255;
    const g = (n >> 8) & 255;
    const b = n & 255;
    return (r * 299 + g * 587 + b * 114) / 1000 > 150 ? "#0b1116" : "#ffffff";
  }

  function escapeHTML(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, (c) => {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function ring(pct, color, label, opts) {
    const o = opts || {};
    const size = o.size || 84;
    const stroke = o.stroke || 6.5;
    const r = (size - stroke) / 2;
    const c = 2 * Math.PI * r;
    const clamped = Math.max(0, Math.min(1, Number(pct) || 0));
    const offset = c * (1 - clamped);
    return `
      <div class="ring" style="width:${size}px;height:${size}px">
        <svg viewBox="0 0 ${size} ${size}">
          <circle class="ring-track" cx="${size / 2}" cy="${size / 2}" r="${r}" stroke-width="${stroke}"/>
          <circle class="ring-fill" cx="${size / 2}" cy="${size / 2}" r="${r}" stroke="${color}" stroke-width="${stroke}"
            stroke-dasharray="${c.toFixed(2)}" stroke-dashoffset="${offset.toFixed(2)}"/>
        </svg>
        <span class="ring-label ${o.labelClass || ""}">${label}</span>
      </div>`;
  }

  function greeting() {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning,";
    if (hour < 18) return "Good afternoon,";
    return "Good evening,";
  }

  /* ------------------------- toast ------------------------- */
  let toastEl = null;
  let toastTimer = null;
  function toast(message, kind) {
    if (!toastEl) {
      toastEl = document.createElement("div");
      toastEl.className = "toast";
      toastEl.setAttribute("role", "status");
      document.body.appendChild(toastEl);
    }
    toastEl.className = "toast is-visible " + (kind || "");
    toastEl.innerHTML = `${icon(kind === "error" ? "info" : "check", 16)}<span>${escapeHTML(message)}</span>`;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("is-visible"), 2600);
  }

  /* ------------------------- modal ------------------------- */
  function openModal(id) {
    const el = typeof id === "string" ? document.getElementById(id) : id;
    if (!el) return;
    el.classList.add("is-open");
    document.body.classList.add("modal-open");
    const focusable = el.querySelector("input, button, select, textarea");
    if (focusable) setTimeout(() => focusable.focus(), 60);
  }

  function closeModal(id) {
    const el = typeof id === "string" ? document.getElementById(id) : id;
    if (!el) return;
    el.classList.remove("is-open");
    if (!document.querySelector(".modal.is-open")) document.body.classList.remove("modal-open");
  }

  function bindModals() {
    document.addEventListener("click", (event) => {
      const target = event.target;
      if (!target || !target.closest) return;

      const closer = target.closest("[data-close]");
      if (closer) {
        closeModal(closer.getAttribute("data-close"));
        return;
      }

      if (target.classList && target.classList.contains("modal")) {
        closeModal(target);
        return;
      }

      const opener = target.closest("[data-open]");
      if (opener) {
        event.preventDefault();
        openModal(opener.getAttribute("data-open"));
      }
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        const open = document.querySelector(".modal.is-open");
        if (open) closeModal(open);
      }
    });
  }

  function download(filename, text) {
    const blob = new Blob([text], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  bindModals();

  const UI = {
    icon,
    ring,
    inkFor,
    escapeHTML,
    initChrome,
    hydrateIcons,
    applyTheme,
    toggleTheme,
    toast,
    openModal,
    closeModal,
    greeting,
    download,
    iconNames: Object.keys(PATHS)
  };

  window.UI = UI;

  // expose escapeHTML globally for convenience in page scripts
  window.esc = escapeHTML;
})(window, document);
