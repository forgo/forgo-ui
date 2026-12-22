/* components_showcase.js — demo page logic (CSP-safe, ES module) */

/* The JS APIs are not globals — import them from the barrel (this also
   guarantees every custom element is registered before the demos run). */
import { ForgoToast, ForgoConfirm, ForgoPrompt } from "../src/index.js";
import { icons } from "../src/components/icon/registry.js";
import { units } from "../src/shared/format.js";
import { formatSnippet, codeBlock } from "./snippets.js";
import { meta, importLine } from "./api.js";
import { renderApiPanels } from "./api-panel.js";

/* ── Live examples with copyable code ──────────────────────────────────
   Each `.example` holds a <template class="src"> with the authoring markup.
   We clone it into a live preview and render the same source — formatted by
   the library's formatHTML, highlighted by <forgo-code highlight> — so the
   code shown is exactly what runs (single source, no drift). */
(function () {
  function build(ex) {
    var tpl = ex.querySelector("template.src");
    if (!tpl) return;
    var preview = document.createElement("div");
    preview.className = "example-preview";
    var live = tpl.content.cloneNode(true);
    /* a snippet's <script> shows the real-world wiring; the page wires the
       demo itself, so the copy in the preview must never run */
    live.querySelectorAll("script").forEach(function (s) { s.remove(); });
    preview.appendChild(live);
    ex.insertBefore(preview, tpl);
    /* wrap to the box: half-width demo boxes fit ~56 columns */
    var width = ex.closest(".demo-box") && !ex.closest(".demo-box-wide") ? 56 : 80;
    ex.appendChild(codeBlock(formatSnippet(tpl.content, { width: width })));
    tpl.remove();
  }
  document.querySelectorAll(".example").forEach(build);

  /* JS API snippets: <pre class="api-snippet"><code>…</code></pre> → highlighted js */
  document.querySelectorAll("pre.api-snippet").forEach(function (pre) {
    pre.replaceWith(codeBlock(pre.textContent.trim(), { language: "js", className: "example-code api-snippet" }));
  });
})();

/* Hash router — single-page nav: only the section matching window.location.hash
   is visible at a time. Updates the active link in the nav (and in the narrow
   windows' nav drawer). Defaults to the first nav link if no hash (or unknown).
   The page is a <forgo-layout>: the main column scrolls, never the document. */
(function () {
  var shell = document.getElementById("shell");
  var nav = document.querySelector(".showcase-nav");
  var sections = document.querySelectorAll(".showcase-main .section");
  if (!nav || !sections.length) return;

  /* narrow windows: the left column collapses; the header button opens the
     same nav in a drawer confined to the main column it's rendered in
     (`within`), as wide as the nav column (page CSS wires the layout's
     published size into --forgo-drawer-size) */
  var drawer = document.getElementById("nav-drawer");
  var toggle = document.getElementById("nav-toggle");
  var drawerNav = nav.cloneNode(true);
  drawerNav.removeAttribute("slot");
  drawer.appendChild(drawerNav);
  toggle.addEventListener("click", function () { drawer.toggle(); });
  drawerNav.addEventListener("click", function (e) { if (e.target.closest("a")) drawer.close(); });
  var narrow = window.matchMedia("(max-width: 720px)");
  function fit() {
    shell.toggle("left", narrow.matches);
    if (!narrow.matches && drawer.open) drawer.close();
  }
  narrow.addEventListener("change", fit);
  fit();

  function firstNavId() {
    var first = nav.querySelector(".showcase-nav-link");
    return first ? first.getAttribute("href").replace(/^#/, "") : null;
  }

  function activate(id) {
    /* Validate id matches an actual section; fall back to first. */
    var target = id ? document.getElementById(id) : null;
    if (!target || !target.classList.contains("section")) {
      id = firstNavId();
      target = id ? document.getElementById(id) : null;
    }
    sections.forEach(function (s) {
      if (s === target) s.setAttribute("data-active", "");
      else s.removeAttribute("data-active");
    });
    [nav, drawerNav].forEach(function (n) {
      n.querySelectorAll(".showcase-nav-link").forEach(function (link) {
        var match = link.getAttribute("href") === "#" + id;
        link.classList.toggle("active", match);
        if (match) link.setAttribute("aria-current", "page"); else link.removeAttribute("aria-current");
      });
    });
    /* Reset scroll on section change so users don't land halfway down. */
    var main = shell.scrollerOf ? shell.scrollerOf("main") : null;
    if (main) main.scrollTop = 0;
  }

  function fromHash() {
    var raw = window.location.hash || "";
    return raw.replace(/^#/, "");
  }

  window.addEventListener("hashchange", function () { activate(fromHash()); });
  customElements.whenDefined("forgo-layout").then(function () { activate(fromHash()); });
})();

/* Theme toggle — disable/enable the forgo-theme.css link tag so the
   user can see what every component looks like with only its built-in
   defaults (the portability proof). */
(function () {
  var ctl = document.getElementById("showcase-theme-toggle");
  var hint = document.getElementById("showcase-theme-hint");
  if (!ctl) return;
  /* Find the theme link by href substring — robust to relative/absolute paths. */
  var themeLink = null;
  var links = document.querySelectorAll('link[rel="stylesheet"]');
  for (var i = 0; i < links.length; i++) {
    if (links[i].href.indexOf("forgo-theme.css") !== -1) {
      themeLink = links[i];
      break;
    }
  }
  function apply() {
    var off = ctl.value === "Off";
    if (themeLink) themeLink.disabled = off;
    if (hint) {
      hint.textContent = off
        ? "Disabled — components use only their hard-coded fallback values."
        : "Loaded — components are skinned by forgo-theme.css.";
    }
    document.documentElement.toggleAttribute("data-theme-off", off);
  }
  ctl.addEventListener("change", apply);
  customElements.whenDefined("forgo-segmented").then(apply);
})();

/* Spacing slider — step through the --space-* scale and update the grid gap */
(function () {
  var STEPS = [
    { n: 1, px: 4 },
    { n: 2, px: 8 },
    { n: 3, px: 12 },
    { n: 4, px: 16 },
    { n: 5, px: 20 },
    { n: 6, px: 24 },
    { n: 8, px: 32 },
    { n: 10, px: 40 },
    { n: 12, px: 48 },
  ];
  var slider = document.getElementById("space-slider");
  var grid = document.getElementById("space-grid");
  var tokenEl = document.getElementById("space-token");
  var valueEl = document.getElementById("space-value");
  if (!slider || !grid || !tokenEl || !valueEl) return;

  function render() {
    var step = STEPS[parseInt(slider.value, 10)] || STEPS[0];
    grid.style.setProperty("--space-grid-gap", step.px + "px");
    tokenEl.textContent = "--space-" + step.n;
    valueEl.textContent = step.px + "px";
  }

  slider.addEventListener("input", render);
  render();
})();

/* Tabs demo — segmented controls drive variant / color / size / overflow,
   plus orientation and a dynamic tab-position whose options swap between
   Top/Bottom (horizontal) and Left/Right (vertical). */
(function () {
  var stage = document.getElementById("tabs-demo-stage");
  var readout = document.getElementById("tabs-demo-readout");
  if (!stage || !readout) return;
  var ctls = {
    variant: document.getElementById("tabs-demo-variant"),
    color: document.getElementById("tabs-demo-color"),
    size: document.getElementById("tabs-demo-size"),
    orientation: document.getElementById("tabs-demo-orientation"),
    span: document.getElementById("tabs-demo-span"),
    justify: document.getElementById("tabs-demo-justify"),
    slots: document.getElementById("tabs-demo-slots"),
    overflow: document.getElementById("tabs-demo-overflow"),
    width: document.getElementById("tabs-demo-width"),
    lineWidth: document.getElementById("tabs-demo-line-width"),
  };
  var wraps = {
    orientation: document.getElementById("tabs-demo-orientation-wrap"),
    tabPosition: document.getElementById("tabs-demo-tab-position-wrap"),
    span: document.getElementById("tabs-demo-span-wrap"),
    lineWidth: document.getElementById("tabs-demo-line-width-wrap"),
  };
  for (var k in ctls) if (!ctls[k]) return;
  for (var w in wraps) if (!wraps[w]) return;

  /* A representative set of tabs — 9 entries to make overflow easy to demo.
     `leftIcon` / `rightIcon` are conditionally slotted based on the Slots
     control below; the demo also exercises `justify` cascade from the
     container. */
  var TABS = [
    { value: "overview",     label: "Overview",            leftIcon: "shield",   rightIcon: "chevron-down" },
    { value: "members",      label: "Members",             leftIcon: "user",     rightIcon: "chevron-down" },
    { value: "billing",      label: "Billing & invoices",  leftIcon: "key",      rightIcon: "chevron-down" },
    { value: "integrations", label: "Integrations",        leftIcon: "plus",     rightIcon: "chevron-down" },
    { value: "audit",        label: "Audit log",           leftIcon: "filter",   rightIcon: "chevron-down" },
    { value: "security",     label: "Security policies",   leftIcon: "shield",   rightIcon: "chevron-down" },
    { value: "tokens",       label: "API tokens",          leftIcon: "key",      rightIcon: "chevron-down" },
    { value: "webhooks",     label: "Webhooks",            leftIcon: "mail",     rightIcon: "chevron-down" },
    { value: "danger",       label: "Danger zone",         leftIcon: "trash",    rightIcon: "chevron-down", disabled: true },
  ];

  var TAG = { Line: "forgo-tabs-line", Box: "forgo-tabs-box", Folder: "forgo-tabs-folder" };
  var COLOR_ATTR = {
    "Clear": "clear",
    "Accent": "accent",
    "Success": "success",
    "Warning": "warn",
    "Danger": "danger",
    "Confidential": "confidential",
  };
  var SIZE_ATTR = { "Small": "sm", "Default": "", "Large": "lg" };
  var SPAN_ATTR = { "Fill": "fill", "Fit": "fit-content" };
  var JUSTIFY_ATTR = { "Left": "left", "Center": "", "Right": "right" };
  var TAB_POSITION_ATTR = {
    "Top": "top", "Bottom": "bottom", "Left": "left", "Right": "right",
  };

  /* Tab Position is rebuilt when variant or orientation changes — its
     options depend on orientation, and box variant has no use for it. */
  var tabPositionEl = null;
  var tabPositionValue = "Bottom"; /* current selection (label form) */

  function rebuildTabPosition() {
    var variant = ctls.variant.value;
    var orient = ctls.orientation.value === "Vertical" ? "vertical" : "horizontal";
    /* Box has no asymmetric edge — hide the control entirely. */
    if (variant === "Box") {
      wraps.tabPosition.hidden = true;
      if (tabPositionEl) {
        tabPositionEl.remove();
        tabPositionEl = null;
      }
      return;
    }
    wraps.tabPosition.hidden = false;

    var values, defaultVal;
    if (orient === "vertical") {
      /* Folder default = Left (rounded left edge); Line default = Right. */
      values = "Left,Right";
      defaultVal = variant === "Folder" ? "Left" : "Right";
    } else {
      /* Folder default = Top; Line default = Bottom. */
      values = "Top,Bottom";
      defaultVal = variant === "Folder" ? "Top" : "Bottom";
    }

    /* Preserve the current selection if it's still valid. */
    var preserved =
      values.split(",").indexOf(tabPositionValue) >= 0
        ? tabPositionValue
        : defaultVal;
    tabPositionValue = preserved;

    /* Replace the segmented element so its option set reflects the
       current orientation. */
    if (tabPositionEl) tabPositionEl.remove();
    tabPositionEl = document.createElement("forgo-segmented");
    tabPositionEl.setAttribute("values", values);
    tabPositionEl.setAttribute("value", preserved);
    tabPositionEl.addEventListener("change", function () {
      tabPositionValue = tabPositionEl.value;
      render();
    });
    wraps.tabPosition.appendChild(tabPositionEl);
  }

  function syncControlVisibility() {
    /* Span is meaningless for folder (always fit-content). */
    wraps.span.hidden = ctls.variant.value === "Folder";
    /* line-width is a <forgo-tabs-line>-only attribute. */
    wraps.lineWidth.hidden = ctls.variant.value !== "Line";
  }

  function render() {
    stage.innerHTML = "";
    var orient = ctls.orientation.value === "Vertical" ? "vertical" : "horizontal";
    stage.classList.toggle("is-vertical", orient === "vertical");
    /* Stage width — narrow forces overflow with the long labels above.
       For vertical, max-width has no effect on the strip's width but
       still bounds the overall stage container. */
    stage.style.maxWidth = ctls.width.value === "Narrow" ? "560px" : "";

    var tag = TAG[ctls.variant.value] || "forgo-tabs-line";
    var el = document.createElement(tag);
    var color = COLOR_ATTR[ctls.color.value];
    var size = SIZE_ATTR[ctls.size.value];

    if (color && color !== "clear") el.setAttribute("color", color);
    if (size) el.setAttribute("size", size);
    if (orient === "vertical") el.setAttribute("orientation", "vertical");
    if (ctls.overflow.value === "On") el.setAttribute("overflow", "");

    /* Justify cascade — set on the container; <forgo-tab> children inherit
       via --forgo-tab-justify unless they have their own `justify` attr. */
    var justify = JUSTIFY_ATTR[ctls.justify.value];
    if (justify) el.setAttribute("justify", justify);

    /* Tab Position — only meaningful for line + folder. */
    if (ctls.variant.value !== "Box" && tabPositionEl) {
      var tp = TAB_POSITION_ATTR[tabPositionEl.value];
      if (tp) el.setAttribute("tab-position", tp);
    }

    /* Span only applies to line / box. Folder is always fit-content. */
    if (tag !== "forgo-tabs-folder") {
      var span = SPAN_ATTR[ctls.span.value];
      if (span) el.setAttribute("span", span);
    }

    /* Folder gets the separator by default in this demo so vertical
       folder mode has a visible "rail" the tabs hang from. */
    if (tag === "forgo-tabs-folder") el.setAttribute("separator", "");

    /* Line thickness — only <forgo-tabs-line> observes it. */
    if (tag === "forgo-tabs-line" && ctls.lineWidth.value !== "1") {
      el.setAttribute("line-width", ctls.lineWidth.value);
    }

    /* Initial selection — default to first non-disabled. */
    el.setAttribute("value", "overview");

    var slotsMode = ctls.slots.value;  /* "None" | "Left" | "Right" | "Both" */
    var wantLeft  = slotsMode === "Left"  || slotsMode === "Both";
    var wantRight = slotsMode === "Right" || slotsMode === "Both";

    TABS.forEach(function (t) {
      var tab = document.createElement("forgo-tab");
      tab.setAttribute("value", t.value);
      if (t.disabled) tab.setAttribute("disabled", "");

      if (wantLeft && t.leftIcon) {
        var l = document.createElement("forgo-icon");
        l.setAttribute("name", t.leftIcon);
        l.setAttribute("slot", "left");
        l.setAttribute("fit", "cover");
        tab.appendChild(l);
      }
      tab.appendChild(document.createTextNode(t.label));
      if (wantRight && t.rightIcon) {
        var r = document.createElement("forgo-icon");
        r.setAttribute("name", t.rightIcon);
        r.setAttribute("slot", "right");
        r.setAttribute("fit", "cover");
        tab.appendChild(r);
      }

      el.appendChild(tab);
    });

    el.addEventListener("change", function (e) {
      readout.textContent = e.detail && e.detail.value ? e.detail.value : "—";
    });

    stage.appendChild(el);
    readout.textContent = "overview";
  }

  /* Variant change → rebuild Tab Position options + sync span visibility. */
  ctls.variant.addEventListener("change", function () {
    syncControlVisibility();
    rebuildTabPosition();
    render();
  });
  /* Orientation change → rebuild Tab Position options for the new axis. */
  ctls.orientation.addEventListener("change", function () {
    rebuildTabPosition();
    render();
  });
  /* All other controls just re-render. */
  ["color", "size", "span", "justify", "slots", "overflow", "width", "lineWidth"].forEach(function (k) {
    ctls[k].addEventListener("change", render);
  });

  Promise.all([
    customElements.whenDefined("forgo-segmented"),
    customElements.whenDefined("forgo-tab"),
    customElements.whenDefined("forgo-tabs-line"),
    customElements.whenDefined("forgo-tabs-box"),
    customElements.whenDefined("forgo-tabs-folder"),
    customElements.whenDefined("forgo-icon"),
  ]).then(function () {
    syncControlVisibility();
    rebuildTabPosition();
    render();
  });
})();

/* Icon demo — segmented controls drive component / size / color */
(function () {
  var stage = document.getElementById("icon-demo-stage");
  var kindCtl = document.getElementById("icon-demo-kind");
  var sizeCtl = document.getElementById("icon-demo-size");
  var colorCtl = document.getElementById("icon-demo-color");
  if (!stage || !kindCtl || !sizeCtl || !colorCtl) return;

  var names = Object.keys(icons);

  var SIZE_ATTR = { "Small": "sm", "Default": "", "Large": "lg" };
  var COLOR_VAR = {
    "Default": null,
    "Accent": "var(--forgo-color-accent)",
    "Success": "var(--forgo-color-success)",
    "Warning": "var(--forgo-color-warn)",
    "Danger": "var(--forgo-color-danger)",
  };

  function render() {
    var kind = kindCtl.value;
    var sizeAttr = SIZE_ATTR[sizeCtl.value] || "";
    var color = COLOR_VAR[colorCtl.value];

    stage.innerHTML = "";
    var tag = kind === "Icon Button" ? "forgo-icon-button" : "forgo-icon";
    var iconAttr = kind === "Icon Button" ? "icon" : "name";

    names.forEach(function (name) {
      var cell = document.createElement("div");
      cell.className = "icon-demo-cell";

      var el = document.createElement(tag);
      el.setAttribute(iconAttr, name);
      if (sizeAttr) el.setAttribute("size", sizeAttr);
      if (kind === "Icon Button") el.setAttribute("label", name);

      if (color) {
        /* Custom properties cascade through shadow DOM, so this recolors
           both forgo-icon (currentColor) and forgo-icon-button. */
        el.style.color = color;
        el.style.setProperty("--forgo-icon-button-fg", color);
        el.style.setProperty("--forgo-icon-button-fg-hover", color);
      }

      var label = document.createElement("span");
      label.className = "icon-demo-name";
      label.textContent = name;

      cell.appendChild(el);
      cell.appendChild(label);
      stage.appendChild(cell);
    });
  }

  kindCtl.addEventListener("change", render);
  sizeCtl.addEventListener("change", render);
  colorCtl.addEventListener("change", render);

  /* forgo-segmented parses children/attrs in connectedCallback — defer until ready */
  if (customElements.get("forgo-segmented")) {
    render();
  } else {
    customElements.whenDefined("forgo-segmented").then(render);
  }
})();

/* Event delegation for demo actions */
document.addEventListener("click", function (e) {
  var el = e.target.closest("[data-action]");
  if (!el) return;
  var action = el.dataset.action;
  var id = el.dataset.id;

  switch (action) {
    case "demo-drawer":
      document.getElementById(id).show();
      break;
    case "layout-toggle":
      document.getElementById(id).toggle(el.dataset.side);
      break;
    case "demo-toast-ok":
      ForgoToast.ok(id);
      break;
    case "demo-toast-err":
      ForgoToast.err(id);
      break;
    case "demo-load-options":
      var sel = document.getElementById("demo-dynamic");
      sel.setOptions([
        { value: "opt-1", label: "Dynamically loaded A" },
        { value: "opt-2", label: "Dynamically loaded B" },
        { value: "opt-3", label: "Dynamically loaded C" },
        { value: "opt-4", label: "Dynamically loaded D" },
      ]);
      ForgoToast.ok("Options loaded");
      break;
    case "demo-confirm":
      ForgoConfirm.show("Are you sure you want to proceed with this action?", {
        title: "Confirm Action",
      }).then(function (ok) {
        document.getElementById("confirm-result").textContent =
          "Result: " + (ok ? "confirmed" : "cancelled");
      });
      break;
    case "demo-confirm-danger":
      ForgoConfirm.show(
        "This will permanently delete the resource. This cannot be undone.",
        { title: "Delete Resource", danger: true },
      ).then(function (ok) {
        document.getElementById("confirm-result").textContent =
          "Result: " + (ok ? "confirmed" : "cancelled");
      });
      break;
    case "demo-prompt":
      ForgoPrompt.show("Enter a new name for this resource:", {
        title: "Rename",
        placeholder: "New name...",
        value: "my-resource",
      }).then(function (val) {
        document.getElementById("prompt-result").textContent =
          val !== null ? "Entered: " + val : "Cancelled";
      });
      break;
    case "demo-modal":
      document.getElementById("demo-modal").open().then(function (ok) {
        document.getElementById("modal-result").textContent =
          "Result: " + (ok ? "confirmed" : "cancelled");
      });
      break;
  }
});

/* Slider demos: formatters (from shared/format — the same helpers apps import)
   and emission counters that make emit="change" vs "release" visible. */
customElements.whenDefined("forgo-slider").then(function () {
  document.querySelectorAll("forgo-slider[data-formatter]").forEach(function (el) {
    var fn = units[el.dataset.formatter];
    if (fn) el.formatter = fn;
  });
  document.querySelectorAll("output.emit-stats").forEach(function (out) {
    var el = document.getElementById(out.dataset.for);
    if (!el) return;
    var n = { input: 0, change: 0 };
    var show = function () { out.textContent = "input: " + n.input + " · change: " + n.change + " · value: " + el.value; };
    el.addEventListener("input", function () { n.input++; show(); });
    el.addEventListener("change", function () { n.change++; show(); });
    show();
  });
});

/* Section headers: the import line(s) for the section's components (from
   custom-elements.json, so they can't drift), then the API reference. */
(async function () {
  var sections = [...document.querySelectorAll(".section[data-api]")];
  await Promise.all(sections.map(async function (section) {
    var h2 = section.querySelector("h2");
    var tags = section.dataset.api.split(",").map(function (t) { return t.trim(); });
    var lines = [...new Set((await Promise.all(tags.map(meta))).filter(Boolean).map(importLine))];
    if (h2 && lines.length) {
      h2.after(codeBlock(lines.join("\n"), { language: "js", className: "section-import", label: "Import" }));
    }
  }));
  await renderApiPanels();
})();

/* ── layout: one drawer, configured by the controls, with its live markup ── */
(function () {
  var controls = document.getElementById("lo-drawer-controls");
  var drawer = document.getElementById("lo-drawer");
  var code = document.getElementById("lo-drawer-code");
  if (!controls || !drawer) return;
  function apply() {
    controls.querySelectorAll("forgo-segmented[data-k]").forEach(function (seg) {
      var k = seg.dataset.k, v = seg.value;
      if (k === "region") {
        drawer.toggleAttribute("within", v === "main");
        /* "header → footer": the page CSS wires the layout's published body
           insets into the drawer (.app-body-drawer in components_showcase.css) */
        drawer.classList.toggle("app-body-drawer", v === "body");
        if (!drawer.classList.length) drawer.removeAttribute("class");
        drawer.removeAttribute("style");
      } else if (v) drawer.setAttribute(k, v);
      else drawer.removeAttribute(k);
    });
    var clone = drawer.cloneNode(true);
    clone.removeAttribute("id");
    code.setAttribute("code", formatSnippet(clone));
  }
  controls.addEventListener("change", apply);
  document.getElementById("lo-drawer-open").addEventListener("click", function () { drawer.show(); });
  customElements.whenDefined("forgo-segmented").then(apply);
})();

/* ── layout: show its events (input / change while resizing, toggle) ── */
(function () {
  var layout = document.getElementById("lo-three");
  var out = layout && document.querySelector('output[for="lo-three"]');
  if (!out) return;
  ["input", "change", "toggle"].forEach(function (type) {
    layout.addEventListener(type, function (e) {
      if (e.target !== layout) return;
      out.textContent = type + " → " + JSON.stringify(e.detail);
    });
  });
})();

/* ── combobox demos: a simulated country API and a big list ──
   (the <script> in the snippets shows the real-world code; template scripts
   don't run, so the page wires the same thing up here) */
(function () {
  var COUNTRIES = ["Argentina", "Australia", "Austria", "Belgium", "Brazil", "Canada", "Chile", "China", "Colombia",
    "Côte d’Ivoire", "Czechia", "Denmark", "Egypt", "Finland", "France", "Germany", "Greece", "Iceland", "India",
    "Indonesia", "Ireland", "Italy", "Japan", "Kenya", "México", "Morocco", "Netherlands", "New Zealand", "Nigeria",
    "Norway", "Peru", "Poland", "Portugal", "South Africa", "South Korea", "Spain", "Sweden", "Switzerland",
    "Thailand", "Türkiye", "Ukraine", "United Kingdom", "United States", "Uruguay", "Vietnam"];
  var fold = function (t) { return t.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase(); };
  var source = document.getElementById("demo-cb-source");
  if (source) {
    source.source = function (query, ctx) {
      return new Promise(function (resolve, reject) {
        var ms = /slow/.test(query) ? 1000 + Math.random() * 1000 : 300;
        var t = setTimeout(function () {
          resolve(COUNTRIES.filter(function (c) { return fold(c).includes(fold(query)); }).slice(0, ctx.limit));
        }, ms);
        ctx.signal.addEventListener("abort", function () { clearTimeout(t); reject(new DOMException("aborted", "AbortError")); });
      });
    };
  }
  var people = document.getElementById("demo-cb-people");
  if (people) {
    var FIRST = ["Ada", "Grace", "Alan", "Linus", "Margaret", "Ken", "Barbara", "Dennis", "Frances", "Tim", "Radia", "Guido"];
    var ROLES = ["Engineer", "Designer", "Product", "Research"];
    people.setOptions(Array.from({ length: 600 }, function (_, i) {
      return { value: "p" + i, label: FIRST[i % FIRST.length] + " " + (i + 1), role: ROLES[i % ROLES.length],
        note: i % 7 === 0 ? "on call this week — prefers async reviews, replies within a day" : "" };
    }));
    people.renderOption = function (person, ctx) {
      var row = document.createElement("div");
      row.setAttribute("part", "person");
      var name = document.createElement("strong");
      name.setAttribute("part", "person-name");
      name.textContent = person.label + (ctx.selected ? " ✓" : "");
      var role = document.createElement("small");
      role.setAttribute("part", "person-role");
      role.textContent = person.note ? person.role + " — " + person.note : person.role;
      row.append(name, role);
      return row;
    };
    people.displayValue = function (person) { return person.label + " (" + person.role + ")"; };
  }
  var big = document.getElementById("demo-cb-big");
  if (big) big.setOptions(Array.from({ length: 5000 }, function (_, i) { return "PN-" + String(i).padStart(5, "0"); }));
})();

/* ── meter: a live levelFor generator ── */
(function () {
  var meter = document.getElementById("demo-meter-live");
  if (!meter) return;
  meter.levelFor = function (ctx) {
    return { color: "hsl(" + Math.round(ctx.ratio * 120) + " 70% 45%)", label: ctx.ratio < 0.25 ? "Weak" : null };
  };
  var t = 0;
  setInterval(function () { t += 0.05; meter.value = (Math.sin(t) + 1) / 2; }, 120);
})();

/* ── tree: lazy children demo (simulated fetch) ─────────────────────── */
(function () {
  document.addEventListener("toggle", function (e) {
    var item = e.target;
    if (!item.closest || !item.closest("#tree-lazy") || !e.detail || !e.detail.expanded || item.items.length) return;
    setTimeout(function () {
      ["alpha.txt", "beta.txt", "gamma.txt"].forEach(function (name) {
        var child = document.createElement("forgo-tree-item");
        var icon = document.createElement("forgo-icon");
        icon.setAttribute("slot", "icon"); icon.setAttribute("name", "file"); icon.setAttribute("fit", "");
        child.append(icon, name);
        item.append(child);
      });
    }, 700);
  });
})();

/* ── scroll area: hidden-item counter ───────────────────────────────── */
(function () {
  document.addEventListener("overflow", function (e) {
    if (!e.target.matches || !e.target.matches("#scroll-count")) return;
    var out = e.target.parentElement.querySelector(".scroll-count-out");
    if (out) out.textContent = e.detail.hiddenStart + " hidden before · " + e.detail.hiddenEnd + " hidden after";
  });
})();
