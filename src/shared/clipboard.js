/**
 * Clipboard — copy text with the async Clipboard API, falling back to a
 * temporary <textarea> + execCommand('copy') where the API is missing or
 * refused (insecure context, no permission). Pure of UI; no dependencies.
 *
 *   await copyText('hello')   → true when copied, false otherwise (never throws)
 */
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
