/**
 * corner.js — how round something's corner is, as it's drawn.
 *
 *   cornerOf(element, 'TopRight')  → { x, y }   the radius there in px, across and down; 0 for a sharp one
 *
 * What's drawn may be inside: a component's own box, in its shadow root, or a link around a picture. So it goes
 * inwards, as long as there's a part as large as the whole.
 */
export function cornerOf(element, corner) {
  for (let el = element, depth = 0; el && depth < 6; depth++) {
    const width = el.offsetWidth, height = el.offsetHeight;
    if (!width || !height) break;
    const [across, down = across] = getComputedStyle(el)[`border${corner}Radius`].split(' ');
    const px = (value, of) => (value.endsWith('%') ? (parseFloat(value) / 100) * of : parseFloat(value) || 0);
    const x = px(across, width), y = px(down, height);
    /* two that don't fit beside each other are drawn smaller, as the browser does */
    if (x > 0 && y > 0) { const fit = Math.min(1, width / (2 * x), height / (2 * y)); return { x: x * fit, y: y * fit }; }
    el = [...(el.shadowRoot ?? el).children].find(part => Math.abs(part.offsetWidth - width) <= 1 && Math.abs(part.offsetHeight - height) <= 1);
  }
  return { x: 0, y: 0 };
}
