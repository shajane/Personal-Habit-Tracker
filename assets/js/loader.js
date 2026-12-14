/* =========================================================
   HabitFlow — branded page loader
   Shows a short splash while the page settles. First page in
   a tab gets a little longer, later pages stay quick.
   Tune the three constants below if you want a different pace.
   ========================================================= */
(function () {
  "use strict";

  var FIRST_MS = 1000; // first page opened in this tab
  var NEXT_MS = 400; // later page loads
  var MAX_MS = 2500; // never trap the page behind a slow asset

  var body = document.body;
  if (!body) return;

  // Respect users who ask the OS to reduce motion.
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  var first = true;
  try {
    first = !sessionStorage.getItem("habitflow.splash");
    sessionStorage.setItem("habitflow.splash", "1");
  } catch (err) {
    /* private mode — show the short version */
  }

  var min = first ? FIRST_MS : NEXT_MS;
  var start = Date.now();

  var overlay = document.createElement("div");
  overlay.className = "hf-loader";
  overlay.id = "hf-loader";
  overlay.setAttribute("aria-hidden", "true");
  overlay.innerHTML =
    '<div class="hf-loader-inner">' +
    '<span class="hf-loader-mark">' +
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>' +
    "</svg>" +
    "</span>" +
    '<span class="hf-loader-word">Habit<span>Flow</span></span>' +
    '<span class="hf-loader-bar"><i></i></span>' +
    '<span class="hf-loader-copy">Getting things ready…</span>' +
    "</div>";

  body.insertBefore(overlay, body.firstChild);

  var finished = false;
  function remove() {
    if (finished) return;
    finished = true;
    overlay.classList.add("is-done");
    setTimeout(function () {
      if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
    }, 360);
  }

  function reveal() {
    var wait = Math.max(0, min - (Date.now() - start));
    setTimeout(remove, wait);
  }

  if (document.readyState === "loading") {
    // The page's own scripts run before DOMContentLoaded, so the app UI is
    // ready by then — no need to wait for every font and image.
    document.addEventListener("DOMContentLoaded", reveal, { once: true });
  } else {
    reveal();
  }

  // Safety net: a stalled image/font must not keep the splash up forever.
  setTimeout(reveal, MAX_MS);

  // Back/forward cache restores should skip the animation entirely.
  window.addEventListener("pageshow", function (event) {
    if (event.persisted) remove();
  });
})();
