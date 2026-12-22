/**
 * Modal dialogs: a declarative <forgo-modal>, plus ForgoConfirm / ForgoPrompt
 * helpers that return promises.
 *
 *   <forgo-modal id="del" heading="Delete?" danger>Are you sure?</forgo-modal>
 *   const ok  = await document.getElementById('del').open();
 *   const ok  = await ForgoConfirm.show('Delete this?', { danger: true });
 *   const val = await ForgoPrompt.show('Enter name', { title: 'Rename' });
 *
 * Built on the native <dialog> (showModal): top layer, the rest of the page inert,
 * Escape cancels. Focus goes to the initial control, Tab stays inside, and focus
 * returns to the element that opened it. Named by the heading, described by the
 * body; caller strings are always rendered as text. A <forgo-modal>'s content
 * isn't rendered in place: it is cloned into the dialog body each time it opens.
 *
 * @tag forgo-modal
 * @attr {string} [heading=Confirm] - The dialog's heading (names it).
 * @attr {boolean} danger - The confirm button is destructive.
 * @method open() - Show it; resolves true (confirm) or false (cancel).
 */
import { ForgoBase, css, panelHost } from '../base.js';
import { wrapTab, deepActive } from '../../shared/tabbables.js';

const styles = css`
  dialog {
    box-sizing: border-box; max-width: var(--forgo-modal-width, 400px); width: 90%;
    margin: auto; padding: var(--forgo-space-5, 20px);
    background: var(--forgo-modal-bg, var(--forgo-surface-sunken, #111113));
    color: var(--forgo-text, #fafafa);
    border: 1px solid var(--forgo-modal-border, var(--forgo-border, #27272a));
    border-radius: var(--forgo-modal-radius, var(--forgo-radius, 4px));
    box-shadow: var(--forgo-shadow-lg, 0 4px 12px rgba(0,0,0,0.5));
  }
  dialog::backdrop { background: var(--forgo-overlay-bg, rgba(0,0,0,0.6)); }
  h3 { margin: 0 0 var(--forgo-space-3, 12px); font-size: var(--forgo-text-lg, 1.1rem); color: var(--forgo-text, #fafafa); }
  .body { color: var(--forgo-text-2, #a1a1aa); font-size: var(--forgo-text-base, 0.875rem); margin-bottom: var(--forgo-space-5, 20px); }
  .body p { margin: 0; }
  input {
    width: 100%; box-sizing: border-box; min-height: var(--forgo-control-h, 28px);
    padding: 0 var(--forgo-space-2, 8px); margin-bottom: var(--forgo-space-3, 12px);
    border: 1px solid var(--forgo-border, #27272a); border-radius: var(--forgo-radius-control, 4px);
    background: var(--forgo-bg, #09090b); color: var(--forgo-text, #fafafa);
    font-family: var(--forgo-font-sans, "Inter", system-ui, -apple-system, sans-serif); font-size: var(--forgo-text-base, 0.875rem); outline: none;
  }
  input:focus-visible { border-color: var(--forgo-accent, #6d9cff); box-shadow: var(--forgo-ring, 0 0 0 1px #09090b, 0 0 0 3px #6d9cff); }
  .actions { display: flex; gap: var(--forgo-space-2, 8px); justify-content: flex-end; }
  .btn {
    display: inline-flex; align-items: center; justify-content: center; gap: var(--forgo-space-1, 4px);
    font-family: var(--forgo-font-sans, "Inter", system-ui, -apple-system, sans-serif);
    font-size: var(--forgo-text-xs, 0.6875rem); font-weight: 500;
    min-height: var(--forgo-control-h-sm, 24px); padding: 0 var(--forgo-space-2, 8px);
    border: 1px solid var(--forgo-border, #27272a); border-radius: var(--forgo-radius-control, 4px);
    background: var(--forgo-surface, #1a1a1f); color: var(--forgo-text, #fafafa);
    cursor: pointer; line-height: 1; transition: background var(--forgo-transition, 150ms ease), color var(--forgo-transition, 150ms ease), border-color var(--forgo-transition, 150ms ease);
  }
  .btn:hover { background: var(--forgo-surface-2, #232329); border-color: var(--forgo-border-hover, #3f3f46); }
  .btn:focus-visible { box-shadow: var(--forgo-ring, 0 0 0 1px #09090b, 0 0 0 3px #6d9cff); outline: none; }
  .btn-primary {
    background: var(--forgo-accent, #6d9cff); color: var(--forgo-accent-fg, #fff);
    border-color: var(--forgo-accent, #6d9cff); font-weight: 600;
  }
  .btn-primary:hover { background: var(--forgo-accent-hover, #5586f0); border-color: var(--forgo-accent-hover, #5586f0); }
  .btn-danger { color: var(--forgo-danger, #ef4444); border-color: transparent; background: var(--forgo-danger-soft, #ef444418); }
  .btn-danger:hover { background: var(--forgo-danger, #ef4444); color: var(--forgo-accent-fg, #ffffff); border-color: var(--forgo-danger, #ef4444); }
`;

function mkButton(label, cls) {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = label;
  b.className = cls;
  return b;
}

/**
 * Open a native modal dialog and resolve with `settle(value)`'s argument.
 *   build(parts) populates parts.body / parts.dialog / parts.actions and returns
 *     { initialFocus, cancelValue } — cancelValue is what Escape/backdrop resolve with.
 * Returns Promise<any>.
 */
function openDialog(title, build) {
  const opener = deepActive();
  const host = panelHost(styles);
  host.setAttribute('data-forgo-floating', '');
  const root = host.shadowRoot;
  const dialog = document.createElement('dialog');
  dialog.setAttribute('aria-labelledby', 'dialog-title');
  dialog.setAttribute('aria-describedby', 'dialog-body');
  const h = document.createElement('h3');
  h.id = 'dialog-title';
  h.textContent = title;
  const body = document.createElement('div');
  body.className = 'body';
  body.id = 'dialog-body';
  const actions = document.createElement('div');
  actions.className = 'actions';
  dialog.append(h, body, actions);
  root.appendChild(dialog);

  return new Promise(resolve => {
    let settled = false;
    const settle = value => {
      if (settled) return;
      settled = true;
      dialog.close();
      host.remove();
      if (opener?.isConnected && opener.focus) opener.focus();
      resolve(value);
    };
    const { initialFocus, cancelValue } = build({ dialog, body, actions, settle });
    /* Escape → cancel; backdrop click (lands on <dialog> outside its box) → cancel */
    dialog.addEventListener('cancel', e => { e.preventDefault(); settle(cancelValue); });
    dialog.addEventListener('click', e => {
      if (e.target !== dialog) return;
      const r = dialog.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) settle(cancelValue);
    });
    dialog.addEventListener('keydown', e => wrapTab(e, dialog));
    document.body.appendChild(host);
    dialog.showModal();
    (initialFocus || actions.querySelector('button'))?.focus();
  });
}

/* ── <forgo-modal> ───────────────────────────────────────────────────── */
/* the element is only the content's holder: it never renders in place */
const holderStyles = css`:host { display: none; }`;

export class ForgoModal extends ForgoBase {
  constructor() {
    super();
    this.createShadow(holderStyles);
  }

  /** @returns {Promise<boolean>} true = confirm, false = cancel */
  open() {
    const danger = this.hasAttribute('danger');
    return openDialog(this.getAttribute('heading') || 'Confirm', ({ body, actions, settle }) => {
      /* author content, cloned so the template stays intact for the next open */
      for (const n of this.childNodes) body.appendChild(n.cloneNode(true));
      const cancel = mkButton('Cancel', 'btn');
      const confirm = mkButton('Confirm', danger ? 'btn btn-danger' : 'btn btn-primary');
      cancel.addEventListener('click', () => settle(false));
      confirm.addEventListener('click', () => settle(true));
      actions.append(cancel, confirm);
      return { initialFocus: cancel, cancelValue: false };
    });
  }
}

customElements.define('forgo-modal', ForgoModal);

/* ── ForgoConfirm -- quick confirmation helper ───────────────────────── */
export class ForgoConfirm {
  /** @returns {Promise<boolean>} */
  static show(message, opts = {}) {
    return openDialog(opts.title || 'Confirm', ({ body, actions, settle }) => {
      const p = document.createElement('p');
      p.textContent = message;
      body.appendChild(p);
      const cancel = mkButton(opts.cancelText || 'Cancel', 'btn');
      const confirm = mkButton(opts.confirmText || 'Confirm', opts.danger ? 'btn btn-danger' : 'btn btn-primary');
      cancel.addEventListener('click', () => settle(false));
      confirm.addEventListener('click', () => settle(true));
      actions.append(cancel, confirm);
      return { initialFocus: cancel, cancelValue: false };
    });
  }
}

/* ── ForgoPrompt -- input dialog ─────────────────────────────────────── */
export class ForgoPrompt {
  /** @returns {Promise<string|null>} the entered text, or null if cancelled */
  static show(message, opts = {}) {
    return openDialog(opts.title || 'Input', ({ dialog, body, actions, settle }) => {
      if (message) { const p = document.createElement('p'); p.textContent = message; body.appendChild(p); }
      const input = document.createElement('input');
      input.value = opts.value || '';
      input.placeholder = opts.placeholder || '';
      input.setAttribute('aria-label', message || opts.title || 'Input');
      input.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) settle(input.value); });
      /* input sits above the actions, inside the dialog */
      dialog.insertBefore(input, actions);
      const cancel = mkButton(opts.cancelText || 'Cancel', 'btn');
      const ok = mkButton(opts.confirmText || 'OK', 'btn btn-primary');
      cancel.addEventListener('click', () => settle(null));
      ok.addEventListener('click', () => settle(input.value));
      actions.append(cancel, ok);
      return { initialFocus: input, cancelValue: null };
    });
  }
}
