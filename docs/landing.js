/* landing.js — CTA navigation + highlighted install snippets for the overview page (ES module).
   Importing the barrel guarantees the custom elements are registered. */
import "../src/index.js";
import { codeBlock } from "./snippets.js";

/* CTA buttons (forgo-button is a display primitive, not a link). */
const go = (id, href) => {
  const el = document.getElementById(id);
  if (el) el.addEventListener("click", () => { window.location.href = href; });
};
go("cta-components", "./component.html?name=theme");
go("cta-forms", "./forms-test.html");

/* Install snippets are <forgo-code highlight> (copy built in). */
document.querySelectorAll("pre.lp-code").forEach((pre) => {
  const language = pre.textContent.trim().startsWith("<") ? "html" : "js";
  pre.replaceWith(codeBlock(pre.textContent.trim(), { language, className: "lp-code" }));
});
