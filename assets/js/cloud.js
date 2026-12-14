/* =========================================================
   HabitFlow — accounts & sync
   ---------------------------------------------------------
   Two modes, chosen automatically:

   • CLOUD  — Supabase auth + a private row per user in the
              `habitflow_states` table. Works on every device.
   • LOCAL  — if no Supabase keys are configured, accounts are
              kept in this browser only (clearly labelled).

   The rest of the app keeps using HF.state as before; this
   file mirrors saves to the cloud and can replace the local
   state when a newer copy arrives from another device.
   ========================================================= */
(function (window, document) {
  "use strict";

  const CFG = window.HF_CONFIG || {};
  const CLOUD_ON = Boolean(CFG.supabaseUrl && CFG.supabaseAnonKey);
  const TABLE = CFG.table || "habitflow_states";
  const SUPABASE_CDN = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/dist/umd/supabase.js";

  const LOCAL_SESSION_KEY = "habitflow.localSession.v1";
  const ACCOUNTS_KEY = "habitflow.accounts.v1";
  const ACCOUNT_STATE_PREFIX = "habitflow.accountState.";
  const GUEST_STATE_KEY = "habitflow.guestState.v1";
  const MIN_PASSWORD = 8;

  let sb = null;
  let cloudSession = null;
  let localUser = readLocalSession();
  let syncState = "idle"; // idle | syncing | synced | error
  let lastError = "";
  let syncedAt = 0;
  let suppress = false;
  let initPromise = null;
  let pushTimer = null;
  let watchersStarted = false;
  let lastAuthEvent = "";
  let nameTimer = null;

  const statusListeners = new Set();
  const authListeners = new Set();

  /* ------------------------- storage ------------------------- */
  function readJSON(key, fallback) {
    try {
      const raw = window.localStorage.getItem(key);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return parsed == null ? fallback : parsed;
    } catch (err) {
      return fallback;
    }
  }

  function writeJSON(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch (err) {}
  }

  function readLocalSession() {
    const session = readJSON(LOCAL_SESSION_KEY, null);
    return session && session.id && session.email ? session : null;
  }

  const readAccounts = () => readJSON(ACCOUNTS_KEY, {});
  const writeAccounts = (list) => writeJSON(ACCOUNTS_KEY, list);

  /* ------------------------- helpers ------------------------- */
  const normalizeEmail = (value) => String(value || "").trim().toLowerCase();

  function assertEmail(email) {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new Error("Enter a valid email address.");
    }
  }

  function assertPassword(password) {
    if (String(password || "").length < MIN_PASSWORD) {
      throw new Error(`Use at least ${MIN_PASSWORD} characters for your password.`);
    }
  }

  function friendlyError(message) {
    const text = String(message || "");
    const lower = text.toLowerCase();
    if (lower.includes("invalid login credentials")) return "Email or password is incorrect.";
    if (lower.includes("user already registered") || lower.includes("already registered")) {
      return "That email already has an account. Try signing in instead.";
    }
    if (lower.includes("email not confirmed")) return "Confirm your email first — check your inbox.";
    if (lower.includes("password should be")) return `Use at least ${MIN_PASSWORD} characters for your password.`;
    if (lower.includes("rate limit")) return "Too many attempts. Wait a minute and try again.";
    if (lower.includes("invalid api key")) return "The Supabase key in config.js looks wrong.";
    if (lower.includes("failed to fetch") || lower.includes("network")) {
      return "Can't reach the cloud right now. Check your connection.";
    }
    return text || "Something went wrong. Try again.";
  }

  function randomHex(bytes) {
    const arr = new Uint8Array(bytes);
    if (window.crypto && window.crypto.getRandomValues) {
      window.crypto.getRandomValues(arr);
    } else {
      for (let i = 0; i < arr.length; i++) arr[i] = Math.floor(Math.random() * 256);
    }
    return Array.from(arr).map((b) => b.toString(16).padStart(2, "0")).join("");
  }

  async function hashPassword(password, salt) {
    const text = `${salt}:${password}`;
    if (window.crypto && window.crypto.subtle && window.TextEncoder) {
      const digest = await window.crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
      return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
    }
    /* fallback for browsers without SubtleCrypto (demo mode only) */
    let hash = 2166136261;
    for (let i = 0; i < text.length; i++) {
      hash ^= text.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    return `fnv${(hash >>> 0).toString(16)}`;
  }

  /* Names that came from the demo seed rather than the person. If the
     profile still has one of these, the account name may replace it. */
  const PLACEHOLDER_NAMES = ["", "mary", "friend", "user"];

  function isPlaceholderName(value) {
    return PLACEHOLDER_NAMES.indexOf(String(value || "").trim().toLowerCase()) !== -1;
  }

  function accountName() {
    if (!cloudSession || !cloudSession.user) return "";
    const meta = cloudSession.user.user_metadata || {};
    const fromMeta = String(meta.name || "").trim();
    if (fromMeta) return fromMeta;
    const email = String(cloudSession.user.email || "");
    return email ? email.split("@")[0] : "";
  }

  function parseLogTime(key) {
    const parts = String(key).split("-").map(Number);
    if (parts.length !== 3 || parts.some((n) => !isFinite(n))) return 0;
    return new Date(parts[0], parts[1] - 1, parts[2], 12, 0, 0, 0).getTime();
  }

  /* True when a state still carries the demo history: either it is marked
     as demo, or it has check-ins dated before the account even existed. */
  function isInheritedDemo(data) {
    if (!data) return false;
    if (data.demo === true) return true;
    if (data.demo === false) return false;
    const born = Date.parse((cloudSession && cloudSession.user && cloudSession.user.created_at) || "");
    if (!born) return false;
    const cutoff = born - 2 * 24 * 60 * 60 * 1000;
    const habits = Array.isArray(data.habits) ? data.habits : [];
    return habits.some((habit) =>
      Object.keys((habit && habit.logs) || {}).some((key) => {
        const t = parseLogTime(key);
        return t > 0 && t < cutoff;
      })
    );
  }

  /* Keep the tracked profile name in step with the signed-in account.
     Only replaces the untouched demo name so real renames survive. */
  function alignAccountName() {
    if (!cloudSession) return false;
    const name = accountName();
    if (!name) return false;
    const current = String(window.HF.state.user.name || "").trim();
    if (current === name || !isPlaceholderName(current)) return false;
    window.HF.state.user.name = name;
    suppress = true;
    try {
      window.HF.save();
    } finally {
      suppress = false;
    }
    return true;
  }

  /* A brand-new account starts at zero: starter habits, no history.
     Appearance/preferences already chosen by the guest are kept. */
  function startFresh(name) {
    if (!window.HF || typeof window.HF.freshState !== "function") return false;
    const prev = (window.HF.state && window.HF.state.user) || {};
    const next = window.HF.freshState(name || accountName());
    next.user.theme = prev.theme === "light" ? "light" : "dark";
    if (typeof prev.weekStart === "number") next.user.weekStart = prev.weekStart;
    next.user.reminders = prev.reminders !== false;
    next.user.reviewCard = prev.reviewCard !== false;
    next.user.streakGuard = prev.streakGuard !== false;
    suppress = true;
    try {
      window.HF.replaceState(next);
    } finally {
      suppress = false;
    }
    return true;
  }

  function currentUser() {
    if (cloudSession && cloudSession.user) {
      const meta = cloudSession.user.user_metadata || {};
      const stateName = String((window.HF && window.HF.state && window.HF.state.user && window.HF.state.user.name) || "").trim();
      const metaName = String(meta.name || "").trim();
      const emailName = String(cloudSession.user.email || "").split("@")[0];
      return {
        mode: "cloud",
        id: cloudSession.user.id,
        email: cloudSession.user.email || "",
        name: !isPlaceholderName(stateName) ? stateName : metaName || stateName || emailName
      };
    }
    if (localUser) {
      return { mode: "local", id: localUser.id, email: localUser.email, name: localUser.name };
    }
    return null;
  }

  function getStatus() {
    const user = currentUser();
    return {
      configured: CLOUD_ON,
      mode: user ? user.mode : "guest",
      user,
      sync: syncState,
      syncedAt,
      error: lastError,
      lastEvent: lastAuthEvent
    };
  }

  function emit() {
    const status = getStatus();
    statusListeners.forEach((fn) => {
      try {
        fn(status);
      } catch (err) {}
    });
  }

  function setSync(next, error) {
    syncState = next;
    lastError = error || "";
    emit();
  }

  /* ------------------------- supabase ------------------------- */
  function loadSupabase() {
    if (!CLOUD_ON) return Promise.resolve(null);
    if (window.supabase && window.supabase.createClient) {
      sb = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseAnonKey, {
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
      });
      return Promise.resolve(sb);
    }
    return new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = SUPABASE_CDN;
      script.async = true;
      script.onload = () => {
        try {
          sb = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseAnonKey, {
            auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
          });
          resolve(sb);
        } catch (err) {
          reject(err);
        }
      };
      script.onerror = () => reject(new Error("Could not load the cloud client. Check your connection."));
      document.head.appendChild(script);
    });
  }

  function init() {
    if (initPromise) return initPromise;
    initPromise = (async () => {
      if (!CLOUD_ON) {
        emit();
        return null;
      }
      try {
        sb = await loadSupabase();
        if (sb.auth.onAuthStateChange) {
          sb.auth.onAuthStateChange((event, session) => {
            if (event && event !== "INITIAL_SESSION") lastAuthEvent = event;
            cloudSession = session || null;
            emit();
            authListeners.forEach((fn) => {
              try {
                fn(event, session);
              } catch (err) {}
            });
          });
        }
        const result = await sb.auth.getSession();
        cloudSession = (result && result.data && result.data.session) || null;
        emit();
        if (cloudSession) await syncOnLoad();
      } catch (err) {
        initPromise = null;
        setSync("error", friendlyError(err && err.message));
      }
      return sb;
    })();
    return initPromise;
  }

  /* ------------------------- local accounts ------------------------- */
  function persistLocalSession() {
    if (localUser) writeJSON(LOCAL_SESSION_KEY, localUser);
    else {
      try {
        window.localStorage.removeItem(LOCAL_SESSION_KEY);
      } catch (err) {}
    }
  }

  function mirrorLocalState() {
    if (!localUser) return;
    writeJSON(ACCOUNT_STATE_PREFIX + localUser.id, window.HF.state);
  }

  /* Remember what this browser looked like before anyone signed in, so
     signing out doesn't leave one account's private data on screen. */
  function captureGuestState() {
    if (cloudSession || localUser) return;
    writeJSON(GUEST_STATE_KEY, window.HF.state);
  }

  function restoreGuestState() {
    const guest = readJSON(GUEST_STATE_KEY, null);
    if (!guest || !Array.isArray(guest.habits)) return;
    suppress = true;
    try {
      window.HF.replaceState(guest);
    } finally {
      suppress = false;
    }
  }

  async function localSignUp(name, email, password) {
    captureGuestState();
    const accounts = readAccounts();
    if (accounts[email]) {
      throw new Error("An account already exists on this device with that email. Try signing in.");
    }
    const salt = randomHex(12);
    const hash = await hashPassword(password, salt);
    const account = {
      id: `loc_${randomHex(5)}`,
      email,
      name,
      salt,
      hash,
      createdAt: Date.now()
    };
    accounts[email] = account;
    writeAccounts(accounts);

    localUser = { id: account.id, email, name };
    persistLocalSession();
    cloudSession = null;

    startFresh(name);
    mirrorLocalState();
    setSync("idle");
    emit();
    return { needsConfirmation: false, user: currentUser() };
  }

  async function localSignIn(email, password) {
    captureGuestState();
    const account = readAccounts()[email];
    if (!account) throw new Error("No account on this device uses that email. Create one first.");
    const hash = await hashPassword(password, account.salt);
    if (hash !== account.hash) throw new Error("That password doesn't match. Try again.");

    const saved = readJSON(ACCOUNT_STATE_PREFIX + account.id, null);
    localUser = { id: account.id, email: account.email, name: account.name };
    persistLocalSession();
    cloudSession = null;

    if (saved && Array.isArray(saved.habits)) {
      suppress = true;
      try {
        window.HF.replaceState(saved);
      } finally {
        suppress = false;
      }
    } else {
      /* First local sign-in on this browser — start from a clean slate. */
      startFresh(account.name);
    }
    window.HF.save();
    mirrorLocalState();
    setSync("idle");
    emit();
    return { user: currentUser() };
  }

  /* ------------------------- cloud accounts ------------------------- */
  function confirmUrl() {
    if (!(window.location.protocol === "http:" || window.location.protocol === "https:")) return undefined;
    try {
      return new URL("confirmed.html", window.location.href).href;
    } catch (err) {
      return undefined;
    }
  }

  async function cloudSignUp(name, email, password) {
    captureGuestState();
    await init();
    if (!sb) throw new Error("Cloud sign-up is unavailable right now. Try again in a moment.");
    const result = await sb.auth.signUp({
      email,
      password,
      options: { data: { name }, emailRedirectTo: confirmUrl() }
    });
    if (result.error) throw new Error(friendlyError(result.error.message));

    if (result.data && result.data.session) {
      cloudSession = result.data.session;
      if (localUser) {
        mirrorLocalState();
        localUser = null;
        persistLocalSession();
      }
      startFresh(name);
      await pushState({ silent: true });
      return { needsConfirmation: false, user: currentUser() };
    }
    return { needsConfirmation: true, email };
  }

  async function cloudSignIn(email, password) {
    captureGuestState();
    await init();
    if (!sb) throw new Error("Cloud sign-in is unavailable right now. Try again in a moment.");
    const result = await sb.auth.signInWithPassword({ email, password });
    if (result.error) throw new Error(friendlyError(result.error.message));

    cloudSession = result.data ? result.data.session : cloudSession;
    if (localUser) {
      mirrorLocalState();
      localUser = null;
      persistLocalSession();
    }
    await syncAfterSignIn();
    emit();
    return { user: currentUser() };
  }

  async function syncAfterSignIn() {
    const pulled = await pull({ force: true, silent: true });
    let seeded = false;
    /* A brand-new account (no cloud row yet) starts at zero progress
       instead of inheriting the demo history. */
    if (!pulled.error && isInheritedDemo(window.HF.state)) seeded = startFresh();
    const renamed = alignAccountName();
    if (pulled.error) {
      setSync("error", friendlyError(pulled.error));
      return;
    }
    if (pulled.empty || seeded || renamed) {
      const pushed = await pushState({ silent: true });
      if (pushed.error) return;
    }
    syncedAt = Date.now();
    setSync("synced");
  }

  /* ------------------------- sync ------------------------- */
  async function pull(options) {
    const opts = options || {};
    if (!cloudSession || !sb) return { changed: false, empty: true };
    const user = currentUser();
    if (opts.silent !== true) setSync("syncing");
    const result = await sb.from(TABLE).select("data, updated_at").eq("user_id", user.id).maybeSingle();
    if (result.error) {
      setSync("error", friendlyError(result.error.message));
      return { changed: false, error: result.error.message };
    }
    const row = result.data;
    if (!row || !row.data) {
      if (opts.silent !== true) setSync("idle");
      return { changed: false, empty: true };
    }

    const remote = row.data;
    const remoteAt = Number(remote.updatedAt) || Date.parse(row.updated_at) || 0;
    const localAt = Number(window.HF.state.updatedAt) || 0;
    const newer = opts.force === true || remoteAt > localAt + 800;

    if (newer && Array.isArray(remote.habits)) {
      suppress = true;
      try {
        window.HF.replaceState(remote);
      } finally {
        suppress = false;
      }
      syncedAt = Date.now();
      setSync("synced");
      return { changed: true, empty: false };
    }

    syncedAt = Date.now();
    setSync("synced");
    return { changed: false, empty: false };
  }

  async function pushState(options) {
    const opts = options || {};
    if (!cloudSession || !sb) return { skipped: true };
    const user = currentUser();
    if (opts.silent !== true) setSync("syncing");
    const result = await sb.from(TABLE).upsert(
      {
        user_id: user.id,
        data: window.HF.state,
        updated_at: new Date().toISOString()
      },
      { onConflict: "user_id" }
    );
    if (result.error) {
      setSync("error", friendlyError(result.error.message));
      return { error: result.error.message };
    }
    syncedAt = Date.now();
    setSync("synced");
    return { ok: true };
  }

  function schedulePush() {
    if (!CLOUD_ON) return;
    if (pushTimer) window.clearTimeout(pushTimer);
    pushTimer = window.setTimeout(() => {
      pushTimer = null;
      pushState().catch(() => {});
    }, 900);
  }

  function handleLocalSave() {
    if (suppress) return;
    if (localUser) mirrorLocalState();
    if (cloudSession) schedulePush();
  }

  async function syncOnLoad() {
    const result = await pull();
    let seeded = false;
    /* First load of a new account: clear demo history before syncing,
       even if an earlier version already pushed that history to the row. */
    if (!result.error && isInheritedDemo(window.HF.state)) seeded = startFresh();
    const renamed = alignAccountName();
    /* No cloud row yet? Create it from this device so a first sign-in
       always lands somewhere (and retries after the table was created). */
    if (!result.error && (result.empty || seeded || renamed)) await pushState({ silent: true });
    if ((result.changed || seeded || renamed) && !document.body.classList.contains("auth-body")) {
      window.location.reload();
    }
  }

  function startWatchers() {
    if (!CLOUD_ON || watchersStarted) return;
    watchersStarted = true;
    const check = () => {
      if (document.hidden || !cloudSession) return;
      pull()
        .then((result) => {
          if (result.changed) window.location.reload();
        })
        .catch(() => {});
    };
    window.addEventListener("focus", check);
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) check();
    });
    window.setInterval(check, 45000);
    window.setTimeout(check, 1600);
  }

  /* ------------------------- public API ------------------------- */
  async function signUp(payload) {
    const name = String((payload && payload.name) || "").trim();
    const email = normalizeEmail(payload && payload.email);
    const password = String((payload && payload.password) || "");
    if (name.length < 2) throw new Error("Enter your name (at least 2 characters).");
    assertEmail(email);
    assertPassword(password);

    if (CLOUD_ON) return cloudSignUp(name, email, password);
    return localSignUp(name, email, password);
  }

  async function signIn(payload) {
    const email = normalizeEmail(payload && payload.email);
    const password = String((payload && payload.password) || "");
    assertEmail(email);
    if (!password) throw new Error("Enter your password.");

    if (CLOUD_ON) return cloudSignIn(email, password);

    const result = await localSignIn(email, password);
    return result;
  }

  async function signOut() {
    if (cloudSession && sb) {
      try {
        await sb.auth.signOut();
      } catch (err) {}
      cloudSession = null;
    }
    if (localUser) {
      mirrorLocalState();
      localUser = null;
      persistLocalSession();
    }
    restoreGuestState();
    syncedAt = 0;
    setSync("idle");
    emit();
    return true;
  }

  async function syncNow() {
    await init();
    if (!cloudSession) throw new Error("Sign in with a cloud account to sync.");
    const pulled = await pull();
    if (pulled.error) throw new Error(friendlyError(pulled.error));
    if (pulled.changed) {
      if (!document.body.classList.contains("auth-body")) window.location.reload();
      return { pulled: true };
    }
    const pushed = await pushState();
    if (pushed.error) throw new Error(friendlyError(pushed.error));
    return { pushed: true };
  }

  async function resetPassword(emailValue) {
    const email = normalizeEmail(emailValue);
    assertEmail(email);
    if (!CLOUD_ON) {
      throw new Error("Password reset needs cloud accounts. Add your Supabase keys in assets/js/config.js first.");
    }
    await init();
    if (!sb) throw new Error("Cloud is unavailable right now.");
    const redirect =
      window.location.protocol === "http:" || window.location.protocol === "https:"
        ? `${window.location.origin}${window.location.pathname}`
        : undefined;
    const result = await sb.auth.resetPasswordForEmail(email, redirect ? { redirectTo: redirect } : undefined);
    if (result.error) throw new Error(friendlyError(result.error.message));
    return true;
  }

  async function updatePassword(password) {
    assertPassword(password);
    if (!CLOUD_ON) throw new Error("Cloud accounts are not configured.");
    await init();
    if (!sb || !cloudSession) throw new Error("Open the reset link from your email first.");
    const result = await sb.auth.updateUser({ password });
    if (result.error) throw new Error(friendlyError(result.error.message));
    return true;
  }

  /* Save a renamed profile back to the auth account so a fresh device
     shows the new name even before the synced state arrives. */
  function updateName(value) {
    if (!cloudSession || !sb) return;
    const name = String(value || "").trim();
    if (!name) return;
    const meta = cloudSession.user.user_metadata || {};
    if (meta.name === name) return;
    if (nameTimer) window.clearTimeout(nameTimer);
    nameTimer = window.setTimeout(async () => {
      nameTimer = null;
      if (!cloudSession || !sb) return;
      const result = await sb.auth.updateUser({ data: { name } });
      if (!result.error) {
        cloudSession.user.user_metadata = Object.assign({}, cloudSession.user.user_metadata, { name });
        emit();
      }
    }, 800);
  }

  function subscribe(fn) {
    statusListeners.add(fn);
    try {
      fn(getStatus());
    } catch (err) {}
    return () => statusListeners.delete(fn);
  }

  function onAuthChange(fn) {
    authListeners.add(fn);
    return () => authListeners.delete(fn);
  }

  const HFCloud = {
    configured: CLOUD_ON,
    table: TABLE,
    minPassword: MIN_PASSWORD,
    ready: init,
    currentUser,
    getStatus,
    subscribe,
    signUp,
    signIn,
    signOut,
    syncNow,
    resetPassword,
    updatePassword,
    updateName,
    onAuthChange
  };

  window.HFCloud = HFCloud;
  window.habitFlowAfterSave = handleLocalSave;

  init();
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      window.setTimeout(startWatchers, 300);
    });
  } else {
    window.setTimeout(startWatchers, 300);
  }
})(window, document);
