/**
 * <forgo-color-swatch> — a color button that opens the color picker in a
 * popup; submits with its form.
 *
 * Usage:
 *   <forgo-color-swatch name="bg" value="#1e293b" label="Background"></forgo-color-swatch>
 *   <forgo-color-swatch name="tag" value="#22c55e" label="Tag color" show-value
 *       palette="#ef4444, #f59e0b, #22c55e, #3b82f6, #a855f7"></forgo-color-swatch>
 *
 * Attributes: value, name, label (names the button: "Background: #1e293b"
 *   — and the popup), show-value (hex text next to the chip), shape
 *   (square | circle), placement (default bottom-start), and the picker's
 *   alpha, format, palette, eyedropper; disabled
 * Children: <option value="…">Label</option> — palette swatches
 * Properties: value, open, show(), hide()
 * Events: input, change (as <forgo-color-picker>), open, close
 *
 * The popup is a non-modal dialog in the top layer (shared/floating-
 * controller) holding the shared color panel; it opens with focus on the
 * saturation area, Escape or an outside click closes it and returns focus to
 * the button, and Tab moves through it and on out (closing it).
 *
 * CSS custom properties: --forgo-color-swatch-size / -radius / -border,
 *   --forgo-color-swatch-panel-bg / -panel-border / -panel-pad / -panel-shadow
 *   (+ the picker's --forgo-color-picker-*)
 * Parts: trigger, chip, value, panel (+ the picker's parts)
 */
import { ForgoBase, css, isDisabled } from '../base.js';
import { FloatingController } from '../../shared/floating-controller.js';
import { DismissController } from '../../shared/dismiss-controller.js';
import { colorPanelStyles, ColorPanel } from './color-panel.js';
import { readPalette } from './palette.js';

const styles = css`
  :host { display: inline-flex; vertical-align: middle; }
  .trigger {
    display: inline-flex; align-items: center; gap: 8px; padding: 3px; margin: 0; font: inherit; cursor: pointer;
    border: 1px solid var(--forgo-color-swatch-border, var(--forgo-border, #27272a));
    border-radius: var(--forgo-color-swatch-radius, var(--forgo-radius-control, 4px));
    background: var(--forgo-surface, #1a1a1f); color: var(--forgo-text, #fafafa);
  }
  :host([show-value]) .trigger { padding-inline-end: 10px; }
  .trigger:hover { border-color: var(--forgo-border-hover, #3f3f46); }
  .trigger:focus-visible { outline: none; box-shadow: var(--forgo-focus-ring, 0 0 0 2px #6d9cff); }
  .chip {
    display: block; width: var(--forgo-color-swatch-size, 22px); height: var(--forgo-color-swatch-size, 22px);
    border-radius: calc(var(--forgo-color-swatch-radius, var(--forgo-radius-control, 4px)) - 1px);
    background: linear-gradient(var(--_c), var(--_c)), repeating-conic-gradient(#8884 0 25%, transparent 0 50%) 0 0 / 8px 8px;
    box-shadow: inset 0 0 0 1px #8885;
  }
  :host([shape="circle"]) .trigger, :host([shape="circle"]) .chip { border-radius: 999px; }
  .value { display: none; font-size: var(--forgo-text-xs, 0.6875rem); font-variant-numeric: tabular-nums; font-family: var(--forgo-font-mono, ui-monospace, monospace); }
  :host([show-value]) .value { display: inline; }
  .panel {
    position: fixed; inset: auto; margin: 0; display: none; color: inherit;
    padding: var(--forgo-color-swatch-panel-pad, 12px);
    background: var(--forgo-color-swatch-panel-bg, var(--forgo-surface-sunken, #111113));
    border: 1px solid var(--forgo-color-swatch-panel-border, var(--forgo-border, #27272a));
    border-radius: var(--forgo-radius-panel, 8px);
    box-shadow: var(--forgo-color-swatch-panel-shadow, var(--forgo-shadow-lg, 0 4px 12px rgba(0,0,0,0.5)));
  }
  .panel.open { display: block; }
`;

export class ForgoColorSwatch extends ForgoBase {
  static formAssociated = true;
  static observedAttributes = ['value', 'label', 'alpha', 'palette', 'eyedropper', 'format', 'disabled', 'placement'];

  constructor() {
    super();
    this._internals = this.attachInternals();
    const root = this.createShadow(styles);
    root.adoptedStyleSheets = [...root.adoptedStyleSheets, colorPanelStyles];
    root.innerHTML = '<button type="button" class="trigger" part="trigger" aria-haspopup="dialog" aria-expanded="false">'
      + '<span class="chip" part="chip"></span><span class="value" part="value"></span></button>'
      + '<div class="panel" part="panel" role="dialog"></div>';
    this._btn = root.querySelector('.trigger');
    this._panelEl = root.querySelector('.panel');
    this._panel = new ColorPanel(this._panelEl, {
      onInput: () => { this._touched = true; this._sync(); this.dispatchEvent(new Event('input', { bubbles: true })); },
      onChange: () => this.dispatchEvent(new Event('change', { bubbles: true })),
    });
    this._floating = new FloatingController(this._btn, this._panelEl, {
      placement: 'bottom-start', offset: 6, topLayer: true, onHide: () => this.hide(),
    });
    this._dismiss = new DismissController({ isInside: t => this.contains(t), onDismiss: () => this.hide(), group: 'color' });
    this._btn.addEventListener('click', () => (this.open ? this.hide() : this.show()));
    this.addEventListener('focusout', e => {
      if (this.open && !(e.relatedTarget && this.contains(e.relatedTarget))) this.hide();
    });
    this._mo = new MutationObserver(() => this._configure());
  }

  connectedCallback() {
    this._mo.observe(this, { childList: true, subtree: true, attributes: true, attributeFilter: ['value', 'label'] });
    this._configure();
    if (!this._touched) this._panel.set(this.getAttribute('value') || '#000000');
    this._sync();
  }

  disconnectedCallback() { this._mo.disconnect(); this.hide(); }

  attributeChangedCallback(name) {
    if (name === 'value') { if (!this._touched) this._panel.set(this.getAttribute('value') || '#000000'); this._sync(); return; }
    if (name === 'placement') this._floating.opts.placement = this.getAttribute('placement') || 'bottom-start';
    this._configure();
  }

  formDisabledCallback() { this._configure(); }
  formResetCallback() { this._touched = false; this._panel.set(this.getAttribute('value') || '#000000'); this._sync(); }
  formStateRestoreCallback(state) { if (state) { this._panel.set(state); this._sync(); } }

  get value() { return this._panel.hex; }
  set value(v) { if (this._panel.set(v)) { this._touched = true; this._sync(); } }
  get open() { return !!this._floating.isOpen; }
  get form() { return this._internals.form; }
  focus(opts) { this._btn.focus(opts); }

  show() {
    if (this.open || isDisabled(this)) return;
    this._floating.open();
    this._dismiss.enable();
    this._btn.setAttribute('aria-expanded', 'true');
    this._panel.focus();
    this.dispatchEvent(new Event('open', { bubbles: true }));
  }

  /** Close; focus inside the popup returns to the button (FloatingController). */
  hide() {
    if (!this.open) return;
    this._floating.close();
    this._dismiss.disable();
    this._btn.setAttribute('aria-expanded', 'false');
    this.dispatchEvent(new Event('close', { bubbles: true }));
  }

  _configure() {
    this._panel.configure({
      alpha: this.hasAttribute('alpha'),
      palette: readPalette(this),
      eyedropper: this.hasAttribute('eyedropper'),
      format: this.getAttribute('format') || undefined,
      disabled: isDisabled(this),
    });
    this._btn.disabled = isDisabled(this);
    if (isDisabled(this)) this.hide();
    this._sync();
  }

  _sync() {
    const hex = this._panel.hex;
    const label = this.getAttribute('label') || this.getAttribute('aria-label') || 'Color';
    this._btn.style.setProperty('--_c', hex);
    this._btn.querySelector('.value').textContent = hex;
    this._btn.setAttribute('aria-label', `${label}: ${hex}`);
    this._panelEl.setAttribute('aria-label', label);
    this._internals.setFormValue(hex, hex);
  }
}

customElements.define('forgo-color-swatch', ForgoColorSwatch);
