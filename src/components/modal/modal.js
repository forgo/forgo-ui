/**
 * Modal dialogs: a declarative <forgo-modal>, plus ForgoConfirm / ForgoPrompt
 * helpers that return promises.
 *
 *   <forgo-button commandfor="del" command="--show">Delete</forgo-button>
 *   <forgo-modal id="del" heading="Delete?" intent="danger">Are you sure?</forgo-modal>
 *   del.addEventListener('close', e => e.detail.returnValue && remove());
 *   const ok  = await document.getElementById('del').show();                    // or from code
 *   const ok  = await ForgoConfirm.show('Delete this?', { intent: 'danger' });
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
 * @attr {'neutral'|'accent'|'success'|'warn'|'danger'} [intent=accent] - What confirming means: colors the confirm button.
 * @attr {boolean} open - Open (set it, or use show() / hide()).
 * @prop {boolean} open - Open.
 * @method show() - Show it; resolves true (confirm) or false (cancel).
 * @method hide(returnValue?) - Close it: cancelled, or confirmed with true.
 * @method toggle(force?) - Open or close.
 * @event open - Opened (doesn't bubble).
 * @event close - Answered (doesn't bubble; detail { returnValue }: true for confirm, false for cancel).
 */
import { popupApi, openAttribute, openOnConnect } from '../../shared/popup.js';
import { ForgoBase, css, panelHost } from '../base.js';
import { wrapTab, deepActive } from '../../shared/tabbables.js';
import { INTENTS, rest, on, hover, active, borderHover, overlay, shadow, ring } from '../../shared/look.js';
import { headingFont, panelPad, space } from '../../shared/shape.js';

const styles = css`
  dialog {
    box-sizing: border-box; width: min(var(--forgo-modal-width, 420px), 100vw - 2 * var(--forgo-space-4, 16px));
    max-height: calc(100dvh - 2 * var(--forgo-space-4, 16px)); overflow: auto;
    margin: auto; padding: var(--forgo-modal-pad, ${panelPad(space(20), 'var(--forgo-modal-radius, var(--forgo-radius-panel, 4px))')});
    background: var(--forgo-modal-bg, var(--forgo-surface-sunken, light-dark(#f9f9fb, #111113)));
    color: var(--forgo-fg, light-dark(#18181b, #fafafa));
    border: var(--forgo-border-width, 1px) solid var(--forgo-modal-border, var(--forgo-border, light-dark(#e0e0e4, #27272a)));
    border-radius: var(--forgo-modal-radius, var(--forgo-radius-panel, 4px));
    box-shadow: ${shadow.lg};
  }
  dialog::backdrop { background: ${overlay}; }
  h3 { margin: 0 0 ${space(6)}; font-size: var(--forgo-font-size-base, 1rem); font-family: ${headingFont}; line-height: 1.4; font-weight: var(--forgo-weight-strong, 600); overflow-wrap: anywhere; color: var(--forgo-fg, light-dark(#18181b, #fafafa)); }
  .body { color: var(--forgo-fg-2, light-dark(#52525b, #a1a1aa)); font-size: var(--forgo-font-size-sm, 0.875rem); line-height: 1.6; margin-bottom: var(--forgo-space-5, 20px); overflow-wrap: anywhere; }
  .body p { margin: 0; }
  input {
    width: 100%; box-sizing: border-box; min-height: var(--forgo-control-h, 32px);
    padding: 0 var(--forgo-space-2, 8px); margin-bottom: var(--forgo-space-3, 12px);
    border: var(--forgo-border-width, 1px) solid var(--forgo-border, light-dark(#e0e0e4, #27272a)); border-radius: var(--forgo-radius-control, 4px);
    background: var(--forgo-bg, light-dark(#ffffff, #09090b)); color: var(--forgo-fg, light-dark(#18181b, #fafafa));
    font-family: var(--forgo-font-sans, "Inter", system-ui, -apple-system, sans-serif); font-size: var(--forgo-font-size-sm, 0.875rem); outline: none;
  }
  input:focus-visible { border-color: ${rest('accent')}; box-shadow: ${ring}; }
  .actions { display: flex; gap: var(--forgo-space-2, 8px); justify-content: flex-end; }
  .btn {
    display: inline-flex; align-items: center; justify-content: center; gap: var(--forgo-space-1, 4px);
    font-family: var(--forgo-font-sans, "Inter", system-ui, -apple-system, sans-serif);
    font-size: var(--forgo-font-size-sm, 0.875rem); font-weight: var(--forgo-weight-medium, 500);
    min-height: var(--forgo-control-h, 32px); padding: 0 var(--forgo-space-3, 12px);
    border: var(--forgo-border-width, 1px) solid var(--forgo-border, light-dark(#e0e0e4, #27272a)); border-radius: var(--forgo-radius-control, 4px);
    background: var(--forgo-surface, light-dark(#f1f1f4, #1a1a1f)); color: var(--forgo-fg, light-dark(#18181b, #fafafa));
    cursor: pointer; line-height: 1; transition: background var(--forgo-transition, 150ms ease), color var(--forgo-transition, 150ms ease), border-color var(--forgo-transition, 150ms ease);
  }
  .btn:hover { background: var(--forgo-surface-raised, light-dark(#e7e7ea, #232329)); border-color: ${borderHover}; }
  .btn:focus-visible { box-shadow: ${ring}; outline: none; }
  ${INTENTS.map(n => `
  .btn-${n} { background: ${rest(n)}; color: ${on(n)}; border-color: ${rest(n)}; }
  .btn-${n}:hover { background: ${hover(n)}; border-color: ${hover(n)}; }
  .btn-${n}:active { background: ${active(n)}; border-color: ${active(n)}; }`).join('')}
`;

const confirmClass = intent => `btn btn-${INTENTS.includes(intent) ? intent : 'accent'}`;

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
function openDialog(title, build, control = {}) {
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
    control.settle = settle;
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
  static observedAttributes = ['open'];

  constructor() {
    super();
    this.createShadow(holderStyles);
  }

  connectedCallback() { openOnConnect(this); }
  disconnectedCallback() { this.hide(); }
  attributeChangedCallback(name) { openAttribute(this, name); }

  /** @returns {Promise<boolean>} true = confirm, false = cancel */
  show() {
    if (this._answer) return this._answer;                    // already asking
    this._control = {};
    this._answer = this._ask(this._control);
    this.setAttribute('open', '');
    this.dispatchEvent(new Event('open'));
    this._answer.then(returnValue => {
      this._answer = null;
      this.removeAttribute('open');
      this.dispatchEvent(new CustomEvent('close', { detail: { returnValue } }));
    });
    return this._answer;
  }

  /** Close it, as an answer: true confirms. */
  hide(returnValue = false) { this._control?.settle(returnValue === true); }

  _ask(control) {
    return openDialog(this.getAttribute('heading') || 'Confirm', ({ body, actions, settle }) => {
      /* author content, cloned so the template stays intact for the next open */
      for (const n of this.childNodes) body.appendChild(n.cloneNode(true));
      /* a native button looks for its target in its own tree, which is now ours: keep the one it had */
      for (const b of body.querySelectorAll('button[commandfor]')) b.commandForElement ??= this.getRootNode().getElementById?.(b.getAttribute('commandfor')) ?? null;
      const cancel = mkButton('Cancel', 'btn');
      const confirm = mkButton('Confirm', confirmClass(this.getAttribute('intent')));
      cancel.addEventListener('click', () => settle(false));
      confirm.addEventListener('click', () => settle(true));
      actions.append(cancel, confirm);
      return { initialFocus: cancel, cancelValue: false };
    }, control);
  }
}

popupApi(ForgoModal, el => !!el._answer);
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
      const confirm = mkButton(opts.confirmText || 'Confirm', confirmClass(opts.intent));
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
      const ok = mkButton(opts.confirmText || 'OK', confirmClass());
      cancel.addEventListener('click', () => settle(null));
      ok.addEventListener('click', () => settle(input.value));
      actions.append(cancel, ok);
      return { initialFocus: input, cancelValue: null };
    });
  }
}
