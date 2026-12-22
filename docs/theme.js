/* theme.js — render-blocking theme initialisation (loaded in <head>)
   CSP-safe: no inline handlers, no eval.

   Modes: "system" (default — follows the OS, live), "dark", "light".
   Wires either a #theme-mode <forgo-segmented> (System / Dark / Light) or the
   legacy #theme-toggle-btn (flips dark ↔ light). */
(function () {
  var KEY = "forgo-theme";

  function stored() {
    try { return localStorage.getItem(KEY); } catch (e) { return null; }
  }
  function mode() {
    var m = stored();
    return m === "dark" || m === "light" ? m : "system";
  }
  function system() {
    var mql = window.matchMedia && window.matchMedia("(prefers-color-scheme: light)");
    return mql && mql.matches ? "light" : "dark";
  }
  function effective(m) { return m === "system" ? system() : m; }

  function apply() {
    var t = effective(mode());
    if (t === "light") document.documentElement.setAttribute("data-theme", "light");
    else document.documentElement.removeAttribute("data-theme");

    var btn = document.getElementById("theme-toggle-btn");
    if (btn) {
      var isLight = t === "light";
      btn.textContent = isLight ? "Dark" : "Light";
      btn.setAttribute("aria-label", isLight ? "Switch to dark theme" : "Switch to light theme");
    }
    var seg = document.getElementById("theme-mode");
    if (seg && seg.value !== mode()) seg.value = mode();
  }

  function set(m) {
    try {
      if (m === "system") localStorage.removeItem(KEY);
      else localStorage.setItem(KEY, m);
    } catch (e) { /* ignore */ }
    apply();
  }

  function toggle() { set(effective(mode()) === "light" ? "dark" : "light"); }

  /* Apply immediately — blocks render so no FOUC */
  apply();

  function wire() {
    var btn = document.getElementById("theme-toggle-btn");
    if (btn && !btn._forgoWired) {
      btn._forgoWired = true;
      btn.addEventListener("click", toggle);
    }
    var seg = document.getElementById("theme-mode");
    if (seg && !seg._forgoWired) {
      seg._forgoWired = true;
      seg.addEventListener("change", function () { set(seg.value); });
    }
    apply();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", wire);
  else wire();

  /* follow OS changes while in system mode */
  if (window.matchMedia) {
    try {
      window.matchMedia("(prefers-color-scheme: light)")
        .addEventListener("change", function () { if (mode() === "system") apply(); });
    } catch (e) { /* Safari <14 */ }
  }

  window.forgoTheme = { toggle: toggle, set: set, mode: mode, apply: apply };
})();
