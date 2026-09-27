/**
 * Clipboard — copy text with the async Clipboard API, falling back to a
 * temporary <textarea> + execCommand('copy') where the API is missing or
 * refused (insecure context, no permission). Pure of UI; no dependencies.
 *
 *   await copyText('hello')   → true when copied, false otherwise (never throws)
 *   await copyWithFeedback(host, text, { live, setDone })   (see below)
 *   await readText()          → clipboard text, or '' when unavailable / refused (never throws)
 */
import { announce } from './announce.js';

export async function copyText(text) {
  const value = String(text ?? '');
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(value);
      return true;
    }
  } catch { /* fall through to the legacy path */ }
  return legacyCopy(value);
}

export async function readText() {
  try { return (await navigator.clipboard?.readText?.()) ?? ''; } catch { return ''; }
}

function legacyCopy(value) {
  const active = document.activeElement;
  const ta = document.createElement('textarea');
  ta.value = value;
  ta.setAttribute('readonly', '');
  ta.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;pointer-events:none';
  document.body.appendChild(ta);
  ta.select();
  let ok = false;
  try { ok = document.execCommand('copy'); } catch { ok = false; }
  ta.remove();
  if (active && active.focus) active.focus({ preventScroll: true });   // don't strand focus
  return ok;
}

/**
 * The whole "copy button" interaction, one implementation for every
 * component that offers copying (copy-button, code, …):
 *
 *   await copyWithFeedback(host, text, {
 *     live,              // live-region element for the announcement
 *     setDone(on),       // show / clear the "copied" look
 *     copied: 'Copied', failed: 'Copy failed', duration: 1500,
 *   }) → boolean
 *
 * Success: setDone(true), announce `copied`, fire `copy` (detail { text }) on
 * host, and after `duration` clear the look (a repeat click restarts it).
 * Failure: announce `failed`, fire `copy-error`.
 */
const doneTimers = new WeakMap();

export async function copyWithFeedback(host, text, { live, setDone, copied = 'Copied', failed = 'Copy failed', duration = 1500 } = {}) {
  const ok = await copyText(text);
  clearTimeout(doneTimers.get(host));
  if (!ok) {
    setDone?.(false);
    announce(live, failed);
    host.dispatchEvent(new CustomEvent('copy-error', { bubbles: true, detail: { text } }));
    return false;
  }
  setDone?.(true);
  announce(live, copied);
  doneTimers.set(host, setTimeout(() => { setDone?.(false); announce(live, ''); }, duration));
  host.dispatchEvent(new CustomEvent('copy', { bubbles: true, detail: { text } }));
  return true;
}
