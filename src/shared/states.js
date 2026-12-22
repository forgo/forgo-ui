/**
 * Custom states (`:state(name)` in CSS) on an ElementInternals.
 *
 *   setState(internals, 'open', true)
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

export function hasState(internals, name) {
  try { return internals.states.has(name); } catch { return false; }
}
