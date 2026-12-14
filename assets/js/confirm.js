/* =========================================================
   HabitFlow — email confirmation landing
   ---------------------------------------------------------
   Supabase sends the confirmation link here. The cloud client
   reads the session straight out of the URL, so the person is
   already signed in — this page just says so and points at the
   dashboard.
   ========================================================= */
(function (window, document) {
  "use strict";

  const $ = (sel) => document.querySelector(sel);
  const CLOUD = window.HFCloud || null;

  const raw = String(window.__hfLink || window.location.hash || "") +
    (window.__hfLink ? "" : String(window.location.search || ""));
  const params = new URLSearchParams(raw.replace(/^[#?]/, ""));
  const linkError = params.get("error_description") || params.get("error") || "";

  function show(view) {
    document.querySelectorAll("[data-confirm-view]").forEach((section) => {
      section.hidden = section.getAttribute("data-confirm-view") !== view;
    });
  }

  function friendlyLinkError(text) {
    const lower = String(text || "").toLowerCase();
    if (lower.includes("expired")) return "This confirmation link has expired. Sign in to check your account.";
    if (lower.includes("already") || lower.includes("invalid") || lower.includes("denied")) {
      return "This link is invalid or has already been used. Try signing in instead.";
    }
    return "This confirmation link couldn't be verified. Try signing in instead.";
  }

  function renderSuccess(user) {
    const name = String((user && user.name) || "").trim();
    const email = String((user && user.email) || "").trim();
    const nameEl = $("#confirm-name");
    if (nameEl) nameEl.textContent = name ? ", " + name.split(/\s+/)[0] : "";
    const emailEl = $("#confirm-email");
    if (emailEl) emailEl.textContent = email || "your account";
    show("success");
  }

  function fail(message) {
    const el = $("#confirm-error-text");
    if (el) el.textContent = message;
    show("error");
  }

  UI.applyTheme();
  UI.hydrateIcons();

  document.querySelectorAll("[data-theme-toggle]").forEach((btn) => {
    btn.addEventListener("click", () => UI.toggleTheme());
  });

  if (linkError) {
    fail(friendlyLinkError(linkError));
    return;
  }

  if (!CLOUD || !CLOUD.configured) {
    fail("Cloud accounts aren't set up on this site yet, so there's nothing to confirm here.");
    return;
  }

  let settled = false;

  /* The session can arrive while the client is starting up. */
  CLOUD.onAuthChange((event, session) => {
    if (settled || !session || !session.user) return;
    settled = true;
    renderSuccess(CLOUD.getStatus().user);
  });

  show("checking");

  CLOUD.ready()
    .then(() => {
      if (settled) return;
      const status = CLOUD.getStatus();
      if (status.user) {
        settled = true;
        renderSuccess(status.user);
        return;
      }
      /* Give URL detection a beat to finish before giving up. */
      window.setTimeout(() => {
        if (settled) return;
        const again = CLOUD.getStatus();
        if (again.user) {
          settled = true;
          renderSuccess(again.user);
        } else {
          show("idle");
        }
      }, 2400);
    })
    .catch(() => {
      if (!settled) show("idle");
    });
})(window, document);
