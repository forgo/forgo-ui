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
import { FormControl, css } from '../base.js';
import { colorPanelStyles } from './color-panel.js';
import { ColorHost, COLOR_ATTRS } from './color-host.js';

const styles = css`
  :host { display: inline-block; }
`;

export class ForgoColorPicker extends ColorHost(FormControl) {
  static observedAttributes = COLOR_ATTRS;

  constructor() {
    super();
    this._internals.role = 'group';
    const root = this.createShadow(styles);
    root.adoptedStyleSheets = [...root.adoptedStyleSheets, colorPanelStyles];
    this._initColor(root);
  }

  focus(opts) { this._panel.focus(opts); }

  _render() { this._internals.setFormValue(this._panel.hex, this._panel.hex); }
}

customElements.define('forgo-color-picker', ForgoColorPicker);
