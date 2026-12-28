/**
 * panels.js — what forgo-table's two popups hold (table family only): a column's filter, and the list
 * of columns. Each builds its content into `box` and tells what was chosen through a callback. Their fields
 * are the ones a cell gets too (shared/fields.js).
 *
 *   filterContent(box, { col, kind, options, filter, onChange(filter | null) })
 *       kind 'values': a box for each value, with a search when there are many
 *            'range': from and to          'contains': a word in it
 *   columnContent(box, { columns: [{ i, label, shown }], movable, onShow(i, on), onMove(i, by), onReset() })
 */
import { renderIcon } from '../icon/registry.js';
import { fieldFor } from '../../shared/fields.js';
import { foldText } from '../../shared/cell-values.js';

const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const text = s => Object.assign(document.createElement('span'), { textContent: s });
const button = (label, run) => { const b = el('button', { type: 'button', className: 'btn' }, text(label)); b.addEventListener('click', run); return b; };

export function filterContent(box, { col, kind, options = [], filter, onChange }) {
  const clear = button('Clear', () => { draw(null); onChange(null); first?.focus(); });
  let first = null;
  const word = (label, value, on, own) => { const f = fieldFor('text', { label, own }); f.el.setAttribute('placeholder', `${label}…`); f.value = value ?? ''; f.el.addEventListener('input', () => on(f.value)); return f; };
  function draw(now) {
    const body = el('div', { className: 'choices' }), own = col.filterField?.cloneNode(true);
    own?.removeAttribute('slot');
    if (kind === 'values') {
      const chosen = new Set(now?.values ?? []), rows = options.map(({ value, label = value, count }) => {
        const f = fieldFor('boolean', { label: label || '(empty)' });
        f.value = chosen.has(value);
        f.el.addEventListener('change', () => { if (f.value) chosen.add(value); else chosen.delete(value); clear.hidden = !chosen.size; onChange(chosen.size ? { values: [...chosen] } : null); });
        const row = el('div', { className: 'choice' }, f.el, text(label || '(empty)'), ...(count == null ? [] : [el('span', { className: 'count', textContent: String(count) })]));
        row.addEventListener('click', e => { if (!f.el.contains(e.target)) f.el.click(); });
        return { row, name: foldText(label), f };
      });
      first = rows[0]?.f;
      if (rows.length > 8) { const find = first = word('Find', '', q => { const t = foldText(q).trim(); for (const r of rows) r.row.hidden = !r.name.includes(t); }); box.replaceChildren(find.el, body, clear); } else box.replaceChildren(body, clear);
      body.append(...rows.map(r => r.row));
    } else if (kind === 'contains') {
      first = word('Contains', now?.contains, v => { clear.hidden = !v; onChange(v.trim() ? { contains: v } : null); }, own);
      box.replaceChildren(first.el, clear);
    } else {
      /* a filter may ask for what no cell could hold: only the kind of field is the column's, not its rules */
      const { is } = col, ends = ['from', 'to'].map((end, i) => { const f = fieldFor(is.field, { label: i ? 'To' : 'From', own: i && own ? own.cloneNode(true) : own }); f.value = now?.[end] == null ? '' : is.field === 'number' ? is.toField(now[end]) : now[end]; return f; });
      const told = () => { const [from, to] = ends.map(f => (f.error ? '' : f.value)), v = t => (is.field === 'number' ? is.fromField(t) : t); clear.hidden = !from && !to; onChange(from || to ? { ...(from && { from: v(from) }), ...(to && { to: v(to) }) } : null); };
      for (const f of ends) for (const type of ['input', 'change']) f.el.addEventListener(type, told);
      [first] = ends;
      box.replaceChildren(...ends.map((f, i) => el('div', { className: 'end' }, el('span', { textContent: i ? 'To' : 'From', ariaHidden: 'true' }), f.el)), clear);
    }
    clear.hidden = !now;
  }
  draw(filter);
}

export function columnContent(box, { columns, movable, onShow, onMove, onReset }) {
  const body = el('div', { className: 'choices' });
  body.append(...columns.map(({ i, label, shown }, at) => {
    const f = fieldFor('boolean', { label }), name = el('div', { className: 'grow' }, f.el, text(label)), row = el('div', { className: 'choice' }, name);
    f.value = shown;
    f.el.disabled = shown && columns.filter(c => c.shown).length === 1;
    f.el.addEventListener('change', () => onShow(i, f.value));
    name.addEventListener('click', e => { if (!f.el.contains(e.target)) f.el.click(); });
    row.dataset.column = i;
    if (movable) for (const [by, icon, word] of [[-1, 'chevron-down', 'earlier'], [1, 'chevron-down', 'later']]) {
      const b = el('button', { type: 'button', className: `icon ${by < 0 ? 'up' : 'down'}` });
      b.innerHTML = renderIcon(icon); // tenet-ok: registry SVG
      b.setAttribute('aria-label', `Move ${label} ${word}`);
      if (at + by < 0 || at + by >= columns.length) b.setAttribute('aria-disabled', 'true');
      b.addEventListener('click', () => { if (b.getAttribute('aria-disabled') !== 'true') onMove(i, by); });
      row.append(b);
    }
    return row;
  }));
  box.replaceChildren(body, button('Reset', onReset));
}
