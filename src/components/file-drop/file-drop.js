/**
 * Pick or drop files; they're validated by content, not just by name, and submit
 * with the form.
 *
 *   <label for="avatar">Avatar</label>
 *   <forgo-file-drop id="avatar" name="avatar" accept="image/*" max-size="2MB"></forgo-file-drop>
 *
 *   <forgo-file-drop name="docs" multiple max-files="5" accept=".pdf,.docx,image/*" required>
 *     Drop reports here, or <u>browse</u>
 *     <span slot="hint">PDF, Word or images · up to 5 files</span>
 *   </forgo-file-drop>
 *
 * The drop zone is a button: click, Enter or Space open the picker. Each file
 * lists with a remove button; removing moves focus to the next one, else back to
 * the zone. Additions and rejections are announced. Content sniffing rejects a
 * zip renamed .png; unknown content (text, CSV…) falls back to type/extension.
 *
 * @tag forgo-file-drop
 * @wraps input
 * @attr {string} accept - Native: HTML accept syntax (".pdf,image/*").
 * @attr {boolean} multiple - Native: Accept several files.
 * @attr {number} max-files - Cap (multiple).
 * @attr {string} max-size - "5MB", "500kB" or bytes.
 * @attr {boolean} no-sniff - Trust the browser's type instead of reading each file's first bytes.
 * @attr {string} label - A title above the prompt; also names the drop zone for assistive tech (aria-label names it without showing).
 * @attr {'sm'|'md'|'lg'} [size=md] - The size of its text, and how high a file's row is (not the native size).
 * @attr {string} name - Native: Form field name.
 * @attr {boolean} required - Native: Needs a file to submit.
 * @attr {boolean} disabled - Native: Disabled (also via <fieldset disabled>).
 * @attr {boolean} no-tooltip - No tooltip when text is cut off.
 * @attr {string} error - What's wrong with it, when only you can know ("That name is taken"): shown under it, and it's invalid until you take it away.
 * @prop {string} error - The message on show, from the attribute or setError().
 * @method setError(message) - The same from a script, until clearError().
 * @prop {File[]} files - The chosen files (also value).
 * @method remove(file) - Remove one (also clear()).
 * @prop {HTMLFormElement|null} form - The owning form.
 * @method checkValidity() - Validity, like native controls (also reportValidity()).
 * @event change - The list changed.
 * @event reject - A file was refused (detail { file, reason, message }; reason: type | size | empty | too-many | duplicate).
 * @event error-change - What `error` says changed (bubbles; detail { message }).
 * @csspart error - The message.
 * @slot - The prompt ("Drop files here or browse").
 * @slot hint - Under the prompt (default: from accept / max-size).
 * @csspart zone - The drop zone button.
 * @csspart icon - The upload icon.
 * @csspart label - The title.
 * @csspart prompt - The prompt.
 * @csspart hint - The hint.
 * @csspart list - The chosen files.
 * @csspart file - Each file row.
 * @csspart file-name - A file's name.
 * @csspart file-size - A file's size.
 * @csspart remove - A file's remove button.
 * @csspart errors - Rejection messages.
 */
import { css, isDisabled, syncLabel } from '../base.js';
import { FormControl } from '../form-control.js';
import { renderIcon } from '../icon/registry.js';
import { checkFile, parseSize } from '../../shared/file-type.js';
import { units } from '../../shared/format.js';
import { showInvalid } from '../../shared/describe.js';
import { setState } from '../../shared/states.js';
import { slotHasText } from '../../shared/slots.js';
import { liveRegion, announce } from '../../shared/announce.js';
import { splitList } from '../../shared/options.js';
import { borderHover, fieldLabel, focusRing, rest, soft, text } from '../../shared/look.js';
import { panelPad, radiusBox, space, trim } from '../../shared/shape.js';
import { cutTextTooltips } from '../../shared/cut-text.js';
import { iconButtonStyles } from '../../shared/kinds.js';

const styles = css`
  :host { display: block; }
  .zone {
    display: flex; flex-direction: column; align-items: center; justify-content: center; gap: ${space(6)};
    width: 100%; box-sizing: border-box; margin: 0; font: inherit; text-align: center; cursor: pointer;
    padding: var(--forgo-file-drop-pad, ${panelPad(space(20))} ${panelPad(space(16))});
    color: var(--forgo-file-drop-fg, var(--forgo-fg-2, light-dark(#52525b, #a1a1aa)));
    background: var(--forgo-file-drop-bg, var(--forgo-surface-sunken, light-dark(#f9f9fb, #111113)));
    border: var(--forgo-file-drop-border-width, 1.5px) var(--forgo-file-drop-border-style, dashed) var(--forgo-file-drop-border, ${borderHover});
    border-radius: var(--forgo-file-drop-radius, var(--forgo-radius-panel, 4px));
    transition: background var(--forgo-transition, 150ms ease), border-color var(--forgo-transition, 150ms ease);
  }
  .zone:hover { background: var(--forgo-file-drop-bg-hover, var(--forgo-surface, light-dark(#f1f1f4, #1a1a1f))); }
  .zone:focus-visible { ${focusRing()} }
  :host(:state(dragover)) .zone {
    background: var(--forgo-file-drop-bg-over, ${soft('accent')});
    border-color: var(--forgo-file-drop-border-over, ${rest('accent')});
    border-style: solid;
  }
  :host(:state(invalid)) .zone { border-color: var(--forgo-file-drop-error-fg, ${rest('danger')}); }
  .icon { line-height: 0; color: var(--forgo-file-drop-icon-fg, var(--forgo-fg-muted, light-dark(#66666f, #8a8a94))); }
  .icon svg { width: calc(var(--_size-glyph, 16px) + 6px); height: calc(var(--_size-glyph, 16px) + 6px); }
  .title { font-size: var(--_size-text, 0.875rem); font-weight: ${fieldLabel.weight}; color: ${fieldLabel.fg}; }
  .title:empty { display: none; }
  .prompt { font-size: var(--_size-text, 0.875rem); color: var(--forgo-fg, light-dark(#18181b, #fafafa)); }
  .hint { font-size: var(--_size-note, 0.8125rem); color: var(--forgo-file-drop-hint-fg, var(--forgo-fg-muted, light-dark(#66666f, #8a8a94))); }
  :host(:not(:state(hint))) .hint { display: none; }
  .list { list-style: none; margin: ${space(8)} 0 0; padding: 0; display: flex; flex-direction: column; gap: ${space(4)}; }
  .list:empty { display: none; }
  .file {
    display: flex; align-items: center; gap: ${space(8)}; min-height: var(--_size-h, 32px); padding: 0 2px 0 ${space(10)};
    border-radius: ${radiusBox};
    background: var(--forgo-file-drop-row-bg, var(--forgo-surface, light-dark(#f1f1f4, #1a1a1f)));
    font-size: var(--_size-text, 0.875rem); color: var(--forgo-fg, light-dark(#18181b, #fafafa));
  }
  .file-name { ${trim()} flex: 1; min-width: 0; overflow: clip; text-overflow: ellipsis; white-space: nowrap; }
  .file-size { color: var(--forgo-fg-muted, light-dark(#66666f, #8a8a94)); font-size: var(--_size-note, 0.8125rem); font-variant-numeric: tabular-nums; }
  ${iconButtonStyles('.remove', { color: 'var(--forgo-fg-muted, light-dark(#66666f, #8a8a94))' })}
  .errors { list-style: none; margin: ${space(6)} 0 0; padding: 0; font-size: var(--_size-note, 0.8125rem); color: var(--forgo-file-drop-error-fg, ${text('danger')}); }
  .errors:empty { display: none; }
  input[type=file] { display: none; }
`;

const MESSAGES = {
  type: 'type not allowed',
  size: max => `larger than ${units.bytes(max)}`,
  empty: 'empty file',
  'too-many': max => `more than ${max} file${max === 1 ? '' : 's'}`,
  duplicate: 'already added',
};

const same = (a, b) => a.name === b.name && a.size === b.size && a.lastModified === b.lastModified;

export class ForgoFileDrop extends FormControl {
  static observedAttributes = ['accept', 'multiple', 'max-size', 'max-files', 'required', 'disabled', 'aria-label', 'label'];

  constructor() {
    super();
    cutTextTooltips(this);
    const root = this.createShadow(styles);
    root.innerHTML = `
      <button type="button" class="zone" part="zone" aria-describedby="hint">
        <span class="icon" part="icon" aria-hidden="true"></span>
        <span class="title" part="label"></span>
        <span class="prompt" part="prompt"><slot>Drop files here or <u>browse</u></slot></span>
        <span class="hint" part="hint" id="hint"><slot name="hint"></slot><span class="auto"></span></span>
      </button>
      <input type="file" tabindex="-1" aria-hidden="true">
      <ul class="list" part="list" aria-label="Chosen files"></ul>
      <ul class="errors" part="errors"></ul>`;
    this._zone = root.querySelector('.zone');
    this._title = root.querySelector('.title');
    this._input = root.querySelector('input');
    this._list = root.querySelector('.list');
    this._errors = root.querySelector('.errors');
    this._live = liveRegion(root);
    this._hintSlot = root.querySelector('slot[name="hint"]');
    this._autoHint = root.querySelector('.auto');
    root.querySelector('.icon').innerHTML = renderIcon('upload'); // tenet-ok: registry SVG
    this._files = [];
    this._depth = 0;

    this._zone.addEventListener('click', () => { if (!isDisabled(this)) this._input.click(); });
    this._input.addEventListener('change', e => {
      e.stopPropagation();                               // ours is the host's change
      this._add([...this._input.files]);
      this._input.value = '';
    });
    this._input.addEventListener('cancel', e => e.stopPropagation());
    this.addEventListener('dragenter', e => this._drag(e, 1));
    this.addEventListener('dragover', e => this._drag(e, 0));
    this.addEventListener('dragleave', e => this._drag(e, -1));
    this.addEventListener('drop', e => this._drop(e));
    this._hintSlot.addEventListener('slotchange', () => this._syncHint());
  }

  connectedCallback() { this._sync(); this._syncHint(); }
  attributeChangedCallback() { this._sync(); this._syncHint(); }

  /* ── form-associated lifecycle ── */
  formDisabledCallback() { this._sync(); }
  formResetCallback() { this.clearError(); this._files = []; this._render(); this._errors.textContent = ''; }
  formStateRestoreCallback(state) {
    if (state instanceof FormData) { this._files = state.getAll('files').filter(f => f instanceof File); this._render(); }
  }

  get files() { return this._files.slice(); }
  get value() { return this.files; }
  get multiple() { return this.hasAttribute('multiple'); }
  get maxSize() { return parseSize(this.getAttribute('max-size')); }
  get maxFiles() {
    if (!this.multiple) return 1;
    const n = parseInt(this.getAttribute('max-files'), 10);
    return n > 0 ? n : Infinity;
  }
  focus(opts) { this._zone.focus(opts); }

  clear() { if (this._files.length) { this._files = []; this._render(); this._changed(); } }

  remove(file) {
    const i = this._files.indexOf(file);
    if (i < 0) return;
    this._files.splice(i, 1);
    this._render();
    this._changed();
    this._announce(`Removed ${file.name}.`);
  }

  /* ── adding ── */
  async _add(list) {
    if (isDisabled(this) || !list.length) return;
    const accept = this.getAttribute('accept') || '';
    const sniff = !this.hasAttribute('no-sniff');
    const maxSize = this.maxSize, max = this.maxFiles;
    const checks = await Promise.all(list.map(f => checkFile(f, { accept, maxSize, sniff })));
    /* single mode: the newest acceptable file replaces the old one */
    let next = this.multiple ? this._files.slice() : [];
    const rejected = [], added = [];
    list.forEach((file, i) => {
      const c = checks[i];
      let reason = c.ok ? null : c.reason;
      if (!reason && next.some(f => same(f, file))) reason = 'duplicate';
      if (!reason && next.length >= max) {
        if (this.multiple) reason = 'too-many';
        else next = [];
      }
      if (reason) { rejected.push({ file, reason }); return; }
      next.push(file);
      added.push(file);
    });
    for (const r of rejected) {
      const m = MESSAGES[r.reason];
      r.message = typeof m === 'function' ? m(r.reason === 'size' ? maxSize : max) : m;
      this.dispatchEvent(new CustomEvent('reject', { bubbles: true, detail: r }));
    }
    this._errors.textContent = '';
    for (const r of rejected) this._errors.append(Object.assign(document.createElement('li'), { textContent: `${r.file.name}: ${r.message}` }));
    if (added.length) {
      this._files = next;
      this._render();
      this._changed();
    }
    const said = [];
    if (added.length) said.push(added.length === 1 ? `Added ${added[0].name}.` : `Added ${added.length} files.`);
    if (rejected.length) said.push(rejected.length === 1 ? `${rejected[0].file.name} not added: ${rejected[0].message}.` : `${rejected.length} files not added.`);
    this._announce(said.join(' '));
  }

  _changed() { this.dispatchEvent(new Event('change', { bubbles: true })); }

  _announce(text) { announce(this._live, text); }

  /* ── drag and drop ── */
  _hasFiles(e) { return [...(e.dataTransfer?.types || [])].includes('Files'); }

  _drag(e, step) {
    if (!this._hasFiles(e)) return;
    e.preventDefault();                                  // never let the browser open the file
    if (isDisabled(this)) { e.dataTransfer.dropEffect = 'none'; return; }
    e.dataTransfer.dropEffect = 'copy';
    this._depth = Math.max(0, this._depth + step);
    if (step !== 0) this._setDragging(this._depth > 0);
  }

  _drop(e) {
    if (!this._hasFiles(e)) return;
    e.preventDefault();
    this._depth = 0;
    this._setDragging(false);
    if (!isDisabled(this)) this._add([...e.dataTransfer.files]);
  }

  _setDragging(on) { setState(this._internals, 'dragover', on); }

  /* ── rendering ── */
  _render() {
    this._list.textContent = '';
    for (const file of this._files) {
      const li = document.createElement('li');
      li.className = 'file';
      li.setAttribute('part', 'file');
      const name = Object.assign(document.createElement('span'), { className: 'file-name', textContent: file.name });
      name.setAttribute('part', 'file-name');
      const size = Object.assign(document.createElement('span'), { className: 'file-size', textContent: units.bytes(file.size) });
      size.setAttribute('part', 'file-size');
      const rm = document.createElement('button');
      rm.type = 'button';
      rm.className = 'remove';
      rm.setAttribute('part', 'remove');
      rm.setAttribute('aria-label', `Remove ${file.name}`);
      rm.innerHTML = renderIcon('x'); // tenet-ok: registry SVG
      rm.disabled = isDisabled(this);
      rm.addEventListener('click', () => {
        const buttons = [...this._list.querySelectorAll('.remove')];
        const i = buttons.indexOf(rm);
        this.remove(file);
        const rest = [...this._list.querySelectorAll('.remove')];
        (rest[i] || rest[i - 1] || this._zone).focus();
      });
      li.append(name, size, rm);
      this._list.append(li);
    }
    this._sync();
  }

  _syncHint() {
    const custom = slotHasText(this._hintSlot);
    const parts = [];
    const accept = this.getAttribute('accept');
    if (accept) parts.push(splitList(accept).join(', '));
    if (Number.isFinite(this.maxSize)) parts.push(`up to ${units.bytes(this.maxSize)}${this.multiple ? ' each' : ''}`);
    if (this.multiple && Number.isFinite(this.maxFiles)) parts.push(`${this.maxFiles} files max`);
    /* a sibling of the slot, not its fallback: rewriting fallback fires slotchange */
    const text = custom ? '' : parts.join(' · ');
    if (this._autoHint.textContent !== text) this._autoHint.textContent = text;
    setState(this._internals, 'hint', !!(custom || text));
  }

  _sync() {
    const disabled = isDisabled(this);
    this._zone.disabled = disabled;
    for (const rm of this._list.querySelectorAll('.remove')) rm.disabled = disabled;
    this._input.accept = this.getAttribute('accept') || '';
    this._input.multiple = this.multiple;
    this._title.textContent = this.getAttribute('label') || '';
    syncLabel(this, this._internals, this._zone, { attr: 'label' });
    const required = this.required;
    this._syncRequired(this._zone);

    const fd = new FormData();
    const state = new FormData();
    for (const f of this._files) { if (this.name) fd.append(this.name, f); state.append('files', f); }
    this._internals.setFormValue(this._files.length && this.name ? fd : null, state);
    const missing = required && !this._files.length && !disabled;
    if (missing) this._internals.setValidity({ valueMissing: true }, this.multiple ? 'Please choose at least one file.' : 'Please choose a file.', this._zone);
    else this._internals.setValidity({});
    showInvalid(this, this._internals, this._zone, missing && this._touched);
    this._touched ||= this._files.length > 0;
  }
}

customElements.define('forgo-file-drop', ForgoFileDrop);
