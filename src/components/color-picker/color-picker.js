/**
 * An inline color picker that submits a hex value with its form.
 *
 *   <forgo-color-picker name="accent" value="#6d9cff" aria-label="Accent color"></forgo-color-picker>
 *   <forgo-color-picker name="fill" value="#00aaff80" alpha eyedropper palette="#ef4444, #22c55e"></forgo-color-picker>
 *   <forgo-color-picker name="brand">
 *     <option value="#e11d48">Rose</option>
 *     <option value="#0ea5e9">Sky</option>
 *   </forgo-color-picker>
 *
 * Keyboard: the area is a 2D slider (←/→ saturation, ↑/↓ brightness, Shift ×10);
 * hue and opacity are sliders; the palette is a radio group. Palette <option>
 * children stay live.
 *
 * @tag forgo-color-picker
 * @attr {string} value - Any CSS color; also the reset default.
 * @attr {boolean} alpha - Adds the opacity channel (value may be #rrggbbaa).
 * @attr {'hex'|'rgb'|'hsl'} [format=hex] - Which inputs show first.
 * @attr {string} palette - Comma list of colors (or use <option> children).
 * @attr {boolean} eyedropper - A button that picks a color from the screen (Chrome, Edge); elsewhere it opens the system's color window, which has an eyedropper on a Mac.
 * @attr {'sm'|'md'|'lg'} [size=md] - The size of all of it: fields, text, and how much room there is to pick in.
 * @attr {string} name - Form field name.
 * @attr {boolean} disabled - Disabled (also via <fieldset disabled>).
 * @attr {string} error - What's wrong with it, when only you can know ("That name is taken"): shown under it, and it's invalid until you take it away.
 * @prop {string} error - The message on show, from the attribute or setError().
 * @method setError(message) - The same from a script, until clearError().
 * @prop {string} value - '#rrggbb' or '#rrggbbaa'.
 * @prop {HTMLFormElement|null} form - The owning form.
 * @method checkValidity() - Validity, like native controls (also reportValidity()).
 * @event input - The color is changing (drag, keys).
 * @event change - The color was committed.
 * @event copy - The color was copied (detail { text }).
 * @event copy-error - Copying failed (detail { text }).
 * @event error-change - What `error` says changed (bubbles; detail { message }).
 * @csspart error - The message.
 * @csspart picker - The picker panel.
 * @csspart area - The saturation / brightness area (a 2D slider).
 * @csspart hue - The hue slider.
 * @csspart alpha - The opacity slider.
 * @csspart preview - The current color.
 * @csspart inputs - The HEX / RGB / HSL inputs row.
 * @csspart format - The format toggle.
 * @csspart copy - The button that copies the color in the format shown.
 * @csspart palette - The palette (radio group).
 * @csspart eyedropper - The eyedropper button.
 */
import { css } from '../base.js';
import { FormControl } from '../form-control.js';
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
