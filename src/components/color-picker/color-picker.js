/**
 * <forgo-color-picker> — an inline color picker that submits with its form.
 *
 * Usage:
 *   <forgo-color-picker name="accent" value="#6d9cff" aria-label="Accent color"></forgo-color-picker>
 *   <forgo-color-picker name="fill" value="#00aaff80" alpha eyedropper palette="#ef4444, #f59e0b, #22c55e, #3b82f6"></forgo-color-picker>
 *   <forgo-color-picker name="brand">
 *     <option value="#e11d48">Rose</option> <option value="#0ea5e9">Sky</option>
 *   </forgo-color-picker>
 *
 * Attributes: value (any CSS color; the default for form reset), name,
 *   alpha (opacity channel; value may carry alpha as #rrggbbaa), format
 *   (hex | rgb | hsl — which inputs show first), palette, eyedropper,
 *   disabled, aria-label (names the group)
 * Children: <option value="…">Label</option> — palette swatches
 * Properties: value ('#rrggbb' or '#rrggbbaa')
 * Events: input (while changing), change (committed)
 * Form: submits the hex value; form.reset() restores the value attribute.
 *
 * The UI is the color family's shared engine (color-panel.js); see it for
 * the keyboard model. The same panel opens from <forgo-color-swatch>.
 *
 * CSS custom properties: --forgo-color-picker-width / -area-h / -radius /
 *   -focus-ring
 * Parts: picker, area, hue, alpha, preview, inputs, format, palette, eyedropper
 */
import { ForgoBase, css, isDisabled } from '../base.js';
import { colorPanelStyles, ColorPanel } from './color-panel.js';
import { readPalette } from './palette.js';

const styles = css`
  :host { display: inline-block; }
`;

export class ForgoColorPicker extends ForgoBase {
  static formAssociated = true;
  static observedAttributes = ['value', 'alpha', 'palette', 'eyedropper', 'format', 'disabled'];

  constructor() {
    super();
    this._internals = this.attachInternals();
    this._internals.role = 'group';
    const root = this.createShadow(styles);
    root.adoptedStyleSheets = [...root.adoptedStyleSheets, colorPanelStyles];
    this._panel = new ColorPanel(root, {
      onInput: () => { this._touched = true; this._syncForm(); this.dispatchEvent(new Event('input', { bubbles: true })); },
      onChange: () => this.dispatchEvent(new Event('change', { bubbles: true })),
    });
    this._mo = new MutationObserver(() => this._configure());
  }

  connectedCallback() {
    this._mo.observe(this, { childList: true, subtree: true, attributes: true, attributeFilter: ['value', 'label'] });
    this._configure();
    if (!this._touched) this._panel.set(this.getAttribute('value') || '#000000');
    this._syncForm();
  }

  disconnectedCallback() { this._mo.disconnect(); }

  attributeChangedCallback(name) {
    if (name === 'value') { if (!this._touched) { this._panel.set(this.getAttribute('value') || '#000000'); this._syncForm(); } return; }
    this._configure();
  }

  formDisabledCallback() { this._configure(); }
  formResetCallback() { this._touched = false; this._panel.set(this.getAttribute('value') || '#000000'); this._syncForm(); }
  formStateRestoreCallback(state) { if (state) { this._panel.set(state); this._syncForm(); } }

  get value() { return this._panel.hex; }
  set value(v) { if (this._panel.set(v)) { this._touched = true; this._syncForm(); } }
  get name() { return this.getAttribute('name') || ''; }
  get form() { return this._internals.form; }
  focus(opts) { this._panel.focus(opts); }

  _configure() {
    this._panel.configure({
      alpha: this.hasAttribute('alpha'),
      palette: readPalette(this),
      eyedropper: this.hasAttribute('eyedropper'),
      format: this.getAttribute('format') || undefined,
      disabled: isDisabled(this),
    });
    this._syncForm();
  }

  /* `_touched`: the user (or the value property) chose a color, so the
     value attribute is only the reset default from then on */
  _syncForm() { this._internals.setFormValue(this._panel.hex, this._panel.hex); }
}

customElements.define('forgo-color-picker', ForgoColorPicker);
