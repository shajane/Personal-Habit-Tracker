/* =========================================================
   Settings — profile, appearance, reminders, data
   ========================================================= */
(function () {
  "use strict";

  const $ = (sel) => document.querySelector(sel);
  const { toast } = UI;

  UI.initChrome("settings");

  const user = HF.state.user;
  const SESSION_KEY = "habitflow.sessions";

  /* ------------------------- switches ------------------------- */
  function setSwitch(el, on) {
    el.classList.toggle("is-on", !!on);
    el.setAttribute("aria-checked", on ? "true" : "false");
  }

  function flashSaved() {
    const pill = $("#save-state");
    pill.textContent = "Saved";
    setTimeout(() => {
      pill.textContent = "Saved locally";
    }, 1400);
  }

  /* ------------------------- profile ------------------------- */
  $("#name-input").value = user.name || "";
  $("#week-start").value = String(typeof user.weekStart === "number" ? user.weekStart : 1);

  $("#name-input").addEventListener("input", (event) => {
    user.name = event.target.value.trim() || "Friend";
    HF.save();
    flashSaved();

    const nameEl = document.querySelector(".side-user-meta strong");
    if (nameEl) nameEl.textContent = user.name;
    const avatar = document.querySelector(".side-user .avatar");
    if (avatar) avatar.textContent = user.name.charAt(0).toUpperCase();
  });

  $("#week-start").addEventListener("change", (event) => {
    user.weekStart = Number(event.target.value);
    HF.save();
    flashSaved();
    toast("Calendar weeks will start on " + event.target.selectedOptions[0].textContent + ".");
  });

  /* ------------------------- appearance ------------------------- */
  function syncTheme() {
    const dark = (user.theme || "dark") === "dark";
    setSwitch($("#theme-switch"), dark);
    $("#theme-name").textContent = dark ? "On" : "Off";
    $("#theme-copy").textContent = dark
      ? "On — dark is the default. Turn it off for light mode."
      : "Off — light mode is on. Turn it back on for dark.";
  }
  syncTheme();

  $("#theme-switch").addEventListener("click", () => {
    UI.toggleTheme();
    syncTheme();
    flashSaved();
  });

  setSwitch($("#review-switch"), user.reviewCard !== false);
  $("#review-switch").addEventListener("click", () => {
    user.reviewCard = user.reviewCard === false;
    setSwitch($("#review-switch"), user.reviewCard);
    HF.save();
    flashSaved();
    toast(user.reviewCard ? "Week in Review card shown." : "Week in Review card hidden.");
  });

  /* ------------------------- reminders ------------------------- */
  setSwitch($("#reminder-switch"), user.reminders !== false);
  $("#reminder-switch").addEventListener("click", () => {
    user.reminders = user.reminders === false;
    setSwitch($("#reminder-switch"), user.reminders);
    HF.save();
    flashSaved();
    toast(user.reminders ? "Daily reminder enabled." : "Daily reminder muted.");
  });

  setSwitch($("#streak-switch"), user.streakGuard !== false);
  $("#streak-switch").addEventListener("click", () => {
    user.streakGuard = user.streakGuard === false;
    setSwitch($("#streak-switch"), user.streakGuard);
    HF.save();
    flashSaved();
  });

  /* ------------------------- stats ------------------------- */
  function renderStats() {
    let checkins = 0;
    HF.habits().forEach((habit) => {
      checkins += HF.daysDone(habit);
    });
    const badges = HF.allBadges();

    $("#stat-habits").textContent = HF.habits().length;
    $("#stat-checkins").textContent = checkins;
    $("#stat-streak").textContent = `${HF.bestStreak()}d`;
    $("#stat-badges").textContent = `${badges.earned}/${badges.total}`;

    const bytes = new Blob([JSON.stringify(HF.state)]).size;
    const sessions = (function () {
      try {
        return JSON.parse(localStorage.getItem(SESSION_KEY) || "[]").length;
      } catch (err) {
        return 0;
      }
    })();
    $("#storage-line").textContent = `${(bytes / 1024).toFixed(1)} KB stored in this browser · ${sessions} focus session${sessions === 1 ? "" : "s"} logged.`;
  }

  /* ------------------------- data ------------------------- */
  $("#export-btn").addEventListener("click", () => {
    UI.download("habitflow-backup.json", HF.exportJSON());
    toast("Backup downloaded.");
  });

  $("#clear-sessions").addEventListener("click", () => {
    if (!window.confirm("Clear the focus session history? Habit check-ins are not affected.")) return;
    localStorage.removeItem(SESSION_KEY);
    renderStats();
    toast("Focus sessions cleared.");
  });

  $("#reset-btn").addEventListener("click", () => {
    if (!window.confirm("Reset all demo data? This restores the sample habits and history.")) return;
    HF.reset();
    window.location.href = "dashboard.html";
  });

  renderStats();
})();
