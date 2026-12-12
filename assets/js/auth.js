/* =========================================================
   HabitFlow — account pages (sign up, sign in, reset)
   ---------------------------------------------------------
   Works in both modes from cloud.js:
   • CLOUD — Supabase email/password auth
   • LOCAL — accounts kept in this browser (clearly labelled)
   ========================================================= */
(function (window, document) {
  "use strict";

  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const CLOUD = window.HFCloud || null;
  const MIN_PASSWORD = (CLOUD && CLOUD.minPassword) || 8;
  const PAGE = document.body.getAttribute("data-auth-page") || "login";
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  let currentView = PAGE;

  UI.applyTheme();
  UI.hydrateIcons();

  /* ------------------------- theme ------------------------- */
  $$("[data-theme-toggle]").forEach((btn) => {
    btn.addEventListener("click", () => UI.toggleTheme());
  });

  /* ------------------------- password visibility ------------------------- */
  $$("[data-pw-toggle]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const input = document.getElementById(btn.getAttribute("data-pw-toggle"));
      if (!input) return;
      const reveal = input.type === "password";
      input.type = reveal ? "text" : "password";
      btn.innerHTML = UI.icon(reveal ? "eye-off" : "eye", 16);
      btn.setAttribute("aria-label", reveal ? "Hide password" : "Show password");
      input.focus({ preventScroll: true });
    });
  });

  /* ------------------------- view helpers ------------------------- */
  function show(view) {
    currentView = view;
    $$("[data-auth-view]").forEach((section) => {
      section.hidden = section.getAttribute("data-auth-view") !== view;
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
    const first = $("[data-auth-view]:not([hidden]) input");
    if (first && window.matchMedia("(min-width: 960px)").matches) {
      window.setTimeout(() => first.focus({ preventScroll: true }), 80);
    }
  }

  function nextTarget() {
    const raw = new URLSearchParams(window.location.search).get("next");
    return raw && /^[a-z0-9][a-z0-9-]*\.html$/i.test(raw) ? raw : "dashboard.html";
  }

  function setAlert(el, kind, message) {
    if (!el) return;
    if (!kind) {
      el.className = "auth-alert";
      el.innerHTML = "";
      return;
    }
    el.className = `auth-alert is-visible is-${kind}`;
    el.innerHTML = `${UI.icon(kind === "success" ? "check" : "alert-circle", 16)}<div>${UI.escapeHTML(message)}</div>`;
  }

  function clearErrors(form) {
    $$(".auth-field", form).forEach((wrap) => {
      wrap.classList.remove("has-error");
      const slot = $(".field-error", wrap);
      if (slot) slot.textContent = "";
    });
    const terms = $("#terms-wrap");
    if (terms) terms.classList.remove("has-error");
  }

  function fieldError(form, name, message) {
    const wrap = $(`[data-field="${name}"]`, form);
    if (!wrap) return;
    wrap.classList.toggle("has-error", Boolean(message));
    const slot = $(`[data-error-for="${name}"]`, wrap);
    if (slot) slot.textContent = message || "";
  }

  function setBusy(btn, busy, label) {
    const labelEl = $("[data-submit-label]", btn);
    const spinner = $(".auth-spinner", btn);
    if (label && labelEl) labelEl.textContent = label;
    if (spinner) spinner.hidden = !busy;
    btn.disabled = busy;
    btn.setAttribute("aria-busy", busy ? "true" : "false");
  }

  function describeError(err) {
    return (err && err.message) || "Something went wrong. Try again.";
  }

  function timeAgo(ms) {
    if (!ms) return "";
    const secs = Math.max(1, Math.round((Date.now() - ms) / 1000));
    if (secs < 60) return "just now";
    const mins = Math.round(secs / 60);
    if (mins < 60) return `${mins} minute${mins === 1 ? "" : "s"} ago`;
    const hours = Math.round(mins / 60);
    if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;
    const days = Math.round(hours / 24);
    return `${days} day${days === 1 ? "" : "s"} ago`;
  }

  /* ------------------------- mode note ------------------------- */
  function renderModeNote() {
    const note = $("#auth-note");
    if (!note) return;
    if (!CLOUD) {
      note.className = "auth-note";
      note.innerHTML = `${UI.icon("alert-circle", 16)}<div><strong>Account service unavailable.</strong> Reload the page, or keep using HabitFlow without an account.</div>`;
      return;
    }
    if (CLOUD.configured) {
      note.className = "auth-note is-ok";
      note.innerHTML = `${UI.icon("cloud", 16)}<div><strong>Cloud sync ready.</strong> Sign in on your phone and PC to keep every check-in together.</div>`;
    } else {
      note.className = "auth-note is-local";
      note.innerHTML = `${UI.icon("cloud-off", 16)}<div><strong>Device-only accounts.</strong> Accounts work in this browser right now. For real cross-device sync, add your Supabase keys in <code>assets/js/config.js</code> — the README walks through it.</div>`;
    }
  }

  /* ------------------------- signed-in view ------------------------- */
  function renderSignedIn(status) {
    const user = status.user;
    if (!user) return;
    const display = user.name || String(user.email || "").split("@")[0] || "Friend";
    const avatar = $("#who-avatar");
    if (avatar) avatar.textContent = display.charAt(0).toUpperCase();
    const nameEl = $("#who-name");
    if (nameEl) nameEl.textContent = display;
    const emailEl = $("#who-email");
    if (emailEl) emailEl.textContent = user.email || "Signed in";

    const note = $("#signed-note");
    const copy = $("#signed-note-copy");
    if (!note || !copy) return;

    if (user.mode === "cloud") {
      note.className = "auth-note is-ok";
      if (status.sync === "error") {
        note.className = "auth-note is-local";
        copy.textContent = `Cloud sync needs attention: ${status.error || "check your connection."}`;
      } else if (status.sync === "syncing") {
        copy.textContent = "Syncing your latest check-ins…";
      } else if (status.syncedAt) {
        copy.textContent = `Synced ${timeAgo(status.syncedAt)}. Edits follow you to every device.`;
      } else {
        copy.textContent = "Cloud sync is on. Edits follow you to every device.";
      }
    } else {
      note.className = "auth-note is-local";
      copy.textContent =
        "This account lives in this browser only. Add Supabase keys in assets/js/config.js to sync across devices.";
    }
  }

  /* ------------------------- sign up ------------------------- */
  const signupForm = $("#signup-form");
  if (signupForm) {
    signupForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      clearErrors(signupForm);
      setAlert($("#auth-alert"));

      const name = $("#name").value.trim();
      const email = $("#email").value.trim();
      const password = $("#password").value;
      const confirm = $("#confirm").value;
      const terms = $("#terms");
      let valid = true;

      if (name.length < 2) {
        fieldError(signupForm, "name", "Enter your name (at least 2 characters).");
        valid = false;
      }
      if (!EMAIL_RE.test(email)) {
        fieldError(signupForm, "email", "Enter a valid email address.");
        valid = false;
      }
      if (password.length < MIN_PASSWORD) {
        fieldError(signupForm, "password", `Use at least ${MIN_PASSWORD} characters.`);
        valid = false;
      }
      if (confirm !== password) {
        fieldError(signupForm, "confirm", "The two passwords don't match.");
        valid = false;
      }
      if (!terms.checked) {
        $("#terms-wrap").classList.add("has-error");
        valid = false;
      }
      if (!valid) return;

      if (!CLOUD) {
        setAlert($("#auth-alert"), "error", "Accounts aren't available right now. Reload the page and try again.");
        return;
      }

      const btn = $("#submit-btn");
      setBusy(btn, true, "Creating account…");
      try {
        const result = await CLOUD.signUp({ name, email, password });
        if (result && result.needsConfirmation) {
          const target = $("#confirm-email");
          if (target) target.textContent = email;
          show("confirm");
        } else {
          window.location.href = nextTarget();
        }
      } catch (err) {
        setAlert($("#auth-alert"), "error", describeError(err));
      } finally {
        setBusy(btn, false, "Create my account");
      }
    });
  }

  /* ------------------------- sign in ------------------------- */
  const loginForm = $("#login-form");
  if (loginForm) {
    loginForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      clearErrors(loginForm);
      setAlert($("#auth-alert"));

      const email = $("#email").value.trim();
      const password = $("#password").value;
      let valid = true;

      if (!EMAIL_RE.test(email)) {
        fieldError(loginForm, "email", "Enter a valid email address.");
        valid = false;
      }
      if (!password) {
        fieldError(loginForm, "password", "Enter your password.");
        valid = false;
      }
      if (!valid) return;

      if (!CLOUD) {
        setAlert($("#auth-alert"), "error", "Accounts aren't available right now. Reload the page and try again.");
        return;
      }

      const btn = $("#submit-btn");
      setBusy(btn, true, "Signing in…");
      try {
        await CLOUD.signIn({ email, password });
        window.location.href = nextTarget();
      } catch (err) {
        setAlert($("#auth-alert"), "error", describeError(err));
        setBusy(btn, false, "Sign in");
      }
    });
  }

  /* ------------------------- forgot password ------------------------- */
  const forgotLink = $("#forgot-link");
  if (forgotLink) {
    forgotLink.addEventListener("click", (event) => {
      event.preventDefault();
      setAlert($("#auth-alert"));
      const email = loginForm && $("#email") ? $("#email").value.trim() : "";
      const resetEmail = $("#reset-email");
      if (resetEmail && email) resetEmail.value = email;
      setAlert($("#reset-alert"));
      show("reset");
    });
  }

  const resetForm = $("#reset-form");
  if (resetForm) {
    $("#reset-cancel").addEventListener("click", () => {
      setAlert($("#reset-alert"));
      show("login");
    });

    resetForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      clearErrors(resetForm);
      setAlert($("#reset-alert"));

      const email = $("#reset-email").value.trim();
      if (!EMAIL_RE.test(email)) {
        fieldError(resetForm, "email", "Enter a valid email address.");
        return;
      }
      if (!CLOUD) {
        setAlert($("#reset-alert"), "error", "Password reset isn't available right now. Reload the page and try again.");
        return;
      }

      const btn = $("#reset-btn");
      setBusy(btn, true, "Sending…");
      try {
        await CLOUD.resetPassword(email);
        setAlert(
          $("#reset-alert"),
          "success",
          "If an account exists for that email, a reset link is on its way. Check your inbox and spam folder."
        );
        resetForm.reset();
      } catch (err) {
        setAlert($("#reset-alert"), "error", describeError(err));
      } finally {
        setBusy(btn, false, "Send reset link");
      }
    });
  }

  /* ------------------------- set a new password ------------------------- */
  const recoveryForm = $("#recovery-form");
  if (recoveryForm) {
    recoveryForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      clearErrors(recoveryForm);
      setAlert($("#recovery-alert"));

      const password = $("#new-password").value;
      const confirm = $("#new-confirm").value;
      let valid = true;

      if (password.length < MIN_PASSWORD) {
        fieldError(recoveryForm, "password", `Use at least ${MIN_PASSWORD} characters.`);
        valid = false;
      }
      if (confirm !== password) {
        fieldError(recoveryForm, "confirm", "The two passwords don't match.");
        valid = false;
      }
      if (!valid) return;

      if (!CLOUD) {
        setAlert($("#recovery-alert"), "error", "Accounts aren't available right now. Reload the page and try again.");
        return;
      }

      const btn = $("#recovery-btn");
      setBusy(btn, true, "Saving…");
      try {
        await CLOUD.updatePassword(password);
        setAlert($("#recovery-alert"), "success", "Password updated. Taking you to your dashboard…");
        window.setTimeout(() => {
          window.location.href = "dashboard.html";
        }, 900);
      } catch (err) {
        setAlert($("#recovery-alert"), "error", describeError(err));
        setBusy(btn, false, "Save new password");
      }
    });
  }

  /* ------------------------- sign out ------------------------- */
  const signoutBtn = $("#signout-btn");
  if (signoutBtn) {
    signoutBtn.addEventListener("click", async () => {
      if (!CLOUD) return;
      signoutBtn.disabled = true;
      signoutBtn.textContent = "Signing out…";
      try {
        await CLOUD.signOut();
      } catch (err) {}
      show(PAGE);
      signoutBtn.disabled = false;
      signoutBtn.textContent = "Sign out";
    });
  }

  /* ------------------------- boot ------------------------- */
  renderModeNote();
  show(PAGE);

  async function boot() {
    if (!CLOUD) return;
    const recoveryLink = /(^|[#&?])type=recovery/.test(window.location.hash + window.location.search);
    if (recoveryLink) show("recovery");

    try {
      await CLOUD.ready();
    } catch (err) {}

    const status = CLOUD.getStatus();
    if (!status.user && status.configured && status.sync === "error") {
      const note = $("#auth-note");
      if (note) {
        note.className = "auth-note is-local";
        note.innerHTML = `${UI.icon("alert-circle", 16)}<div><strong>Cloud sync is offline.</strong> ${UI.escapeHTML(
          status.error || "Check your connection."
        )} Device-only accounts still work for now.</div>`;
      }
    }
    if (recoveryLink || status.lastEvent === "PASSWORD_RECOVERY") {
      show("recovery");
      return;
    }

    if (status.user) {
      renderSignedIn(status);
      show("signedin");
    }

    CLOUD.subscribe((next) => {
      if (currentView === "signedin") renderSignedIn(next);
    });

    CLOUD.onAuthChange((event) => {
      if (event === "PASSWORD_RECOVERY") show("recovery");
      if (event === "SIGNED_OUT" && currentView === "signedin") show(PAGE);
    });
  }

  boot();
})(window, document);
