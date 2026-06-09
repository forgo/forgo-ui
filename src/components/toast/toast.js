/**
 * ForgoToast -- notification toast system.
 *
 * Usage:
 *   ForgoToast.ok('Saved successfully');
 *   ForgoToast.err('Something went wrong');
 *
 * Creates a toast container on document.body and appends toast elements.
 * Toasts auto-dismiss after 3 seconds or can be clicked to dismiss early.
 */

export class ForgoToast {
  static _container() {
    let c = document.getElementById('forgo-toasts');
    if (!c) {
      c = document.createElement('div');
      c.id = 'forgo-toasts';
      document.body.appendChild(c);
    }
    return c;
  }

  static _show(text, cls) {
    const el = document.createElement('div');
    el.className = 'forgo-toast ' + cls;
    el.textContent = text;
    el.onclick = () => el.remove();
    ForgoToast._container().appendChild(el);
    setTimeout(() => { if (el.parentNode) el.remove(); }, 3000);
  }

  static ok(text) { ForgoToast._show(text, 'msg-ok'); }
  static err(text) { ForgoToast._show(text, 'msg-err'); }
}
