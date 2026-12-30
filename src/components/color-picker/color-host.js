/**
 * color-host — what <forgo-color-picker> and <forgo-color-swatch> share
 * around the panel (color family only; see color-panel.js for the UI):
 *
 *   class X extends ColorHost(FormControl) {
 *     constructor() { super(); …; this._initColor(container); }
 *     _render() { … show this.value; setFormValue … }    // required
 *   }
 *
 * Provides: value (get/set; a set or a user pick makes the `value`
 * attribute only the reset default), the panel options from attributes and
 * <option> children (kept live), form reset / state restore / disabled, and
 * input / change events. Subclasses that override connected/attributeChanged
 * call super.
 *
 * readPalette(host): <option value label> children win, else a `palette`
 * attribute ("#f00, teal, rgb(0 0 0 / 50%)").
 */
import { isDisabled } from '../base.js';
import { readOptions, observeOptions, splitList } from '../../shared/options.js';
import { ColorPanel } from './color-panel.js';

export function readPalette(host) {
  const opts = readOptions(host, { direct: true });
  if (opts.length) return opts.map(o => ({ value: o.value, label: o.label !== o.value ? o.label : '' }));
  return splitList(host.getAttribute('palette')).map(value => ({ value, label: '' }));
}

export const COLOR_ATTRS = ['value', 'alpha', 'palette', 'eyedropper', 'format', 'disabled'];

export const ColorHost = Base => class extends Base {
  _initColor(container) {
    this._panel = new ColorPanel(container, {
      host: this,
      onInput: () => { this._touched = true; this._render(); this.dispatchEvent(new Event('input', { bubbles: true })); },
      onChange: () => this.dispatchEvent(new Event('change', { bubbles: true })),
    });
  }

  connectedCallback() {
    this._stopOptions ||= observeOptions(this, () => this._configure());
    this._configure();
    if (!this._touched) this._panel.set(this._defaultColor());
    this._render();
  }

  disconnectedCallback() { this._stopOptions?.(); this._stopOptions = null; }

  attributeChangedCallback(name) {
    if (name === 'value') { if (!this._touched) this._panel.set(this._defaultColor()); this._render(); return; }
    this._configure();
  }

  formDisabledCallback() { this._configure(); }
  formResetCallback() { this.clearError(); this._touched = false; this._panel.set(this._defaultColor()); this._render(); }
  formStateRestoreCallback(state) { if (state && this._panel.set(state)) this._render(); }

  get value() { return this._panel.hex; }
  set value(v) { if (this._panel.set(v)) { this._touched = true; this._render(); } }

  _defaultColor() { return this.getAttribute('value') || '#000000'; }

  _configure() {
    this._panel.configure({
      alpha: this.hasAttribute('alpha'),
      palette: readPalette(this),
      eyedropper: this.hasAttribute('eyedropper'),
      format: this.getAttribute('format') || undefined,
      disabled: isDisabled(this),
    });
    this._render();
  }
};
