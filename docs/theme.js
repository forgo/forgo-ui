/* theme.js — render-blocking theme initialisation (loaded in <head>)
   CSP-safe: no inline handlers, no eval. */
(function () {
  var KEY = "forgo-theme";

  function stored() {
    try { return localStorage.getItem(KEY); } catch (e) { return null; }
  }

  function system() {
    var mql = window.matchMedia && window.matchMedia("(prefers-color-scheme: light)");
    return mql && mql.matches ? "light" : "dark";
  }

  function apply(t) {
    if (t === undefined) {
      t = document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark";
    }
    if (t === "light") document.documentElement.setAttribute("data-theme", "light");
    else document.documentElement.removeAttribute("data-theme");

    var btn = document.getElementById("theme-toggle-btn");
    if (btn) {
      var isLight = t === "light";
      btn.textContent = isLight ? "Dark" : "Light";
      btn.setAttribute("aria-label", isLight ? "Switch to dark theme" : "Switch to light theme");
    }
  }

  function toggle() {
    var isLight = document.documentElement.getAttribute("data-theme") === "light";
    var next = isLight ? "dark" : "light";
    try { localStorage.setItem(KEY, next); } catch (e) { /* ignore */ }
    apply(next);
  }

  /* Apply immediately — blocks render so no FOUC */
  apply(stored() || system());

  /* Wire any #theme-toggle-btn once the DOM is ready (button lives in <body>). */
  function wire() {
    var btn = document.getElementById("theme-toggle-btn");
    if (btn && !btn._forgoWired) {
      btn._forgoWired = true;
      btn.addEventListener("click", toggle);
      apply(); /* sync label to current state */
    }
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", wire);
  } else {
    wire();
  }

  /* Live-track OS preference changes (only when no stored override) */
  if (window.matchMedia) {
    try {
      window.matchMedia("(prefers-color-scheme: light)")
        .addEventListener("change", function () { if (!stored()) apply(system()); });
    } catch (e) { /* Safari <14 lacks addEventListener on MQL */ }
  }

  window.forgoTheme = { toggle: toggle, apply: apply };
})();
