/**
 * A color button that opens the color picker in a popup; submits with its form.
 *
 *   <forgo-color-swatch name="bg" value="#1e293b" label="Background"></forgo-color-swatch>
 *   <forgo-color-swatch name="tag" value="#22c55e" label="Tag color" show-value
 *       palette="#ef4444, #f59e0b, #22c55e"></forgo-color-swatch>
 *
 * The popup is a non-modal dialog in the top layer with focus on the saturation
 * area; Escape or an outside click closes it and returns focus to the button,
 * and Tab moves through it and on out (closing it).
 *
 * @tag forgo-color-swatch
 * @attr {string} label - Names the button ("Background: #1e293b") and the popup.
 * @attr {boolean} show-value - Show the hex next to the chip.
 * @attr {'square'|'circle'} [shape=square] - Chip shape.
 * @attr {'bottom-start'|'bottom'|'bottom-end'|'top-start'|'top'|'top-end'} [placement=bottom-start] - Popup placement.
 * @attr {'sm'|'md'|'lg'} [size=md] - Size on the shared control scale; what it opens is as large.
 * @attr {string} value - Any CSS color; also the reset default.
 * @attr {boolean} alpha - Adds the opacity channel (value may be #rrggbbaa).
 * @attr {'hex'|'rgb'|'hsl'} [format=hex] - Which inputs show first.
 * @attr {string} palette - Comma list of colors (or use <option> children).
 * @attr {boolean} eyedropper - A button that picks a color from the screen (Chrome, Edge); elsewhere it opens the system's color window, which has an eyedropper on a Mac.
 * @attr {string} name - Form field name.
 * @attr {boolean} disabled - Disabled (also via <fieldset disabled>).
 * @prop {string} value - '#rrggbb' or '#rrggbbaa'.
 * @attr {boolean} open - Open (set it, or use show() / hide()).
 * @attr {string} error - What's wrong with it, when only you can know ("That name is taken"): shown under it, and it's invalid until you take it away.
 * @prop {string} error - The message on show, from the attribute or setError().
 * @method setError(message) - The same from a script, until clearError().
 * @prop {boolean} open - Open.
 * @method show() - Open.
 * @method hide() - Close.
 * @method toggle(force?) - Open or close.
 * @prop {HTMLFormElement|null} form - The owning form.
 * @method checkValidity() - Validity, like native controls (also reportValidity()).
 * @event input - The color is changing.
 * @event change - The color was committed.
 * @event copy - The color was copied (detail { text }).
 * @event copy-error - Copying failed (detail { text }).
 * @event open - Opened (doesn't bubble).
 * @event close - Closed (doesn't bubble).
 * @event error-change - What `error` says changed (bubbles; detail { message }).
 * @csspart error - The message.
 * @csspart trigger - The button.
 * @csspart chip - The color chip.
 * @csspart value - The hex text (show-value).
 * @csspart panel - The popup.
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
import { css, isDisabled, labelText } from '../base.js';
import { FormControl } from '../form-control.js';
import { FloatingController } from '../../shared/floating-controller.js';
import { DismissController } from '../../shared/dismiss-controller.js';
import { colorPanelStyles } from './color-panel.js';
import { ColorHost, COLOR_ATTRS } from './color-host.js';
import { fromHost } from '../../shared/describe.js';
import { onFocusLeave } from '../../shared/trigger.js';
import { borderHover, focusRing, popupShadow, rest } from '../../shared/look.js';
import { panelPad, space, trim, within } from '../../shared/shape.js';
import { popupApi, openAttribute, popupStyles } from '../../shared/popup.js';
import { button, edge, popup } from '../../shared/kinds.js';

const styles = css`
  :host { display: inline-flex; vertical-align: middle; }
  .trigger {
    display: inline-flex; align-items: center; gap: var(--forgo-space-2, 8px); padding: ${space(3)}; margin: 0; font: inherit; cursor: pointer; box-sizing: border-box; min-height: var(--_size-h, 32px);
    border: 0 solid var(--forgo-color-swatch-border, ${button.plainBorder}); border-width: ${button.borderWidth};
    border-radius: var(--forgo-color-swatch-radius, ${button.radius});
    background: ${button.finish}, var(--forgo-color-swatch-bg, ${button.plainBg}); box-shadow: ${button.shadow}; color: var(--forgo-fg, light-dark(#18181b, #fafafa));
  }
  :host([show-value]) .trigger { padding-inline-end: ${space(10)}; }
  :host(:state(error)) .trigger { border-color: ${rest('danger')}; }
  .trigger:hover { border-color: ${borderHover}; }
  .trigger:focus-visible { ${focusRing()} }
  .chip {
    display: block; width: var(--forgo-color-swatch-size, calc(var(--_size-h, 32px) - 2 * ${space(3)} - 2 * ${button.borderWidth})); height: var(--forgo-color-swatch-size, calc(var(--_size-h, 32px) - 2 * ${space(3)} - 2 * ${button.borderWidth}));
    border-radius: max(min(2px, var(--forgo-radius-control, 4px)), ${within(space(3), 'var(--forgo-color-swatch-radius, var(--forgo-radius-control, 4px))')});
    background: linear-gradient(var(--_c), var(--_c)), repeating-conic-gradient(#8884 0 25%, transparent 0 50%) 0 0 / 8px 8px;   /* lint-ok: transparency checker */
    box-shadow: inset 0 0 0 1px #8885;   /* lint-ok: hairline on any color */
  }
  :host([shape="circle"]) .trigger, :host([shape="circle"]) .chip { border-radius: 999px; }
  .value { ${trim()} display: none; font-size: var(--_size-text, 0.875rem); font-variant-numeric: tabular-nums; font-family: var(--forgo-font-mono, "SF Mono", "Cascadia Code", "Fira Code", ui-monospace, monospace); }
  :host([show-value]) .value { display: block; }
  .panel {
    display: none; color: inherit;
    padding: var(--forgo-color-swatch-panel-pad, ${panelPad(space(12))});
    background: var(--forgo-color-swatch-panel-bg, ${popup.bg}); backdrop-filter: ${popup.backdrop};
    border: 0 solid var(--forgo-color-swatch-panel-border, ${popup.border}); ${edge(popup)}
    border-radius: var(--forgo-radius-panel, 4px);
    box-shadow: var(--forgo-color-swatch-panel-shadow, ${popupShadow});
  }
  .panel.open { display: block; }
`;

export class ForgoColorSwatch extends ColorHost(FormControl) {
  static observedAttributes = [...COLOR_ATTRS, 'label', 'aria-label', 'open'];

  constructor() {
    super();
    const root = this.createShadow(styles);
    root.adoptedStyleSheets = [...root.adoptedStyleSheets, popupStyles, colorPanelStyles];
    root.innerHTML = '<button type="button" class="trigger" part="trigger" aria-haspopup="dialog" aria-expanded="false">'
      + '<span class="chip" part="chip"></span><span class="value" part="value"></span></button>'
      + '<div class="panel" part="panel" role="dialog"></div>';
    this._btn = root.querySelector('.trigger');
    this._panelEl = root.querySelector('.panel');
    this._initColor(this._panelEl);
    this._floating = new FloatingController(this._btn, this._panelEl, {
      host: this, topLayer: true, placement: 'bottom-start', onHide: () => this.hide(),
      gap: 'var(--forgo-color-swatch-popup-gap, var(--forgo-popup-gap, 4px))',
    });
    this._dismiss = new DismissController({ isInside: t => this.contains(t), onDismiss: () => this.hide(), group: 'color' });
    this._btn.addEventListener('click', () => (this.open ? this.hide() : this.show()));
    onFocusLeave(this, () => { if (this.open) this.hide(); });
  }

  disconnectedCallback() { super.disconnectedCallback(); this.hide(); }

  attributeChangedCallback(name) {
    if (openAttribute(this, name)) return;
    super.attributeChangedCallback(name);
  }

  focus(opts) { this._btn.focus(opts); }

  show() {
    if (this.open || isDisabled(this)) return;
    this._floating.open();
    this._dismiss.enable();
    this._btn.setAttribute('aria-expanded', 'true');
    this._panel.focus();
  }

  /** Close; focus inside the popup returns to the button (FloatingController). */
  hide() {
    if (!this.open) return;
    this._floating.close();
    this._dismiss.disable();
    this._btn.setAttribute('aria-expanded', 'false');
  }

  _render() {
    this._btn.disabled = isDisabled(this);
    if (isDisabled(this)) this.hide();
    const hex = this._panel.hex;
    const label = labelText(this, this._internals, { attr: 'label', fallback: 'Color' });
    this._btn.style.setProperty('--_c', hex);
    this._btn.querySelector('.value').textContent = hex;
    this._btn.setAttribute('aria-label', `${label}: ${hex}`);
    this._panelEl.setAttribute('aria-label', label);
    fromHost(this, this._internals, this._btn);
    this._internals.setFormValue(hex, hex);
  }
}

popupApi(ForgoColorSwatch, el => el._floating.isOpen);
customElements.define('forgo-color-swatch', ForgoColorSwatch);
