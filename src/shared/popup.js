/**
 * Popup — one public API for everything that opens (popover, menu, select,
 * date picker, tooltip, drawer…):
 *
 *   el.open                 is it open? (settable; also the `open` attribute)
 *   el.show()  el.hide()  el.toggle(force?)
 *   'open' / 'close'        events, fired by FloatingController; they don't bubble
 *   --show --hide --toggle  commands (shared/commands.js), from any button's commandfor
 *
 * A component writes show() and hide(), and:
 *   static observedAttributes = [..., 'open']
 *   attributeChangedCallback(name) { if (openAttribute(this, name)) return; … }
 *   connectedCallback() { …; openOnConnect(this); }
 *   popupApi(ForgoX, el => el._floating.isOpen)     after the class
 *
 *   popupStyles   adopt it with a panel shown by FloatingController: resets the
 *                 browser's popover box, and draws a joined field and panel as one
 */
import { popupShadow } from './look.js';
import { field } from './kinds.js';
import { acceptCommands } from './commands.js';

const listening = new WeakSet();

export function popupApi(Class, isOpen) {
  Object.defineProperty(Class.prototype, 'open', {
    configurable: true, enumerable: true,
    get() { return !!isOpen(this); },
    set(v) { if (v) this.show(); else this.hide(); },
  });
  /* any button can ask, with no script: commandfor="id" command="--toggle" */
  const connected = Class.prototype.connectedCallback;
  Class.prototype.connectedCallback = function connectedCallback() {
    if (!listening.has(this)) {
      listening.add(this);
      acceptCommands(this, { '--show': () => this.show(), '--hide': () => this.hide(), '--toggle': () => this.toggle() });
    }
    connected?.call(this);
  };
  Class.prototype.toggle ??= function toggle(force) {
    if (force ?? !this.open) this.show(); else this.hide();
  };
}

export function openAttribute(host, name) {
  if (name !== 'open') return false;
  const want = host.hasAttribute('open');
  if (host.isConnected && want !== host.open) {
    if (want) host.show(); else host.hide();
    if (want && !host.open) host.removeAttribute('open');     // it couldn't (disabled, nothing to show)
  }
  return true;
}

/** `<forgo-x open>` in the markup: open once its children and their definitions are in. */
export function openOnConnect(host) {
  if (host.hasAttribute('open') && !host.open) setTimeout(() => openAttribute(host, 'open'));
}

export const popupStyles = new CSSStyleSheet();
popupStyles.replaceSync(`
  [data-forgo-floating] { position: fixed; inset: auto; margin: 0; box-sizing: border-box; }
  /* a joined field and panel are one shape: one border color, and a focus ring that goes around both
     (each hides or clips its own part along the seam) */
  [data-joined]:not([data-forgo-floating]), .joins-field[data-joined] { border-color: ${field.borderFocus} !important; }
  [data-joined]:is(:focus-visible, :has(:focus-visible)) ~ .joins-field[data-joined] { box-shadow: ${field.ring}, ${popupShadow}; }
`);
