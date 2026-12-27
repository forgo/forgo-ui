/**
 * Page sheet — styles for HTML of yours that has to stay in the page (prose, tables), where a
 * component's shadow styles don't reach. One stylesheet for each page or shadow root, there for as
 * long as something in it needs it, and before the page's own, so any rule of yours wins a tie.
 * The sheet itself must name only what belongs to its component.
 *
 *   const sheet = pageSheet(`forgo-x > table { … }`);      once, in the module
 *   connectedCallback() { this._undress = sheet(this); }
 *   disconnectedCallback() { this._undress(); }
 */
export function pageSheet(text) {
  const count = new WeakMap(), sheets = new WeakMap();
  return el => {
    const root = el.getRootNode();
    if (!root.adoptedStyleSheets) return () => {};
    const doc = root.ownerDocument ?? root;
    if (!sheets.has(doc)) { const s = new doc.defaultView.CSSStyleSheet(); s.replaceSync(text); sheets.set(doc, s); }
    const sheet = sheets.get(doc), change = by => {
      const n = (count.get(root) ?? 0) + by, on = root.adoptedStyleSheets.includes(sheet);
      count.set(root, n);
      if (n > 0 && !on) root.adoptedStyleSheets = [sheet, ...root.adoptedStyleSheets];
      else if (n <= 0 && on) root.adoptedStyleSheets = root.adoptedStyleSheets.filter(s => s !== sheet);
    };
    let on = true;
    change(1);
    return () => { if (on) { on = false; change(-1); } };
  };
}
