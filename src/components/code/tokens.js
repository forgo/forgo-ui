/**
 * Token plumbing shared by the built-in highlighters (forgo-code family).
 *
 *   tokens → nodes:  toNodes([{ t: 'tag', v: '<div' }, …]) → [<span class="tok tok-tag">, Text…]
 *
 * A tokenizer returns [{ t: type, v: text }] whose v's concatenate back to the
 * input exactly (tested) — so highlighting never changes what's copied. Nodes
 * are built with textContent; no markup string is ever parsed.
 */
export function toNodes(tokens) {
  return tokens.map(({ t, v }) => {
    if (!t || t === 'text') return document.createTextNode(v);
    const span = document.createElement('span');
    span.className = `tok tok-${t}`;
    span.textContent = v;
    return span;
  });
}

/* merge neighbours of the same type (fewer nodes) */
export function merge(tokens) {
  const out = [];
  for (const tok of tokens) {
    if (!tok.v) continue;
    const last = out[out.length - 1];
    if (last && last.t === tok.t) last.v += tok.v; else out.push({ ...tok });
  }
  return out;
}
