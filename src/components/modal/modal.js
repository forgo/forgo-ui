/**
 * <forgo-modal> + ForgoConfirm + ForgoPrompt -- modal dialog system.
 *
 * Usage:
 *   <forgo-modal title="Delete?" danger>Are you sure?</forgo-modal>
 *   const ok  = await ForgoConfirm.show('Delete this?', { danger: true });
 *   const val = await ForgoPrompt.show('Enter name', { title: 'Rename' });
 *
 * Shadow DOM -- the overlay is a self-shadowed host appended to document.body.
 * Focus is trapped within the dialog (shared/focus-trap, shadow-aware); Escape
 * cancels and focus returns to the element that opened it. The dialog is
 * named by its title and described by its body. Caller-supplied strings are
 * always rendered as text, never markup.
 */
import { css, panelHost } from '../base.js';
import { trapFocus } from '../../shared/focus-trap.js';

const overlayStyles = css`
  .overlay {
    position: fixed; inset: 0; display: flex; align-items: center; justify-content: center;
    background: var(--forgo-overlay-bg, rgba(0,0,0,0.6));
    z-index: var(--forgo-z-overlay, 9999);
  }
  .dialog {
    box-sizing: border-box; max-width: var(--forgo-dialog-width, 400px); width: 90%;
    background: var(--forgo-dialog-bg, var(--forgo-surface-sunken, #111113));
    border: 1px solid var(--forgo-dialog-border, var(--forgo-border, #27272a));
    border-radius: var(--forgo-dialog-radius, var(--forgo-radius, 8px));
    box-shadow: var(--forgo-shadow-lg, 0 4px 12px rgba(0,0,0,0.5));
    padding: var(--forgo-space-5, 20px);
  }
  h3 { margin: 0 0 var(--forgo-space-3, 12px); font-size: var(--forgo-text-lg, 1.1rem); color: var(--forgo-text, #fafafa); }
  .body { color: var(--forgo-text-2, #a1a1aa); font-size: var(--forgo-text-base, 0.875rem); margin-bottom: var(--forgo-space-5, 20px); }
  .body p { margin: 0; }
  input {
    width: 100%; box-sizing: border-box; min-height: var(--forgo-control-h, 28px);
    padding: 0 var(--forgo-space-2, 8px); margin-bottom: var(--forgo-space-3, 12px);
    border: 1px solid var(--forgo-border, #27272a); border-radius: var(--forgo-radius-control, 4px);
    background: var(--forgo-bg, #09090b); color: var(--forgo-text, #fafafa);
    font-family: var(--forgo-font-sans, "Inter", system-ui, sans-serif); font-size: var(--forgo-text-base, 0.875rem); outline: none;
  }
  input:focus { border-color: var(--forgo-accent, #6d9cff); }
  .actions { display: flex; gap: var(--forgo-space-2, 8px); justify-content: flex-end; }
  .btn {
    display: inline-flex; align-items: center; justify-content: center; gap: var(--forgo-space-1, 4px);
    font-family: var(--forgo-font-sans, "Inter", system-ui, sans-serif);
    font-size: var(--forgo-text-xs, 0.7rem); font-weight: 500;
    min-height: var(--forgo-control-h-sm, 24px); padding: 0 var(--forgo-space-2, 8px);
    border: 1px solid var(--forgo-border, #27272a); border-radius: var(--forgo-radius-control, 4px);
    background: var(--forgo-surface, #1a1a1f); color: var(--forgo-text, #fafafa);
    cursor: pointer; line-height: 1; transition: all var(--forgo-transition, 150ms ease);
  }
  .btn:hover { background: var(--forgo-surface-2, #232329); border-color: var(--forgo-border-hover, #3f3f46); }
  .btn:focus-visible { box-shadow: var(--forgo-ring, 0 0 0 1px #09090b, 0 0 0 3px #6d9cff); outline: none; }
  .btn-primary {
    background: var(--forgo-accent, #6d9cff); color: var(--forgo-accent-fg, #fff);
    border-color: var(--forgo-accent, #6d9cff); font-weight: 600;
  }
  .btn-primary:hover { background: var(--forgo-color-accent-hover, #5586f0); border-color: var(--forgo-color-accent-hover, #5586f0); }
  .btn-danger { color: var(--forgo-danger, #ef4444); border-color: transparent; background: var(--forgo-color-danger-bg, #ef444418); }
  .btn-danger:hover { background: var(--forgo-danger, #ef4444); color: #fff; border-color: var(--forgo-danger, #ef4444); }
`;

/* Build a self-shadowed overlay host with a dialog card. Returns refs.
   `bodyNode` is appended into the dialog body; `buttons` are appended to actions. */
function buildOverlay(title, onBackdrop) {
  const host = panelHost(overlayStyles);
  host.setAttribute('data-forgo-floating', ''); /* keep interactive; not inerted */
  const root = host.shadowRoot;
  const overlay = document.createElement('div');
  overlay.className = 'overlay';
  const dialog = document.createElement('div');
  dialog.className = 'dialog';
  dialog.setAttribute('role', 'dialog');
  dialog.setAttribute('aria-labelledby', 'dialog-title');
  dialog.setAttribute('aria-describedby', 'dialog-body');
  const h = document.createElement('h3');
  h.id = 'dialog-title';
  h.textContent = title;
  dialog.appendChild(h);
  const body = document.createElement('div');
  body.className = 'body';
  body.id = 'dialog-body';
  dialog.appendChild(body);
  const actions = document.createElement('div');
  actions.className = 'actions';
  dialog.appendChild(actions);
  overlay.appendChild(dialog);
  root.appendChild(overlay);
  overlay.addEventListener('click', e => { if (e.target === overlay) onBackdrop(); });
  return { host, overlay, dialog, body, actions };
}

function mkButton(label, cls) {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = label;
  b.className = cls;
  return b;
}

/* ── <forgo-modal> ───────────────────────────────────────────────────── */
export class ForgoModal extends HTMLElement {
  connectedCallback() { this.style.display = 'none'; }

  disconnectedCallback() {
    if (this._keyHandler) { document.removeEventListener('keydown', this._keyHandler); this._keyHandler = null; }
    if (this._releaseTrap) { this._releaseTrap(); this._releaseTrap = null; }
    if (this._host) { this._host.remove(); this._host = null; }
  }

  open() {
    this._triggerEl = document.activeElement;
    return new Promise(resolve => {
      this._resolve = resolve;
      const danger = this.hasAttribute('danger');
      const title = this.getAttribute('title') || 'Confirm';
      const { host, overlay, dialog, body, actions } = buildOverlay(title, () => this._close(false));
      /* author content, cloned so the template stays intact for the next open */
      for (const n of this.childNodes) body.appendChild(n.cloneNode(true));

      const cancel = mkButton('Cancel', 'btn');
      cancel.onclick = () => { this._close(false); };
      const confirm = mkButton('Confirm', danger ? 'btn btn-danger' : 'btn btn-primary');
      confirm.onclick = () => { this._close(true); };
      actions.appendChild(cancel);
      actions.appendChild(confirm);

      this._keyHandler = e => { if (e.key === 'Escape') this._close(false); };
      document.addEventListener('keydown', this._keyHandler);
      document.body.appendChild(host);
      this._host = host;
      this._releaseTrap = trapFocus(overlay, dialog, cancel);
    });
  }

  _close(result) {
    if (this._keyHandler) { document.removeEventListener('keydown', this._keyHandler); this._keyHandler = null; }
    if (this._releaseTrap) { this._releaseTrap(); this._releaseTrap = null; }
    if (this._host) { this._host.remove(); this._host = null; }
    if (this._triggerEl && this._triggerEl.focus) { this._triggerEl.focus(); this._triggerEl = null; }
    if (this._resolve) { this._resolve(result); this._resolve = null; }
  }
}

customElements.define('forgo-modal', ForgoModal);

/* ── ForgoConfirm -- quick confirmation helper ───────────────────────── */
export class ForgoConfirm {
  static show(message, opts) {
    const modal = document.createElement('forgo-modal');
    modal.setAttribute('title', (opts && opts.title) || 'Confirm');
    if (opts && opts.danger) modal.setAttribute('danger', '');
    const p = document.createElement('p');
    p.textContent = message;
    modal.appendChild(p);
    document.body.appendChild(modal);
    return modal.open().then(result => { modal.remove(); return result; });
  }
}

/* ── ForgoPrompt -- input dialog ─────────────────────────────────────── */
export class ForgoPrompt {
  static show(message, opts) {
    opts = opts || {};
    var triggerEl = document.activeElement;
    return new Promise(resolve => {
      const { host, overlay, dialog, body, actions } = buildOverlay(opts.title || 'Input', () => done(false));
      if (message) { const p = document.createElement('p'); p.textContent = message; body.appendChild(p); }

      const input = document.createElement('input');
      input.value = opts.value || '';
      input.placeholder = opts.placeholder || '';
      input.setAttribute('aria-label', message || opts.title || 'Input');
      input.onkeydown = e => { if (e.key === 'Enter') done(true); };
      /* input sits above the actions, inside the dialog */
      dialog.insertBefore(input, actions);

      const cancel = mkButton('Cancel', 'btn');
      cancel.onclick = () => { done(false); };
      const ok = mkButton(opts.confirmText || 'OK', 'btn btn-primary');
      ok.onclick = () => { done(true); };
      actions.appendChild(cancel);
      actions.appendChild(ok);

      const keyHandler = e => { if (e.key === 'Escape') done(false); };
      document.addEventListener('keydown', keyHandler);
      var releaseTrap;
      function done(accept) {
        document.removeEventListener('keydown', keyHandler);
        if (releaseTrap) releaseTrap();
        host.remove();
        if (triggerEl && triggerEl.focus) triggerEl.focus();
        resolve(accept ? input.value : null);
      }
      document.body.appendChild(host);
      releaseTrap = trapFocus(overlay, dialog, input);
    });
  }
}
