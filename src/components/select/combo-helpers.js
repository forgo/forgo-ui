/**
 * Shared helpers for combo-style components (select, multiselect, tags, creatable).
 *
 * _comboReadOpts  -- read <option> children into { value, label } array
 * _comboMkPill    -- create a removable pill element
 * _comboChevron   -- create an <forgo-icon> chevron-down element
 */

/** Read <option> children from an element into a flat array */
export function _comboReadOpts(el) {
  const opts = [];
  for (const o of el.querySelectorAll('option'))
    opts.push({ value: o.value, label: o.textContent || o.value });
  return opts;
}

/** Create a removable pill element */
export function _comboMkPill(val, onRemove) {
  const pill = document.createElement('span');
  pill.className = 'forgo-combo-pill';
  pill.dataset.value = val;
  pill.appendChild(document.createTextNode(val));
  const x = document.createElement('span');
  x.className = 'forgo-combo-pill-x';
  x.textContent = '\u00d7';
  x.setAttribute('aria-label', 'Remove ' + val);
  x.onclick = e => { e.stopPropagation(); onRemove(val); };
  pill.appendChild(x);
  return pill;
}

/** Create a chevron-down icon element */
export function _comboChevron() {
  const el = document.createElement('forgo-icon');
  el.setAttribute('name', 'chevron-down');
  el.setAttribute('size', 'sm');
  el.className = 'forgo-combo-chevron';
  return el;
}
