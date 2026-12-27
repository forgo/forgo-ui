/**
 * fields.js — a starting point: introduces this library's form fields to whatever asks for one (a
 * table's cells and filters). src/index.js includes it. Someone who loads single components adds one
 * line for this file, after the one for the table.
 *
 * Set up for tight places: a number without − and + (the arrow keys still step), a list as wide as its options.
 *
 * Nothing is loaded until a field of its kind is needed. Without this file the browser's own fields are
 * used. Use another for any kind, for the whole page: useFields({ date: 'my-date' }) from shared/fields.js.
 *
 * Only a starting point may name several components. A component never does (CLAUDE.md, tenet 3).
 */
import { useFields } from './shared/fields.js';

export const FIELDS = {
  text: { tag: 'forgo-input', load: () => import('./components/input/input.js') },
  longtext: { tag: 'forgo-textarea', load: () => import('./components/textarea/textarea.js') },
  number: { tag: 'forgo-number-field', load: () => import('./components/number-field/number-field.js'), attrs: { 'no-buttons': '' } },
  date: { tag: 'forgo-date-picker', load: () => import('./components/date-picker/date-picker.js') },
  datetime: { tag: 'forgo-datetime-picker', load: () => import('./components/date-picker/datetime-picker.js'), attrs: { 'time-zone': 'none' } },
  time: { tag: 'forgo-time-picker', load: () => import('./components/date-picker/time-picker.js') },
  choice: { tag: 'forgo-select', load: () => import('./components/select/select.js'), attrs: { 'popup-width': 'content' } },
  choices: { tag: 'forgo-multiselect', load: () => import('./components/multiselect/multiselect.js'), attrs: { 'popup-width': 'content' } },
  boolean: { tag: 'forgo-checkbox', load: () => import('./components/checkbox/checkbox.js') },
};
useFields(FIELDS);

export { useFields } from './shared/fields.js';
