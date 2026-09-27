/**
 * Trusted driver (page side). Real input is produced by Chrome itself via the
 * DevTools Protocol, driven from Node (`test/cli.mjs`):
 *
 *   page:  window.top.__forgoCdp(JSON.stringify({ id, op, args }))   ← Runtime.addBinding
 *   node:  Input.dispatchMouseEvent / dispatchKeyEvent / Accessibility.*
 *   node:  Runtime.evaluate(`__forgoCdpResolve(id, result, error)`)  → resolves the promise
 *
 * Events are isTrusted, so focus, :focus-visible, activation, text editing and
 * form submission all come from the browser — no emulation. The driver also
 * exposes `ax(el)`: the element's node in Chrome's real accessibility tree.
 *
 * Coordinates arrive in this frame's viewport; they're translated to the top
 * viewport when running inside the visual runner's iframe.
 */

/* Bounds a lost reply so it fails the step instead of hanging the run.
   (Known past cause of lost/late input acks: a wrong nativeVirtualKeyCode —
   see the key bridge in test/cli.mjs.) */
const CALL_TIMEOUT = 15000;

export function cdpAvailable() {
  try { return typeof window.top.__forgoCdp === 'function'; } catch { return false; }
}

export function cdpDriver(win = window) {
  const top = win.top;
  top.__forgoCdpPending ||= new Map();
  top.__forgoCdpSeq ||= 0;
  top.__forgoCdpResolve ||= (id, result, error) => {
    const p = top.__forgoCdpPending.get(id);
    if (!p) return;
    top.__forgoCdpPending.delete(id);
    error ? p.reject(new Error(error)) : p.resolve(result);
  };

  /* Every bridge call is bounded: a lost reply must fail the step, not hang the run. */
  const call = (op, args = {}) => new Promise((resolve, reject) => {
    const id = ++top.__forgoCdpSeq;
    const timer = setTimeout(() => {
      top.__forgoCdpPending.delete(id);
      reject(new Error(`trusted driver: no reply to "${op}" within ${CALL_TIMEOUT}ms`));
    }, CALL_TIMEOUT);
    top.__forgoCdpPending.set(id, {
      resolve: v => { clearTimeout(timer); resolve(v); },
      reject: e => { clearTimeout(timer); reject(e); },
    });
    top.__forgoCdp(JSON.stringify({ id, op, args }));
  });

  /* Offset of this frame's viewport within the top viewport (nested frames summed). */
  const offset = () => {
    let x = 0, y = 0;
    for (let w = win; w !== w.top; w = w.parent) {
      const fe = w.frameElement;
      if (!fe) break;
      const r = fe.getBoundingClientRect();
      x += r.left + fe.clientLeft; y += r.top + fe.clientTop;
    }
    return { x, y };
  };
  const at = (x, y) => { const o = offset(); return { x: x + o.x, y: y + o.y }; };

  return {
    name: 'trusted',
    trusted: true,
    move: (x, y) => call('mouse', { type: 'mouseMoved', ...at(x, y) }),
    down: (x, y) => call('mouse', { type: 'mousePressed', ...at(x, y), button: 'left', clickCount: 1 }),
    up: (x, y) => call('mouse', { type: 'mouseReleased', ...at(x, y), button: 'left', clickCount: 1 }),
    async click(x, y) { await this.move(x, y); await this.down(x, y); await this.up(x, y); },
    async contextClick(x, y) {
      await this.move(x, y);
      await call('mouse', { type: 'mousePressed', ...at(x, y), button: 'right', clickCount: 1 });
      await call('mouse', { type: 'mouseReleased', ...at(x, y), button: 'right', clickCount: 1 });
    },
    keyDown: key => call('key', { type: 'keyDown', key }),
    keyUp: key => call('key', { type: 'keyUp', key }),
    type: text => call('type', { text }),

    /** { role, name, description, properties: { disabled, focusable, checked, expanded, … }, ignored } */
    async ax(el) {
      top.__forgoAxTarget = el;
      try { return await call('ax'); } finally { top.__forgoAxTarget = null; }
    },

    reset: () => call('reset'),
  };
}
