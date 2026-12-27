/**
 * ForgoToast -- notification toast system.
 *
 * Usage:
 *   ForgoToast.ok('Saved successfully');
 *   ForgoToast.err('Something went wrong');
 *   ForgoToast.show('Copied', { duration: 1500 });
 *   ForgoToast.show('Offline', { intent: 'danger', duration: 0 });   // stays until clicked
 *   ForgoToast.clear();
 *
 * Creates a self-shadowed toast container on document.body. Text is always
 * rendered as text. Accessibility: two persistent live regions — polite
 * (role=status), assertive (role=alert) for danger and warn — and content is
 * only inserted once a region exists, so screen readers announce it. Timers
 * pause while a toast is hovered (WCAG 2.2.1); click dismisses.
 */
import { css, panelHost } from '../base.js';
import { line, shadow, text } from '../../shared/look.js';
import { panelPad, space } from '../../shared/shape.js';
import { edge, popup } from '../../shared/kinds.js';

const styles = css`
  :host {
    position: fixed; top: var(--forgo-space-5, 20px); right: var(--forgo-space-5, 20px);
    z-index: var(--forgo-z-toast, 10001);
    display: flex; flex-direction: column; gap: var(--forgo-space-2, 8px);
    pointer-events: none;
  }
  .toast {
    pointer-events: auto; cursor: pointer;
    padding: ${panelPad(space(12))} ${space(20)};
    border-radius: var(--forgo-radius-panel, 4px);
    font-size: var(--forgo-font-size-sm, 0.875rem); font-weight: 500;
    box-shadow: var(--forgo-toast-shadow, ${shadow.lg});
    background: var(--forgo-toast-bg, ${popup.bg}); backdrop-filter: ${popup.backdrop};
  }
  .region { display: contents; }
  .toast { color: var(--forgo-toast-fg, var(--forgo-fg, light-dark(#18181b, #fafafa))); border: 0 solid ${popup.border}; ${edge(popup)} }
  ${['accent', 'success', 'warn', 'danger'].map(n => `.toast.${n} { color: ${text(n)}; border-color: ${line(n)}; }`).join('\n  ')}
`;

export class ForgoToast {
  static _container() {
    if (!ForgoToast._host || !ForgoToast._host.isConnected) {
      const host = panelHost(styles);
      host.id = 'forgo-toasts';
      host.setAttribute('data-forgo-floating', '');   // stays interactive above modals
      const root = host.shadowRoot;
      ForgoToast._polite = document.createElement('div');
      ForgoToast._polite.className = 'region';
      ForgoToast._polite.setAttribute('role', 'status');
      ForgoToast._assertive = document.createElement('div');
      ForgoToast._assertive.className = 'region';
      ForgoToast._assertive.setAttribute('role', 'alert');
      root.append(ForgoToast._polite, ForgoToast._assertive);
      document.body.appendChild(host);
      ForgoToast._host = host;
      /* a live region must exist before its content changes to be announced */
      ForgoToast._ready = new Promise(r => setTimeout(r, 50));
    }
    return ForgoToast._ready;
  }

  /**
   * @param {string} text
   * @param {{ intent?: 'neutral'|'accent'|'success'|'warn'|'danger', duration?: number }} [opts] duration ms (0 = sticky), default 3000
   * @returns {Promise<HTMLElement>} the toast element
   */
  static async show(text, opts = {}) {
    const intent = opts.intent || 'neutral';
    const duration = opts.duration ?? 3000;
    const el = document.createElement('div');
    el.className = 'toast ' + intent;
    el.textContent = text;
    el.style.order = ForgoToast._count = (ForgoToast._count || 0) + 1;      // newest last, whichever region it's in
    el.onclick = () => { el.remove(); };

    await ForgoToast._container();
    (intent === 'danger' || intent === 'warn' ? ForgoToast._assertive : ForgoToast._polite).appendChild(el);

    if (duration > 0) {
      /* pausable countdown: hovering stops the clock */
      let remaining = duration, started = performance.now(), timer;
      const run = () => { started = performance.now(); timer = setTimeout(() => el.remove(), remaining); };
      el.addEventListener('mouseenter', () => { clearTimeout(timer); remaining -= performance.now() - started; });
      el.addEventListener('mouseleave', run);
      run();
    }
    return el;
  }

  static ok(text, opts) { return ForgoToast.show(text, { ...opts, intent: 'success' }); }
  static err(text, opts) { return ForgoToast.show(text, { ...opts, intent: 'danger' }); }

  /** Remove every toast. */
  static clear() {
    ForgoToast._polite?.replaceChildren();
    ForgoToast._assertive?.replaceChildren();
  }
}
