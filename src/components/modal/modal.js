/**
 * <forgo-modal> + ForgoConfirm + ForgoPrompt -- modal dialog system.
 *
 * Usage:
 *   <!-- Declarative modal -->
 *   <forgo-modal title="Delete?" danger>Are you sure?</forgo-modal>
 *
 *   <!-- Quick confirmation -->
 *   const ok = await ForgoConfirm.show('Delete this?', { danger: true });
 *
 *   <!-- Prompt for input -->
 *   const val = await ForgoPrompt.show('Enter name', { title: 'Rename' });
 *
 * Light DOM -- overlays are created on document.body.
 * Focus is trapped within the dialog using shared/focus-trap.
 */
import { trapFocus } from '../../shared/focus-trap.js';

/* ── <forgo-modal> ───────────────────────────────────────────────────── */
export class ForgoModal extends HTMLElement {
  connectedCallback() { this.style.display = 'none'; }

  disconnectedCallback() {
    /* Clean up if the element is removed while a dialog is open */
    if (this._keyHandler) {
      document.removeEventListener('keydown', this._keyHandler);
      this._keyHandler = null;
    }
    if (this._releaseTrap) { this._releaseTrap(); this._releaseTrap = null; }
    if (this._overlay) { this._overlay.remove(); this._overlay = null; }
  }

  open() {
    /* Remember the element that had focus so we can restore it on close */
    this._triggerEl = document.activeElement;

    return new Promise(resolve => {
      this._resolve = resolve;
      const danger = this.hasAttribute('danger');
      const title = this.getAttribute('title') || 'Confirm';

      const overlay = document.createElement('div');
      overlay.className = 'forgo-overlay';

      const card = document.createElement('div');
      card.className = 'card forgo-dialog';

      const h = document.createElement('h3');
      h.textContent = title;
      card.appendChild(h);

      const body = document.createElement('div');
      body.innerHTML = this.innerHTML;
      body.className = 'forgo-dialog-body';
      card.appendChild(body);

      const actions = document.createElement('div');
      actions.className = 'forgo-dialog-actions';

      const cancel = document.createElement('button');
      cancel.textContent = 'Cancel';
      cancel.className = 'btn-sm';
      cancel.onclick = () => this._close(overlay, false);

      const confirm = document.createElement('button');
      confirm.textContent = 'Confirm';
      confirm.className = danger ? 'btn-sm btn-danger' : 'btn-sm btn-primary';
      confirm.onclick = () => this._close(overlay, true);

      actions.appendChild(cancel);
      actions.appendChild(confirm);
      card.appendChild(actions);
      overlay.appendChild(card);

      overlay.addEventListener('click', e => { if (e.target === overlay) this._close(overlay, false); });
      this._keyHandler = e => { if (e.key === 'Escape') this._close(overlay, false); };
      document.addEventListener('keydown', this._keyHandler);

      document.body.appendChild(overlay);
      this._overlay = overlay;
      this._releaseTrap = trapFocus(overlay, card, cancel);
    });
  }

  _close(overlay, result) {
    if (this._keyHandler) {
      document.removeEventListener('keydown', this._keyHandler);
      this._keyHandler = null;
    }
    if (this._releaseTrap) { this._releaseTrap(); this._releaseTrap = null; }
    overlay.remove();
    this._overlay = null;
    /* Return focus to the element that triggered the modal */
    if (this._triggerEl && this._triggerEl.focus) {
      this._triggerEl.focus();
      this._triggerEl = null;
    }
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
    modal.innerHTML = '<p>' + message + '</p>';
    document.body.appendChild(modal);
    return modal.open().then(result => { modal.remove(); return result; });
  }
}

/* ── ForgoPrompt -- input dialog ─────────────────────────────────────── */
export class ForgoPrompt {
  static show(message, opts) {
    opts = opts || {};
    /* Remember the element that had focus so we can restore it on close */
    var triggerEl = document.activeElement;
    return new Promise(resolve => {
      const overlay = document.createElement('div');
      overlay.className = 'forgo-overlay';

      const card = document.createElement('div');
      card.className = 'card forgo-dialog';

      const h = document.createElement('h3');
      h.textContent = opts.title || 'Input';
      card.appendChild(h);

      if (message) {
        const p = document.createElement('p');
        p.className = 'forgo-dialog-body';
        p.textContent = message;
        card.appendChild(p);
      }

      const input = document.createElement('input');
      input.value = opts.value || '';
      input.placeholder = opts.placeholder || '';
      input.onkeydown = e => { if (e.key === 'Enter') done(true); };
      card.appendChild(input);

      const actions = document.createElement('div');
      actions.className = 'forgo-dialog-actions';
      const cancel = document.createElement('button');
      cancel.textContent = 'Cancel';
      cancel.className = 'btn-sm';
      cancel.onclick = () => done(false);
      const ok = document.createElement('button');
      ok.textContent = opts.confirmText || 'OK';
      ok.className = 'btn-sm btn-primary';
      ok.onclick = () => done(true);
      actions.appendChild(cancel);
      actions.appendChild(ok);
      card.appendChild(actions);
      overlay.appendChild(card);

      const keyHandler = e => { if (e.key === 'Escape') done(false); };
      document.addEventListener('keydown', keyHandler);
      overlay.addEventListener('click', e => { if (e.target === overlay) done(false); });

      var releaseTrap;
      function done(ok) {
        document.removeEventListener('keydown', keyHandler);
        if (releaseTrap) releaseTrap();
        overlay.remove();
        /* Return focus to the element that triggered the prompt */
        if (triggerEl && triggerEl.focus) triggerEl.focus();
        resolve(ok ? input.value : null);
      }

      document.body.appendChild(overlay);
      releaseTrap = trapFocus(overlay, card, input);
    });
  }
}
