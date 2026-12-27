/**
 * panels.js — what forgo-table's two popups hold (table family only): a column's filter, and the list
 * of columns. Each builds its content into `box` and tells what was chosen through a callback.
 *
 *   filterContent(box, { kind, options, filter, onChange(filter | null) })
 *       kind 'values': a box for each value, with a search when there are many
 *            'number' | 'date': from and to          'contains': a word in it
 *   columnContent(box, { columns: [{ i, label, shown }], movable, onShow(i, on), onMove(i, by), onReset() })
 */
import { renderIcon } from '../icon/registry.js';
import { foldText } from '../../shared/cell-values.js';

const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const text = s => Object.assign(document.createElement('span'), { textContent: s });
const field = (label, props) => { const input = el('input', props); input.setAttribute('aria-label', label); return [el('div', { className: 'field' }, input), input]; };
const button = (label, run) => { const b = el('button', { type: 'button', className: 'btn' }, text(label)); b.addEventListener('click', run); return b; };

export function filterContent(box, { kind, options = [], filter, onChange }) {
  const clear = button('Clear', () => { draw(null); onChange(null); box.querySelector('input')?.focus(); });
  function draw(now) {
    const body = el('div', { className: 'choices' });
    if (kind === 'values') {
      const chosen = new Set(now?.values ?? []), rows = options.map(({ value, count }) => {
        const input = el('input', { type: 'checkbox', checked: chosen.has(value) });
        input.addEventListener('change', () => { if (input.checked) chosen.add(value); else chosen.delete(value); clear.hidden = !chosen.size; onChange(chosen.size ? { values: [...chosen] } : null); });
        return [foldText(value), el('label', { className: 'choice' }, input, text(value || '(empty)'), ...(count == null ? [] : [el('span', { className: 'count', textContent: String(count) })]))];
      });
      if (rows.length > 8) {
        const [wrap, find] = field('Find a value', { type: 'search', placeholder: 'Find…' });
        find.addEventListener('input', () => { const q = foldText(find.value).trim(); for (const [name, row] of rows) row.hidden = !name.includes(q); });
        box.replaceChildren(wrap, body, clear);
      } else box.replaceChildren(body, clear);
      body.append(...rows.map(([, row]) => row));
    } else if (kind === 'contains') {
      const [wrap, input] = field('Contains', { type: 'search', placeholder: 'Contains…', value: now?.contains ?? '' });
      input.addEventListener('input', () => { clear.hidden = !input.value; onChange(input.value.trim() ? { contains: input.value } : null); });
      box.replaceChildren(wrap, clear);
    } else {
      const type = kind === 'date' ? 'date' : 'number', ends = ['from', 'to'].map(end => field(end === 'from' ? 'From' : 'To', { type, value: now?.[end] ?? '', ...(type === 'number' ? { step: 'any' } : {}) }));
      const told = () => { const [from, to] = ends.map(([, i]) => i.value); clear.hidden = !from && !to; onChange(from || to ? { ...(from && { from: type === 'number' ? Number(from) : from }), ...(to && { to: type === 'number' ? Number(to) : to }) } : null); };
      for (const [, input] of ends) input.addEventListener('input', told);
      box.replaceChildren(...ends.map(([wrap], i) => el('div', { className: 'end' }, el('span', { textContent: i ? 'To' : 'From', ariaHidden: 'true' }), wrap)), clear);
    }
    clear.hidden = !now;
  }
  draw(filter);
}

export function columnContent(box, { columns, movable, onShow, onMove, onReset }) {
  const body = el('div', { className: 'choices' });
  body.append(...columns.map(({ i, label, shown }, at) => {
    const input = el('input', { type: 'checkbox', checked: shown, disabled: shown && columns.filter(c => c.shown).length === 1 });
    input.addEventListener('change', () => onShow(i, input.checked));
    const row = el('div', { className: 'choice' }, el('label', { className: 'grow' }, input, text(label)));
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
