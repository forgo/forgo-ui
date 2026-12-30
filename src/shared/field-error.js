/**
 * What's wrong with a field, under it: the same words, look and room in every form component and
 * in forgo-form-field. It takes up space, so nothing around a field cuts it off and it covers nothing.
 *
 *   errorLook                    CSS text: how a message looks (a theme: --forgo-field-error-fg)
 *   errorStyles                  adopted by every FormControl: the message under its field
 *   writeError(el, message)      an icon and the words, or nothing
 *   ownError(host, internals)    what FormControl (components/form-control.js) has it with: → { set(text), text }
 *
 * A message comes from the `error` attribute or from setError(). While there is one the field is
 * invalid, keeps its form from being sent, and says it to screen readers. Its own checks come back
 * when it goes. Inside a forgo-form-field, that shows it instead (--_own-error).
 *
 * A field stays as wide and where it is. The words of a message go on past a narrow field as far as
 * nothing's in the way, and wrap there.
 *
 * A component whose message belongs somewhere else than at its end says where: _errorPlace() → element.
 */
import { onErrorAttribute, saidInvalid, saidTo } from './describe.js';
import { flatParent } from './flat-tree.js';
import { fieldError } from './look.js';
import { space } from './shape.js';
import { setState } from './states.js';

/* Lucide's triangle-alert, here so that a field needs no icon registry */
const ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>';

export const errorLook = `gap: 0.4em; color: ${fieldError}; font-size: var(--_size-note, 0.8125rem); font-weight: 400; line-height: calc(20 / 13); text-align: start; overflow-wrap: anywhere;`;
export const errorIcon = sel => `${sel} > svg { flex: none; width: 1.1em; height: 1.1em; margin-block-start: 0.2em; }`;

export const errorStyles = new CSSStyleSheet();
errorStyles.replaceSync(`
  /* never the reason that a field is wider or moves. Its words go on past a narrow one, as far as there's room (--_room) */
  .field-error {
    display: var(--_own-error, flex); flex: 0 0 auto; box-sizing: border-box; inline-size: 0; min-inline-size: 100%;
    margin-block-start: ${space(6)}; cursor: auto; user-select: text; ${errorLook}
  }
  ${errorIcon('.field-error')}
  .field-error > span { flex: none; inline-size: max-content; max-inline-size: calc(max(100%, var(--_room, 0px)) - 1.5em); }
  :host(:state(error)) { flex-wrap: wrap; }
`);

export function writeError(el, message) {
  el.textContent = '';
  if (!message) return;
  el.innerHTML = ICON; // tenet-ok: a constant
  el.append(Object.assign(document.createElement('span'), { textContent: message }));
}

/* from where the field starts to the end of what it's in, or to what stands beside it */
function roomFor(host) {
  let box = flatParent(host);
  while (box && /^(inline|contents)$/.test(getComputedStyle(box).display)) box = flatParent(box);
  if (!box) return 0;
  const cs = getComputedStyle(box), rtl = cs.direction === 'rtl', b = box.getBoundingClientRect(), h = host.getBoundingClientRect();
  const ends = side => parseFloat(cs[`padding${side}`]) + parseFloat(cs[`border${side}Width`]);
  let end = rtl ? b.left + ends('Left') : b.right - ends('Right');
  for (const n of (host.assignedSlot ?? host.parentNode)?.children ?? []) {
    if (n === host || !n.offsetWidth) continue;
    const r = n.getBoundingClientRect();
    if (r.top >= h.bottom - 1 || r.bottom <= h.top + 1) continue;          // above or below it
    if (rtl ? r.right <= h.left + 1 : r.left >= h.right - 1) end = rtl ? Math.max(end, r.right + 8) : Math.min(end, r.left - 8);
  }
  return Math.max(0, rtl ? h.right - end : end - h.left);
}

export function ownError(host, internals) {
  const natural = internals.setValidity.bind(internals);
  let el = null, said = '', shown = '', last = [{}];
  const text = () => said || host.getAttribute('error') || '';
  /* the component's own check, unless there's a message: then that is what's wrong */
  const judge = () => { const [flags, words, anchor] = last, now = text(); if (now) natural({ customError: true }, now, anchor || saidTo(host)); else natural(flags, words, anchor); };
  internals.setValidity = (...args) => { last = args; judge(); };

  /* followed only while there's a message */
  const measure = () => { if (el?.isConnected && host.isConnected) el.style.setProperty('--_room', `${Math.floor(roomFor(host))}px`); };
  let watching = null;
  const follow = on => {
    watching?.disconnect();
    watching = null;
    if (!on || typeof ResizeObserver === 'undefined') return;
    watching = new ResizeObserver(measure);
    watching.observe(host);
    for (let p = flatParent(host), i = 0; p && i < 2; p = flatParent(p), i++) watching.observe(p);
  };

  const sync = () => {
    const now = text();
    judge();
    if (now === shown) return;
    shown = now;
    if (now && !el) {
      el = Object.assign(document.createElement('div'), { className: 'field-error', id: 'error' });
      el.setAttribute('part', 'error');
      el.setAttribute('role', 'alert');
    }
    if (now) { const place = host._errorPlace?.() ?? host.shadowRoot; if (el.parentNode !== place) place.append(el); } else el?.remove();
    if (el) writeError(el, now);
    follow(!!now);
    if (now) measure();
    setState(internals, 'error', !!now);
    saidInvalid(host, internals, now ? 'error' : null);
    host.dispatchEvent(new CustomEvent('error-change', { bubbles: true, detail: { message: now } }));
  };
  onErrorAttribute(host, internals, sync);
  /* one written in the page's HTML is there before anything is observed */
  queueMicrotask(() => { if (host.shadowRoot && host.hasAttribute('error')) sync(); });
  return { get text() { return text(); }, set(message) { said = String(message ?? ''); sync(); } };
}
