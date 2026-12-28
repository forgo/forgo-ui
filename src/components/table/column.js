/**
 * What one column of a <forgo-table> holds and accepts. It draws nothing: it's a description, for
 * the table around it.
 *
 *   <forgo-table edit="cell" filterable>
 *     <forgo-column key="bread" label="Bread" required></forgo-column>
 *     <forgo-column key="shelf" type="choice"><option>Window</option><option>Counter</option></forgo-column>
 *     <forgo-column key="price" type="currency" currency="EUR" min="0" total="sum"></forgo-column>
 *   </forgo-table>
 *
 * The type decides the rest: how a value reads, where it stands, how it sorts, which filter it gets and
 * which field changes it. What you say here holds however a value comes in: typed, pasted or
 * filled down. From code, `table.columns` takes the same names ({ key, type, min, invalidMessage… }).
 *
 * Around your own <table>, a column belongs to the heading its `label` names, else to the one in its
 * place. Headings nobody describes are read from their cells.
 *
 * A field of your own for changing a value goes inside, and is used as it is:
 *   <forgo-column key="stars" type="number"><my-stars></my-stars></forgo-column>
 *
 * @tag forgo-column
 * @attr {string} key - The field of a row from code that it shows. Also its name in events, filters and what's remembered.
 * @attr {string} label - Its heading. Around a table of yours: the heading it describes.
 * @attr {'text'|'number'|'currency'|'percent'|'date'|'datetime'|'time'|'choice'|'choices'|'boolean'|string} type - What it holds; without one it's worked out from the values. Any other word is a type of your own (ForgoTable.defineType).
 * @attr {string} currency - Which money, for type="currency": "EUR".
 * @attr {number} decimals - How many decimals to show.
 * @attr {'short'|'medium'|'long'|'full'} format - How long a date or time is written. (From code also Intl options, or a function of value and row.)
 * @attr {boolean} required - It can't be left empty.
 * @attr {string} min - The least it can be: a number, or a date as 2026-03-10.
 * @attr {string} max - The most it can be.
 * @attr {string} step - Only multiples of this.
 * @attr {string} pattern - A regular expression text has to match.
 * @attr {number} maxlength - The most characters.
 * @attr {boolean} multiline - Text of several lines.
 * @attr {string} values - The options of a choice, as a comma list (when there are no <option> children).
 * @attr {boolean} readonly - Can't be changed, in a table where others can.
 * @attr {string} invalid-message - What to say when a value isn't accepted, instead of the field's own words.
 * @attr {'contains'|'values'|'range'|'none'} filter - The filter its heading gets: a word in it, a list of its values, from and to, or none. Otherwise the type decides.
 * @attr {boolean} no-sort - Its heading doesn't sort.
 * @attr {string} width - Any CSS length, or a number of pixels.
 * @attr {'start'|'center'|'end'} align - Where its values stand. Otherwise the type decides.
 * @attr {boolean} one-line - Its text stays on one line, and the column as wide as it: for addresses, codes and names. (For all of them: one-line on the table.)
 * @attr {boolean} hide-first - The first to go where there's no room (narrow="hide").
 * @attr {string} total - Under it: "sum", "average", "count", or text of yours.
 * @slot - The <option>s of a choice, or a field of your own.
 * @slot filter - A field of your own for its filter.
 */
import { ForgoBase, css } from '../base.js';
import { splitList } from '../../shared/options.js';

const styles = css`:host { display: none !important; }`;
const TEXT = ['key', 'label', 'type', 'currency', 'format', 'min', 'max', 'step', 'pattern', 'invalid-message', 'filter', 'width', 'align', 'total'], NUMBER = ['decimals', 'maxlength'], YES = ['required', 'multiline', 'readonly', 'no-sort', 'hide-first', 'one-line'];
const camel = s => s.replace(/-(\w)/g, (_, c) => c.toUpperCase());

export class ForgoColumn extends ForgoBase {
  static observedAttributes = [...TEXT, ...NUMBER, ...YES, 'values'];

  constructor() {
    super();
    this.createShadow(styles).innerHTML = '<slot></slot><slot name="filter"></slot>';
    this._watch = new MutationObserver(() => this._tell());
  }

  connectedCallback() { this._watch.observe(this, { childList: true, subtree: true, characterData: true, attributes: true }); this._tell(); }
  disconnectedCallback() { this._watch.disconnect(); this._of?.redefine?.(); this._of = null; }
  attributeChangedCallback() { if (this.isConnected) this._tell(); }
  _tell() { this._of = this.closest('forgo-table'); this._of?.redefine?.(); }

  /** The same as you'd write it in table.columns. */
  describe() {
    const out = {}, get = a => this.getAttribute(a);
    for (const a of TEXT) if (this.hasAttribute(a)) out[camel(a)] = get(a);
    for (const a of NUMBER) if (Number.isFinite(parseFloat(get(a)))) out[a] = parseFloat(get(a));
    for (const a of YES) if (this.hasAttribute(a)) out[camel(a)] = true;
    const options = [...this.querySelectorAll(':scope > option')], [field] = [...this.children].filter(n => n.localName !== 'option' && n.slot !== 'filter');
    if (options.length) out.options = options.map(o => ({ value: o.value, label: o.label || o.value })); else if (get('values')) out.options = splitList(get('values'));
    if (field) out.field = field;
    const found = this.querySelector(':scope > [slot="filter"]');
    if (found) out.filterField = found;
    return out;
  }
}

customElements.define('forgo-column', ForgoColumn);
