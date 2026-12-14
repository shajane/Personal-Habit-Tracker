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
      pill.textContent = "Saved";
    }, 1400);
  }

  /* ------------------------- profile ------------------------- */
  $("#name-input").value = user.name || "";
  $("#week-start").value = String(typeof user.weekStart === "number" ? user.weekStart : 1);

  $("#name-input").addEventListener("input", (event) => {
    user.name = event.target.value.trim() || "Friend";
    HF.save();
    flashSaved();

    if (window.HFCloud) {
      HFCloud.updateName(user.name);
      renderAccount(HFCloud.getStatus());
    }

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

  /* ------------------------- account & sync ------------------------- */
  function timeAgo(ms) {
    if (!ms) return "";
    const mins = Math.max(1, Math.round((Date.now() - ms) / 60000));
    if (mins < 60) return `${mins} min${mins === 1 ? "" : "s"} ago`;
    const hours = Math.round(mins / 60);
    if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;
    return `${Math.round(hours / 24)} day${Math.round(hours / 24) === 1 ? "" : "s"} ago`;
  }

  function renderAccount(status) {
    const guest = $("#account-guest");
    const box = $("#account-user");
    const hint = $("#account-hint");
    const switchLink = $("#account-switch-link");
    if (!guest || !box) return;

    if (!status || !status.user) {
      guest.hidden = false;
      box.hidden = true;
      if (switchLink) switchLink.hidden = true;
      if (hint) {
        hint.textContent = status && status.configured
          ? ""
          : "Accounts are optional. Add Supabase keys in assets/js/config.js to turn on cross-device sync.";
      }
      return;
    }

    guest.hidden = true;
    box.hidden = false;
    if (switchLink) switchLink.hidden = false;

    const display = status.user.name || String(status.user.email || "").split("@")[0] || "Friend";
    $("#account-avatar").textContent = display.charAt(0).toUpperCase();
    $("#account-name").textContent = display;
    $("#account-email").textContent = status.user.email || "Signed in";

    const cloud = status.mode === "cloud";
    const mode = $("#account-mode");
    mode.textContent = cloud ? "Cloud sync" : "This device";
    mode.className = `pill ${cloud ? "pill--ok" : "pill--muted"}`;

    const syncEl = $("#account-sync");
    const syncBtn = $("#account-sync-btn");
    if (cloud) {
      syncBtn.hidden = false;
      if (status.sync === "error") syncEl.textContent = "Sync issue — retry";
      else if (status.sync === "syncing") syncEl.textContent = "Syncing…";
      else if (status.syncedAt) syncEl.textContent = `Synced ${timeAgo(status.syncedAt)}`;
      else syncEl.textContent = "Ready to sync";
    } else {
      syncBtn.hidden = true;
      syncEl.textContent = "Saved in this browser";
    }

    if (hint) {
      hint.textContent = cloud
        ? "Changes save to the cloud automatically and new check-ins are pulled when you return to this tab."
        : "Local account — stored in this browser only. Follow the README to connect Supabase for real cross-device sync.";
    }
  }

  if (window.HFCloud) {
    HFCloud.subscribe(renderAccount);

    const syncBtn = $("#account-sync-btn");
    if (syncBtn) {
      syncBtn.addEventListener("click", async () => {
        const label = syncBtn.innerHTML;
        syncBtn.disabled = true;
        syncBtn.textContent = "Syncing…";
        try {
          const result = await HFCloud.syncNow();
          toast(result && result.pulled ? "Pulled the newest data from the cloud." : "Synced to the cloud.");
        } catch (err) {
          toast(err.message || "Sync failed. Check your connection.", "error");
        } finally {
          syncBtn.disabled = false;
          syncBtn.innerHTML = label;
          UI.hydrateIcons(syncBtn);
        }
      });
    }

    const signout = $("#account-signout");
    if (signout) {
      signout.addEventListener("click", async () => {
        if (!window.confirm("Sign out of this account? Your habits stay on this device.")) return;
        signout.disabled = true;
        try {
          await HFCloud.signOut();
        } catch (err) {}
        window.location.reload();
      });
    }
  }

  renderStats();
})();
