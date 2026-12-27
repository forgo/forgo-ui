/**
 * Commands — a button that opens, closes or toggles something, with no script:
 * the platform's Invoker Commands API, understood by this library's elements.
 *
 *   <forgo-button commandfor="cart" command="--toggle">Basket</forgo-button>
 *   <button commandfor="cart" command="--toggle">Basket</button>            the same, from a native button
 *   <forgo-drawer id="cart">…</forgo-drawer>
 *
 * The names are ours, so they start with `--` (the browser keeps the plain ones,
 * such as show-modal, for its own elements; our buttons pass those on too).
 *
 *   acceptCommands(host, { '--show': source => host.show(), … })
 *       the element does this when a button asks; `source` is that button
 *   invoker(host, button)              give a host with an inner <button> the native pair:
 *       commandfor / command attributes, commandForElement / command properties. Returns
 *       { sync(), stop() }: call sync on connect and on attribute changes, stop on disconnect
 *   sendCommand(source)                press an element that has the pair but no <button> (a menu item)
 *   commandTarget(node)                what a native or a forgo button is for, else null
 *   pressing(host)                     is a button for `host` being pressed right now?
 *
 * A button for a popup belongs to it: pressing one is not a click elsewhere, nor
 * focus leaving, or --toggle would close the popup and open it again.
 */
const NATIVE = 'commandForElement' in HTMLButtonElement.prototype;
const explicit = new WeakMap();

export function acceptCommands(host, actions) {
  host.addEventListener('command', e => { if (e.target === host) actions[e.command]?.(e.source); });
}

/* by id, in the element's own tree, else in the ones around it */
function byId(node, id) {
  for (let root = node.getRootNode(); id && root; root = root.host?.getRootNode()) {
    const found = root.getElementById?.(id);
    if (found) return found;
  }
  return null;
}

export const targetOf = host => explicit.get(host) ?? byId(host, host.getAttribute('commandfor'));

export function commandTarget(node) {
  if (!node?.localName) return null;
  if (node.localName === 'button' && !NATIVE) return byId(node, node.getAttribute('commandfor'));
  return node.commandForElement ?? null;
}

/* what the pointer went down on, until its click is over or a key is used. Not relatedTarget: Safari doesn't
   focus a button that's clicked. One set of listeners for the page. */
let pressed = [];
document.addEventListener('pointerdown', e => { pressed = e.composedPath(); }, true);
document.addEventListener('keydown', () => { pressed = []; }, true);
document.addEventListener('click', () => setTimeout(() => { pressed = []; }), true);

export function pressing(host) { return pressed.some(n => commandTarget(n) === host); }

/** The two properties a native button has, on a class of ours. */
export function commandProperties(Class) {
  Object.defineProperties(Class.prototype, {
    commandForElement: { configurable: true, get() { return targetOf(this); }, set(el) { if (el) explicit.set(this, el); else explicit.delete(this); } },
    command: { configurable: true, get() { return this.getAttribute('command') ?? ''; }, set(v) { this.setAttribute('command', v); } },
  });
}

/* what a browser does for its own elements, where we have to stand in for it */
const BUILT_IN = {
  'show-modal': el => el.showModal?.(), close: el => el.close?.(), 'request-close': el => (el.requestClose ?? el.close)?.call(el),
  'show-popover': el => el.showPopover?.(), 'hide-popover': el => el.hidePopover?.(), 'toggle-popover': el => el.togglePopover?.(),
};

export function sendCommand(source) {
  const target = targetOf(source), command = source.getAttribute('command');
  if (!target || !command) return;
  const init = { command, source, cancelable: true };
  const event = typeof CommandEvent === 'function' ? new CommandEvent('command', init) : Object.assign(new Event('command', init), { command, source });
  if (target.dispatchEvent(event)) BUILT_IN[command]?.(target);
}

export function invoker(host, button) {
  let target = null;
  /* the native button does it, so the event is the browser's own; `source` comes out as the host */
  host.addEventListener('click', () => {
    if (!NATIVE) { if (!button.disabled) sendCommand(host); return; }
    button.commandForElement = targetOf(host);
    button.command = host.getAttribute('command') ?? '';
  });
  /* a toggle says whether what it's for is open */
  const say = () => {
    const toggles = host.getAttribute('command') === '--toggle' && typeof target?.open === 'boolean';
    if (toggles) button.setAttribute('aria-expanded', String(target.open)); else if (host.hasAttribute('command')) button.removeAttribute('aria-expanded');
  };
  const events = ['open', 'close', 'toggle'];
  const stop = () => { for (const type of events) target?.removeEventListener(type, say); target = null; };
  const sync = () => {
    const now = targetOf(host);
    if (now !== target) { stop(); target = now; for (const type of events) target?.addEventListener(type, say); }
    say();
    return !!target;
  };
  host.addEventListener('focusin', () => { if (host.hasAttribute('commandfor')) sync(); });
  return {
    stop,
    /* what it's for may come later in the page */
    sync() { if (host.hasAttribute('commandfor') || explicit.has(host)) { if (!sync()) requestAnimationFrame(() => { if (host.isConnected) sync(); }); } else stop(); },
  };
}
