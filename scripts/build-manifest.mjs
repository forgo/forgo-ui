#!/usr/bin/env node
/**
 * build-manifest — custom-elements.json from the components' JSDoc headers,
 * validated against the code so the docs can't drift.
 *
 * Each element documents itself in a header block with the standard web
 * component tags (the ones the Custom Elements Manifest analyzer, IDEs and
 * Storybook read — no dependency on any of them):
 *
 *   /**
 *    * <free text: summary on the first paragraph, then usage / notes>
 *    *
 *    * @tag forgo-badge
 *    * @summary A small status / count label.        (optional; else 1st paragraph)
 *    * @attr {'soft'|'solid'|'outline'} [variant=soft] - Fill style.
 *    * @attr {boolean} dot - Status dot only.
 *    * @prop {string} value - The current value.
 *    * @method show() - Open it.
 *    * @event change - The value was committed.
 *    * @command --dismiss - Hide it.                  (from a button's commandfor; popups get theirs from popupApi)
 *    * @slot - Default: the label text.                (default slot)
 *    * @slot left - Leading icon.
 *    * @csspart badge - The pill.
 *    * @cssprop --forgo-badge-bg - Background.          (optional: CSS vars are
 *    *                                                   derived from the code)
 *    * @cssstate slot-left - …                          (optional)
 *    *\/
 *
 * Checks (fail the build):
 *   - every define()d element has a header with its @tag
 *   - every <slot> / part="…" in the file is documented (@slot / @csspart), and
 *     nothing documented is missing from the code (`@internal-slot name` for
 *     slots that aren't author-facing)
 *   - every observedAttributes entry is an @attr (aria-* excepted)
 *   - every event the file dispatches is an @event (forgo-* internal events excepted; `@internal-event name`
 *     for one a shared helper has and this element never sends)
 *   - every command an element accepts is a @command, and the other way round
 *   - every @cssprop exists in the code
 *   - attribute names (a component owns its names, so it must not borrow HTML's):
 *       · no HTML global attribute name (title, hidden, popover…) unless it is
 *         forwarded with its native meaning, documented "- Native: …"
 *       · never data-* (the page author's namespace)
 *       · a component that wraps a native control says so (`@wraps input`);
 *         every documented attribute that also exists on that control must
 *         state which it is: "Native: …" (forwarded, same meaning) or
 *         "… (not the native <name>)" (ours, deliberately different)
 *       · "Native:" only on a global or an attribute of the wrapped control
 * CSS custom properties themselves are derived from the code (the file and the
 * family modules it imports), so that list can never go stale. Their `default` is what
 * each falls back to: another variable, a value, or the attribute that decides it.
 *
 * `node scripts/build-manifest.mjs [--check]` — zero dependencies.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'custom-elements.json');
const { parseVars, RESERVED, PUBLISHED } = await import(pathToFileURL(path.join(ROOT, 'scripts', 'lint-tokens.mjs')).href);
const { attributeProblems } = await import(pathToFileURL(path.join(ROOT, 'scripts', 'attribute-rules.mjs')).href);

const rel = p => path.relative(ROOT, p).split(path.sep).join('/');

const kinds = await import(pathToFileURL(path.join(ROOT, 'src', 'shared', 'kinds.js')).href);
/* the two buttons own the names every other framed button borrows (shared/kinds.js) */
const read = p => (/components[\\/](icon-)?button[\\/]/.test(p)
  ? fs.readFileSync(p, 'utf8').replace(/\$\{(button|iconButton)\.(\w+)\}/g, (all, kind, prop) => kinds[kind][prop] ?? all).replace('${buttonText}', kinds.buttonText).replace(/\$\{scaled\('([^']*)'\)\}/, (all, size) => kinds.scaled(size))
  : fs.readFileSync(p, 'utf8'));
function walk(dir) {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...walk(p));
    else if (e.name.endsWith('.js')) out.push(p);
  }
  return out.sort();
}
const uniq = a => [...new Set(a)];
const blank = s => s.replace(/\/\*[\s\S]*?\*\//g, c => c.replace(/[^\n]/g, ' '));

/* ── facts from code ─────────────────────────────────────────────────── */

function relativeImports(file, text) {
  return [...text.matchAll(/^import\s+(?:[^'"]*from\s+)?['"](\.[^'"]+)['"]/gm)].map(m => path.resolve(path.dirname(file), m[1]));
}

function constArrays(text) {
  const out = {};
  for (const m of text.matchAll(/(?:export\s+)?const\s+(\w+)\s*=\s*\[([^\]]*)\]/g)) out[m[1]] = m[2];
  return out;
}

function tagsOf(text) {
  const consts = Object.fromEntries([...text.matchAll(/const\s+(\w+)\s*=\s*'(forgo-[a-z0-9-]+)'/g)].map(m => [m[1], m[2]]));
  return [...text.matchAll(/customElements\.define\(\s*(?:'(forgo-[a-z0-9-]+)'|(\w+))\s*,\s*(?:class\s+(\w+)|(\w+))/g)]
    .map(m => ({ tag: m[1] || consts[m[2]], cls: m[3] || m[4] })).filter(t => t.tag);
}

/* modules a component shares with its family (tabs-base, color-panel, menu-panel…):
   relative imports that define no element of their own */
function familyModules(file, text, seen = new Set([file])) {
  const out = [];
  for (const p of relativeImports(file, text)) {
    if (seen.has(p) || !fs.existsSync(p) || /[\\/](base|form-control|registry)\.js$/.test(p)) continue;
    if (!/src[\\/](components|shared[\\/](menu-panel|tip|calendar-panel|spinner)\.js)/.test(p)) continue;
    seen.add(p);
    const t = read(p);
    if (tagsOf(blank(t)).length) continue;
    out.push(p, ...familyModules(p, t, seen));
  }
  return out;
}

export function codeFacts(file) {
  const own = read(file);
  const fam = familyModules(file, own);
  const text = [own, ...fam.map(read)].join('\n');
  const code = blank(text);
  const slots = uniq([
    ...[...code.matchAll(/<slot(?:\s+name=\\?["']([a-z0-9-]+)\\?["'])?[\s>]/g)].map(m => m[1] || ''),
    ...(/createElement\(\s*'slot'\s*\)/.test(code) ? [''] : []),
  ]);
  const parts = uniq([
    ...[...code.matchAll(/part=\\?["']([a-z0-9 -]+)\\?["']/g)],
    ...[...code.matchAll(/setAttribute\(\s*'part'\s*,\s*'([a-z0-9 -]+)'\s*\)/g)],
  ].flatMap(m => m[1].split(/\s+/)).filter(Boolean));
  /* every form control shows its error (components/form-control.js, shared/field-error.js); a button has none to show */
  if (/\bFormControl\b|DateField/.test(own) && !/[\\/]button[\\/]/.test(file)) parts.push('error');
  /* observedAttributes, resolving spreads of local or imported const arrays */
  const arrays = constArrays(code);
  for (const imp of relativeImports(file, text)) if (fs.existsSync(imp)) Object.assign(arrays, { ...constArrays(blank(read(imp))), ...arrays });
  const obs = [];
  for (const m of code.matchAll(/observedAttributes\s*=\s*([A-Z][A-Z0-9_]+)\s*;/g)) if (arrays[m[1]]) obs.push(...[...arrays[m[1]].matchAll(/'([a-z0-9-]+)'/g)].map(x => x[1]));
  for (const m of code.matchAll(/observedAttributes(?:\s*=|\(\)\s*\{\s*return)\s*(\[[\s\S]*?\])\s*;?/g)) {
    const expand = src => {
      obs.push(...[...src.matchAll(/'([a-z0-9-]+)'/g)].map(x => x[1]));
      for (const id of src.matchAll(/(?:\.\.\.)?\b([A-Z][A-Z0-9_]+)\b/g)) if (arrays[id[1]]) expand(arrays[id[1]]);
    };
    expand(m[1]);
  }
  const events = uniq([...code.matchAll(/new\s+(?:Custom)?Event\(\s*'([a-z0-9-]+)'/g)].map(m => m[1]))
    .filter(e => !e.startsWith('forgo-') && e !== 'click');   // internal signals; re-dispatched clicks
  return { text: own, code, tags: tagsOf(blank(own)), slots, parts, observed: uniq(obs), events };
}

/* tier-3 variables used by a file and the family modules it imports */
function cssVarsFor(file, seen = new Set()) {
  if (seen.has(file) || !fs.existsSync(file)) return [];
  seen.add(file);
  const text = read(file);
  const own = parseVars(blank(text)).map(v => v.name);
  const fam = relativeImports(file, text)
    .filter(p => /src[\\/](components|shared[\\/](menu-panel|tip|calendar-panel|spinner)\.js)/.test(p) && !/[\\/](base|form-control|registry)\.js$/.test(p))
    .filter(p => !tagsOf(blank(read(p))).length)            // family modules, not other elements
    .flatMap(p => cssVarsFor(p, seen));
  return uniq([...own, ...fam]);
}

/* what a variable falls back to, in a reader's words: another variable, a value, or what decides it */
const KIND = { boxRadius: 'radius', bgChosen: 'bg-selected' };
const LOOK = { hover: '-hover', active: '-active', soft: '-soft', line: '-border', on: '-fg', text: '-text', rest: '' };
const SHARED = {
  ring: '--forgo-ring', ringDanger: '--forgo-ring-danger', popupShadow: '--forgo-popup-shadow', hoverBg: '--forgo-hover-bg',
  borderHover: '--forgo-border-hover', radiusBox: '--forgo-radius-box', overlay: '--forgo-overlay-bg', 'tip.bg': '--forgo-tip-bg', 'tip.fg': '--forgo-tip-fg',
};
/* shared/shape.js, as the sizes they are at the default density */
const sizes = css => css.replace(/\$\{(?:panelPad\()?space\((\d+)\)(?:, '[^']*')?\)?\}/g, '$1px').replace(/var\(--forgo-space-\d, (\d+px)\)/g, (all, px) => (css === all ? all : px));
function inWords(raw) {
  const css = sizes(raw);
  const [, expr] = /^\$\{([^}]*)\}$/.exec(css) || [];
  const [, tinted] = /^\$\{tint\('(\w+)'/.exec(css) || [];
  if (/^\$\{knob\(/.test(css)) return 'white, or black on a very light accent';
  /* field.borderWidth → --forgo-field-border-width: a kind, which has fallbacks of its own (shared/kinds.js) */
  const [, kind, prop] = /\$\{(field|panel|popup|row|mark|track|button)\.(\w+)\}/.exec(css) || [];
  if (kind) return prop === 'radius' && kind === 'popup' ? '--forgo-radius-panel' : `--forgo-${kind}-${KIND[prop] ?? prop.replace(/[A-Z]/g, c => `-${c.toLowerCase()}`)}`;
  if (tinted) return `a tint of --forgo-${tinted}`;
  if (expr) {
    const [, fn, name] = /^(\w+)\('(\w+)'\)$/.exec(expr) || [];
    if (fn in LOOK) return `--forgo-${name}${LOOK[fn]}`;
    const shadow = /^shadow\.(\w+)$/.exec(expr);
    return shadow ? `--forgo-shadow-${shadow[1]}` : SHARED[expr] || (/^own\./.test(expr) ? 'intent' : '');
  }
  const [, name] = /^var\(\s*(--[\w-]+)/.exec(css) || [];
  if (!name) return css.length <= 70 && !css.includes('$') ? css : '';
  if (name.startsWith('--forgo-')) return name;
  return /^--_(size|badge|seg)-/.test(name) ? 'size' : /^--_v-/.test(name) ? 'variant and intent' : /^--_(i|accent)\b/.test(name) ? 'intent' : '';
}

/** name → what it falls back to, following a private alias (--_x: var(--forgo-tag-x)) to where it is used */
function fallbacksFor(files) {
  const code = files.map(f => blank(read(f))).join('\n');
  const uses = [...parseVars(code), ...parseVars(code.replaceAll('--forgo-', '--other-').replaceAll('--_', '--forgo-private-')
    .replace(/--forgo-private-[\w-]+/g, n => n.toLowerCase())).map(v => ({ ...v, name: v.name.replace('--forgo-private-', '--_'), fallback: v.fallback?.replaceAll('--forgo-private-', '--_').replaceAll('--other-', '--forgo-') }))];
  const alias = new Map([...code.matchAll(/(--_[\w-]+)\s*:\s*var\((--forgo-[\w-]+)\)/g)].map(m => [m[2], m[1]]));
  const of = name => uses.find(u => u.name === name && u.fallback)?.fallback;
  return name => { const css = of(name) || of(alias.get(name)); return css ? inWords(css) : ''; };
}
const familyFiles = (file, seen = new Set()) => {
  if (seen.has(file) || !fs.existsSync(file)) return seen;
  seen.add(file);
  for (const p of relativeImports(file, read(file))) {
    if (/src[\\/](components|shared[\\/](menu-panel|tip|calendar-panel|spinner)\.js)/.test(p) && !/[\\/](base|form-control|registry)\.js$/.test(p) && !tagsOf(blank(read(p))).length) familyFiles(p, seen);
  }
  return seen;
};

/* ── docs from JSDoc headers ─────────────────────────────────────────── */

const splitDesc = s => { const m = /^\s*-\s*([\s\S]*)$/.exec(s); return (m ? m[1] : s).trim(); };

function parseBlock(raw) {
  const lines = raw.split('\n').map(l => l.replace(/^\s*\/?\*+\/?\s?/, '').replace(/\s*\*\/\s*$/, ''));
  const doc = { free: [], tags: [] };
  for (const line of lines) {
    if (/^@[\w-]+/.test(line.trim())) doc.tags.push(line.trim());
    else if (doc.tags.length) doc.tags[doc.tags.length - 1] += line.trim() ? ' ' + line.trim() : '';
    else doc.free.push(line);
  }
  const out = { tag: '', wraps: '', summary: '', description: '', attributes: [], members: [], events: [], slots: [], cssParts: [], cssProperties: [], cssStates: [], commands: [], internalSlots: [], internalEvents: [] };
  const free = doc.free.join('\n').trim();
  const [first, ...rest] = free.split(/\n\s*\n/);
  out.summary = (first || '').replace(/\s+/g, ' ').trim();
  out.description = rest.join('\n\n').trim();
  for (const t of doc.tags) {
    const [, name, body] = /^@([\w-]+)\s*([\s\S]*)$/.exec(t);
    const typed = /^\{([^}]*)\}\s*([\s\S]*)$/.exec(body);
    const type = typed ? typed[1].trim() : '';
    const after = typed ? typed[2] : body;
    const nm = /^(\[[^\]]+\]|[^\s]+)\s*([\s\S]*)$/.exec(after.trim()) || ['', '', ''];
    let id = nm[1], dflt;
    const opt = /^\[([^=\]]+)(?:=([^\]]*))?\]$/.exec(id);
    if (opt) { id = opt[1]; dflt = opt[2]; }
    const description = splitDesc(nm[2] || '');
    switch (name) {
      case 'tag': case 'tagname': out.tag = id; break;
      case 'wraps': out.wraps = id; break;
      case 'summary': out.summary = body.trim(); break;
      case 'attr': case 'attribute':
        out.attributes.push({ name: id, ...(type && { type: { text: type } }), ...(dflt !== undefined && { default: dflt }), description }); break;
      case 'prop': case 'property':
        out.members.push({ kind: 'field', name: id, ...(type && { type: { text: type } }), description }); break;
      case 'method':
        out.members.push({ kind: 'method', name: id.replace(/\(.*$/, ''), signature: id, description }); break;
      case 'event': case 'fires':
        out.events.push({ name: id, ...(type && { type: { text: type } }), description }); break;
      case 'slot': {
        /* "@slot - desc" is the default slot */
        const isDefault = !after.trim() || after.trim().startsWith('-');
        out.slots.push(isDefault ? { name: '', description: splitDesc(after) } : { name: id, description }); break;
      }
      case 'internal-slot': out.internalSlots.push(id); break;
      case 'internal-event': out.internalEvents.push(id); break;
      case 'command': out.commands.push({ name: id, description }); break;
      case 'csspart': out.cssParts.push({ name: id, description }); break;
      case 'cssprop': case 'cssproperty': out.cssProperties.push({ name: id, ...(dflt !== undefined && { default: dflt }), description }); break;
      case 'cssstate': out.cssStates.push({ name: id, description }); break;
      default: break;
    }
  }
  return out;
}

function docBlocks(text) {
  return [...text.matchAll(/\/\*\*[\s\S]*?\*\//g)].map(m => m[0]).filter(b => /@tag(name)?\s/.test(b)).map(parseBlock);
}

/* ── build + validate ────────────────────────────────────────────────── */

export function buildManifest() {
  const problems = [];
  const modules = [];
  for (const file of walk(path.join(ROOT, 'src', 'components'))) {
    const facts = codeFacts(file);
    if (!facts.tags.length) continue;
    const docs = docBlocks(facts.text);
    const where = rel(file);
    /* its theming surface: tier-3 names — not tier-1/2, not another component's published geometry */
    const vars = cssVarsFor(file)
      .filter(v => !PUBLISHED.some(re => re.test(v)))
      .filter(v => !RESERVED.has(v.slice(8).split('-')[0]) || facts.tags.some(t => v.startsWith(`--${t.tag}-`)));
    const fallback = fallbacksFor([...familyFiles(file)]);
    const declarations = [];
    for (const { tag, cls } of facts.tags) {
      const d = docs.find(x => x.tag === tag);
      if (!d) { problems.push(`${where}: <${tag}> has no JSDoc header with @tag ${tag}`); continue; }
      const short = tag.slice('forgo-'.length);
      /* a variable belongs to the element with the longest matching tag prefix in this file */
      const mine = vars.filter(v => {
        const owners = facts.tags.filter(t => v.startsWith(`--${t.tag}-`)).sort((a, b) => b.tag.length - a.tag.length);
        return owners.length ? owners[0].tag === tag : facts.tags[0].tag === tag;
      });
      for (const p of d.cssProperties) if (!mine.includes(p.name)) problems.push(`${where}: <${tag}> @cssprop ${p.name} is not used by the code`);
      for (const msg of attributeProblems(d)) problems.push(`${where}: <${tag}> ${msg}`);
      /* what a button's commandfor can ask: popups share three (shared/popup.js), others say their own */
      const commands = new RegExp(`popupApi\\(${cls}\\b`).test(facts.text)
        ? [['--show', 'Open.'], ['--hide', 'Close.'], ['--toggle', 'Open or close.']].map(([name, description]) => ({ name, description })) : d.commands;
      const described = Object.fromEntries(d.cssProperties.map(p => [p.name, p]));
      declarations.push({
        kind: 'class', name: cls, tagName: tag, customElement: true,
        summary: d.summary, ...(d.description && { description: d.description }),
        attributes: d.attributes, members: d.members, events: d.events, slots: d.slots, cssParts: d.cssParts,
        cssProperties: mine.sort().map(name => {
          const dflt = fallback(name);
          return { name, ...(dflt && { default: dflt }), description: '', ...described[name] };
        }),
        cssStates: d.cssStates,
        ...(commands.length && { commands }),
        _internal: d.internalSlots, _internalEvents: d.internalEvents, _short: short,
      });
    }
    /* file-level cross-checks: the union of this file's elements vs the code */
    const union = key => declarations.flatMap(d => d[key]);
    const docSlots = union('slots').map(s => s.name), internal = union('_internal');
    for (const s of facts.slots) if (!docSlots.includes(s) && !internal.includes(s)) problems.push(`${where}: slot "${s || '(default)'}" is not documented (@slot${s ? ' ' + s : ''})`);
    for (const s of docSlots) if (!facts.slots.includes(s)) problems.push(`${where}: @slot "${s || '(default)'}" doesn't exist in the code`);
    const docParts = union('cssParts').map(p => p.name);
    for (const p of facts.parts) if (!docParts.includes(p)) problems.push(`${where}: part "${p}" is not documented (@csspart ${p})`);
    for (const p of docParts) if (!facts.parts.includes(p)) problems.push(`${where}: @csspart "${p}" doesn't exist in the code`);
    const docAttrs = union('attributes').map(a => a.name);
    for (const a of facts.observed) if (!a.startsWith('aria-') && !docAttrs.includes(a)) problems.push(`${where}: observed attribute "${a}" is not documented (@attr)`);
    const docCommands = docs.flatMap(d => d.commands).map(c => c.name);
    const codeCommands = [...facts.code.matchAll(/acceptCommands\(this, \{([^\n]*)\}\)/g)].flatMap(m => [...m[1].matchAll(/'(--[\w-]+)'/g)].map(x => x[1]));
    for (const c of codeCommands) if (!docCommands.includes(c)) problems.push(`${where}: accepts "${c}" but has no @command ${c}`);
    for (const c of docCommands) if (!codeCommands.includes(c)) problems.push(`${where}: @command "${c}" isn't accepted by the code`);
    const docEvents = union('events').map(e => e.name);
    for (const e of facts.events) if (!docEvents.includes(e) && !union('_internalEvents').includes(e)) problems.push(`${where}: dispatches "${e}" but has no @event ${e}`);

    for (const d of declarations) { delete d._internal; delete d._internalEvents; delete d._short; }
    modules.push({
      kind: 'javascript-module', path: where, declarations,
      exports: declarations.map(d => ({ kind: 'custom-element-definition', name: d.tagName, declaration: { name: d.name, module: where } })),
    });
  }
  return { manifest: { schemaVersion: '2.1.0', readme: '', modules }, problems };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { manifest, problems } = buildManifest();
  const json = JSON.stringify(manifest, null, 2) + '\n';
  const check = process.argv.includes('--check');
  if (check && (!fs.existsSync(OUT) || read(OUT) !== json)) problems.push('custom-elements.json is stale — run `npm run manifest`');
  if (!check) fs.writeFileSync(OUT, json);
  const count = manifest.modules.reduce((n, m) => n + m.declarations.length, 0);
  if (problems.length) {
    console.error(`build-manifest: FAIL (${problems.length})`);
    for (const p of problems.slice(0, process.argv.includes('--all') ? Infinity : 80)) console.error('  ' + p);
    process.exit(1);
  }
  console.log(`build-manifest: ${check ? 'OK' : 'wrote custom-elements.json'} (${count} elements)`);
}
