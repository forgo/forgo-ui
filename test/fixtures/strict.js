/* Puts every element in a page that allows no inline style or script and no eval, opens what opens, and
   says what the browser refused. The page around reads window.refused. */
const refused = [];
document.addEventListener('securitypolicyviolation', e => refused.push(`${e.effectiveDirective} ${e.blockedURI} ${(e.sourceFile || '').replace(/^.*\/src\//, '')}:${e.lineNumber}`));
addEventListener('error', e => refused.push(e.message));

const { modules } = await (await fetch('/custom-elements.json')).json();
const { ForgoToast } = await import('/src/index.js');
for (const { tagName } of modules.flatMap(m => m.declarations ?? []).filter(d => d.tagName)) {
  const el = document.createElement(tagName);
  for (const [name, value] of [['label', 'A'], ['heading', 'A'], ['name', 'a'], ['icon', 'check'], ['shortcut', 'none']]) el.setAttribute(name, value);
  el.append(Object.assign(document.createElement('button'), { textContent: 'A' }), new Option('One', '1'), new Option('Two', '2'));
  document.body.append(el);
  await new Promise(requestAnimationFrame);
  if (typeof el.show === 'function') { el.show(); await new Promise(requestAnimationFrame); el.hide?.(); }
  el.remove();
}
ForgoToast.ok('A');
await new Promise(done => setTimeout(done, 100));
window.refused = [...new Set(refused)];
