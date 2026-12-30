/**
 * What the page says about a control from outside, and the control's own word on it, on the
 * element inside that has the focus. An aria-description or aria-invalid written on
 * <forgo-input> would reach nobody: the host has no role, and ids don't cross shadow roots.
 *
 *   fromHost(host, internals, …targets)       mirrors the host's aria-description and aria-invalid
 *                                             onto the targets, live; syncLabel() calls it
 *   showInvalid(host, internals, target, on)  the control itself finds a mistake: aria-invalid
 *                                             and :state(invalid), unless the page says so anyway
 *   saidInvalid(host, internals, id)          a message of the page's shows in the element `id`: invalid while it does,
 *                                             and the targets are described by it. null: no longer
 *   onErrorAttribute(host, internals, fn)     calls fn when the host's `error` attribute changes
 *   saidTo(host)                              the first target
 *   describedBy(target, id, on)               adds or takes one id of aria-describedby
 */
import { setState } from './states.js';

const ID = 'said-outside';
const known = new WeakMap();      // host → { targets, own, shown, note }

export function describedBy(target, id, on, { first = false } = {}) {
  const ids = (target.getAttribute('aria-describedby') || '').split(/\s+/).filter(i => i && i !== id);
  if (on) ids[first ? 'unshift' : 'push'](id);
  if (ids.length) target.setAttribute('aria-describedby', ids.join(' ')); else target.removeAttribute('aria-describedby');
}

function record(host, internals) {
  let s = known.get(host);
  if (!s) {
    known.set(host, s = { targets: [], own: false, shown: false, said: null, wasSaid: null, note: null, internals });
    new MutationObserver(all => { if (all.some(r => r.attributeName === 'error')) s.onError?.(); write(host, s); }).observe(host, { attributes: true, attributeFilter: ['aria-description', 'aria-invalid', 'error'] });
  }
  return s;
}

function write(host, s) {
  const text = (host.getAttribute('aria-description') || '').trim(), invalid = s.own || !!s.said || host.getAttribute('aria-invalid') === 'true';
  if (text && !s.note) {
    s.note = Object.assign(document.createElement('span'), { id: ID, hidden: true });
    host.shadowRoot.append(s.note);
  }
  if (s.note && s.note.textContent !== text) s.note.textContent = text;
  for (const target of s.targets) {
    if (s.note) describedBy(target, ID, !!text);
    if (s.wasSaid && s.wasSaid !== s.said) describedBy(target, s.wasSaid, false);
    if (s.said) describedBy(target, s.said, true, { first: true });      // heard before the rest
    if (invalid) target.setAttribute('aria-invalid', 'true'); else if (s.shown) target.removeAttribute('aria-invalid');
  }
  if (s.internals && invalid !== s.shown) setState(s.internals, 'invalid', invalid);
  s.shown = invalid;
}

export function fromHost(host, internals, ...targets) {
  const s = record(host, internals);
  s.targets = targets.filter(Boolean);
  write(host, s);
}

export function saidInvalid(host, internals, id) {
  const s = record(host, internals);
  s.wasSaid = s.said;
  s.said = id;
  write(host, s);
}

export function onErrorAttribute(host, internals, fn) { record(host, internals).onError = fn; }
export const saidTo = host => known.get(host)?.targets[0];

export function showInvalid(host, internals, target, on) {
  const s = record(host, internals);
  if (target && !s.targets.includes(target)) s.targets.push(target);
  s.own = !!on;
  write(host, s);
}
