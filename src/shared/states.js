/**
 * Custom states (`:state(name)` in CSS) on an ElementInternals.
 *
 *   setState(internals, 'open', true)
 *
 *   heldByKey(internals, button)     Space held on the button: :state(held)
 *
 * Guarded: CustomStateSet can be missing (older engines) or reject a name —
 * a styling hook must never throw from a component's update path.
 */
export function setState(internals, name, on) {
  try {
    if (on) internals.states.add(name);
    else internals.states.delete(name);
  } catch { /* unsupported: the component still works, unstyled */ }
}

/**
 * Space held on a control's button looks as the mouse held on it does. The browser marks only
 * the button itself then, not the host around it, as it does for a mouse: so the host has a
 * state for it, and look.js draws `:is(:active, :state(held))` as one. (Enter presses at once,
 * and has nothing to hold.)
 */
export function heldByKey(internals, button) {
  const held = on => () => setState(internals, 'held', on);
  button.addEventListener('keydown', e => { if (e.key === ' ' && !e.repeat && !button.disabled) held(true)(); });
  for (const type of ['keyup', 'blur']) button.addEventListener(type, held(false));
}

export function hasState(internals, name) {
  try { return internals.states.has(name); } catch { return false; }
}
