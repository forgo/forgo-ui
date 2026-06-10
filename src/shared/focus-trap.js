/**
 * Focus trap for modal dialogs. Returns a cleanup function.
 * Sets aria-modal, role="dialog", traps Tab/Shift+Tab within the overlay,
 * and uses `inert` on siblings when supported.
 *
 * @param {HTMLElement} overlay - The .forgo-overlay element
 * @param {HTMLElement} dialog  - The .forgo-dialog card inside the overlay
 * @param {HTMLElement} [initialFocus] - Element to focus on open (default: first focusable)
 * @returns {Function} cleanup - Call to release the trap
 */

const _FOCUSABLE = 'a[href],button:not([disabled]),input:not([type="hidden"]):not([disabled]),' +
  'select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

export function trapFocus(overlay, dialog, initialFocus) {
  dialog.setAttribute('role', 'dialog');
  dialog.setAttribute('aria-modal', 'true');

  /* Inert siblings — prevents screen readers from accessing background content.
     Skip floating panels (dropdowns, menus, popovers, tooltips) that are
     appended to document.body and must remain interactive above the modal.
     Every controller-managed floating panel carries [data-forgo-floating]. */
  var inerted = [];
  Array.from(document.body.children).forEach(function(el) {
    if (el === overlay || el.contains(overlay)) return;
    if (el.nodeType !== 1) return;
    if (el.hasAttribute('data-forgo-floating')) return;
    if (!el.hasAttribute('inert')) {
      el.setAttribute('inert', '');
      inerted.push(el);
    }
  });

  /* Active element relative to the overlay's root (handles shadow DOM:
     when the overlay lives in a shadow root, focus tracks there). */
  var root = overlay.getRootNode();
  function active() { return (root && root.activeElement) || document.activeElement; }

  /* Tab trap handler */
  function onKeydown(e) {
    if (e.key !== 'Tab') return;
    var focusable = Array.from(overlay.querySelectorAll(_FOCUSABLE))
      .filter(function(el) { return el.offsetParent !== null; });
    if (!focusable.length) return;
    var first = focusable[0];
    var last = focusable[focusable.length - 1];
    if (e.shiftKey) {
      if (active() === first || !overlay.contains(active())) {
        e.preventDefault();
        last.focus();
      }
    } else {
      if (active() === last || !overlay.contains(active())) {
        e.preventDefault();
        first.focus();
      }
    }
  }
  overlay.addEventListener('keydown', onKeydown);

  /* Set initial focus */
  requestAnimationFrame(function() {
    if (initialFocus && initialFocus.focus) {
      initialFocus.focus();
    } else {
      var first = overlay.querySelector(_FOCUSABLE);
      if (first) first.focus();
    }
  });

  /* Return cleanup */
  return function() {
    overlay.removeEventListener('keydown', onKeydown);
    inerted.forEach(function(el) { el.removeAttribute('inert'); });
  };
}
