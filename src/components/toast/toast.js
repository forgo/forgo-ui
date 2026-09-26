/**
 * ForgoToast -- notification toast system.
 *
 * Usage:
 *   ForgoToast.ok('Saved successfully');
 *   ForgoToast.err('Something went wrong');
 *
 * Creates a self-shadowed toast container on document.body and appends toasts
 * into its shadow root. Toasts auto-dismiss after 3s or on click.
 */
import { css, panelHost } from '../base.js';

const styles = css`
  :host {
    position: fixed; top: var(--forgo-space-5, 20px); right: var(--forgo-space-5, 20px);
    z-index: var(--forgo-z-toast, 10001);
    display: flex; flex-direction: column; gap: var(--forgo-space-2, 8px);
    pointer-events: none;
  }
  .toast {
    pointer-events: auto; cursor: pointer;
    padding: var(--forgo-space-3, 12px) var(--forgo-space-5, 20px);
    border-radius: var(--forgo-radius, 8px);
    font-size: var(--forgo-text-base, 0.875rem); font-weight: 500;
    box-shadow: var(--forgo-shadow-lg, 0 4px 12px rgba(0,0,0,0.5));
    background: var(--forgo-toast-bg, var(--forgo-surface-sunken, #111113));
  }
  .toast.ok { color: var(--forgo-success, #22c55e); border: 1px solid var(--forgo-color-success-border, #22c55e30); }
  .toast.err { color: var(--forgo-danger, #ef4444); border: 1px solid var(--forgo-color-danger-border, #ef444430); }
`;

export class ForgoToast {
  static _container() {
    if (!ForgoToast._host || !ForgoToast._host.isConnected) {
      ForgoToast._host = panelHost(styles);
      ForgoToast._host.id = 'forgo-toasts';
      document.body.appendChild(ForgoToast._host);
    }
    return ForgoToast._host.shadowRoot;
  }

  static _show(text, cls) {
    const el = document.createElement('div');
    el.className = 'toast ' + cls;
    el.setAttribute('role', 'status');
    el.textContent = text;
    el.onclick = () => { el.remove(); };
    ForgoToast._container().appendChild(el);
    setTimeout(() => { if (el.parentNode) el.remove(); }, 3000);
  }

  static ok(text) { ForgoToast._show(text, 'ok'); }
  static err(text) { ForgoToast._show(text, 'err'); }
}
