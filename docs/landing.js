/* landing.js — CTA navigation + copy buttons for the overview page (ES module).
   Importing the barrel guarantees the custom elements are registered. */
import "../src/index.js";

/* CTA buttons (forgo-button is a display primitive, not a link). */
const go = (id, href) => {
  const el = document.getElementById(id);
  if (el) el.addEventListener("click", () => { window.location.href = href; });
};
go("cta-components", "./components_showcase.html");
go("cta-forms", "./forms-test.html");

/* Add a Copy button to each install snippet. */
document.querySelectorAll(".lp-code").forEach((pre) => {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "copy-btn";
  btn.textContent = "Copy";
  btn.addEventListener("click", () => {
    navigator.clipboard.writeText(pre.textContent.trim()).then(() => {
      btn.textContent = "Copied";
      setTimeout(() => { btn.textContent = "Copy"; }, 1200);
    }).catch(() => { btn.textContent = "Press ⌘C"; });
  });
  pre.parentElement.appendChild(btn);
});
