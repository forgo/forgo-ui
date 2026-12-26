/**
 * Shared helpers for combo-style components (select, multiselect, tags, creatable).
 *
 * comboTriggerStyles  -- shadow CSS for a combo host (box + trigger + pills + chevron)
 * comboDropdownStyles -- shadow CSS for the listbox dropdown panel
 * _comboMkPill    -- create a removable pill element
 * _comboChevron   -- create an <forgo-icon> chevron-down element
 * _comboFormSync  -- mirror a multi-value control into form value + validity
 * _comboParseState -- read back the state _comboFormSync stored (restore)
 */
import { css } from '../base.js';
import { popupShadow, rest, ring, soft, text } from '../../shared/look.js';
import { fieldLine, fieldPad, lineCorner, panelPad, space, trim, within } from '../../shared/shape.js';

/* Box + trigger surface, adopted into each combo host's shadow root.
/* Trigger styles read private --_combo-* variables; each component maps its
   own --forgo-<tag>-<role> onto them (see the `vars` sheet in select.js etc.),
   so every member of the family is themable on its own and the defaults
   live here once. */
export const comboTriggerStyles = css`
  :host { display: block; width: 100%; box-sizing: border-box; }
  .forgo-combo {
    position: relative; display: flex; align-items: center; box-sizing: border-box;
    min-height: var(--_combo-h, var(--_size-h, 32px));
    border: var(--forgo-border-width, 1px) solid var(--_combo-border, var(--forgo-border, light-dark(#e0e0e4, #27272a)));
    /* a second row of pills makes it taller than one line, so a pill corner stops at half of one */
    border-radius: ${lineCorner('var(--_combo-radius, var(--forgo-radius-control, 4px))', 'var(--_combo-h, var(--_size-h, 32px))')};
    background: var(--_combo-bg, var(--forgo-bg, light-dark(#ffffff, #09090b)));
    cursor: pointer;
    transition: border-color var(--forgo-transition, 150ms ease),
                box-shadow var(--forgo-transition, 150ms ease);
  }
  .forgo-combo:has(:focus-visible) {
    border-color: var(--_combo-border-focus, ${rest('accent')});
    box-shadow: var(--_combo-focus-ring, ${ring});
  }
  :host([open]) .forgo-combo {
    border-color: var(--_combo-border-focus, ${rest('accent')});
  }
  .forgo-combo-trigger {
    display: flex; align-items: center; gap: var(--forgo-space-1, 4px);
    /* inside the bordered box: the whole control is exactly one control high */
    min-height: calc(var(--_combo-h, var(--_size-h, 32px)) - 2px);
    padding: 0 ${fieldPad('var(--_combo-h, var(--_size-h, 32px))', 'var(--_combo-radius, var(--forgo-radius-control, 4px))')}; width: 100%; box-sizing: border-box;
    cursor: pointer; user-select: none;
    font-family: var(--forgo-font-sans, "Inter", system-ui, -apple-system, sans-serif);
    font-size: var(--_combo-text, var(--_size-text, 0.875rem));
  }
  .forgo-combo-trigger:focus { outline: none; }
  .forgo-combo-value {
    ${trim()}
    flex: 1; min-width: 0; font-size: var(--_combo-text, var(--_size-text, 0.875rem));
    color: var(--_combo-fg, var(--forgo-fg, light-dark(#18181b, #fafafa)));
    overflow: clip; text-overflow: ellipsis; white-space: nowrap;
  }
  .forgo-combo-placeholder { color: var(--_combo-placeholder, var(--forgo-fg-muted, light-dark(#66666f, #8a8a94))); }
  .forgo-combo-pills {
    display: flex; flex-wrap: wrap; gap: ${space(3)}; flex: 1; min-width: 0;
    align-items: baseline; padding: 2px 0;
  }
  .forgo-combo-pills::before {
    ${fieldLine('calc(var(--_combo-h, var(--_size-h, 32px)) - 8px)')} height: auto; margin-inline-end: calc(-1 * ${space(3)});
    font-size: var(--_combo-text, var(--_size-text, 0.875rem));
  }
  .forgo-combo-pill {
    display: inline-flex; align-items: center; gap: 2px; padding: 0 ${space(5)}; height: calc(var(--_combo-h, var(--_size-h, 32px)) - 10px);
    background: var(--_combo-pill-bg, ${soft('accent')});
    color: var(--_combo-pill-fg, ${text('accent')});
    border-radius: ${within('1px', 'var(--_combo-radius, var(--forgo-radius-control, 4px))')}; font-size: var(--forgo-font-size-xs, 0.8125rem);
    font-family: var(--forgo-font-mono, "SF Mono", "Cascadia Code", "Fira Code", ui-monospace, monospace);
    line-height: 1; white-space: nowrap; max-width: min(160px, 100%); box-sizing: border-box;
  }
  .forgo-combo-pill-text { ${trim()} line-height: 1.4; min-width: 0; overflow: clip; text-overflow: ellipsis; }
  .forgo-combo-pill-x {
    border: 0; background: none; padding: 0; color: inherit; font: inherit;
    cursor: pointer; font-weight: 700; opacity: 0.6; flex-shrink: 0; margin-left: 1px; line-height: 1;
  }
  .forgo-combo-pill-x:hover { opacity: 1; }
  .forgo-combo-chevron {
    flex-shrink: 0; color: var(--_combo-placeholder, var(--forgo-fg-muted, light-dark(#66666f, #8a8a94)));
    line-height: 0; margin-left: auto; transition: transform var(--forgo-transition, 150ms ease);
  }
  :host([open]) .forgo-combo-chevron { transform: rotate(180deg); }
  .forgo-combo-tag-input {
    border: none; outline: none; background: transparent;
    color: var(--_combo-fg, var(--forgo-fg, light-dark(#18181b, #fafafa)));
    font-family: var(--forgo-font-sans, "Inter", system-ui, -apple-system, sans-serif);
    font-size: var(--_combo-text, var(--_size-text, 0.875rem));
    min-width: 40px; flex: 1; padding: 0; height: max(1.35em, var(--_combo-h, var(--_size-h, 32px)) - 8px); width: 0;
  }
  .forgo-combo-tag-input::placeholder { color: var(--_combo-placeholder, var(--forgo-fg-muted, light-dark(#66666f, #8a8a94))); }
  .forgo-creatable-ghost {
    background: transparent; opacity: 0.7;
    border: 1px dashed ${rest('accent')};
    color: ${text('accent')};
  }
  .forgo-creatable-ghost:empty { min-width: 32px; }
  .forgo-creatable-ghost.invalid {
    border-color: ${rest('danger')};
    color: ${text('danger')};
    text-decoration: line-through;
  }
`;

/* Dropdown panel, adopted into the owner's shadow root next to the trigger styles. */
export const comboDropdownStyles = css`
  .forgo-combo-dropdown {
    padding: ${within('4px', 'var(--forgo-listbox-radius, var(--forgo-radius-panel, 4px)) * 0.4')} 0;
    color: var(--forgo-fg, light-dark(#18181b, #fafafa));
    display: none; flex-direction: column; overflow: hidden;
    background: var(--forgo-listbox-bg, var(--forgo-surface-sunken, light-dark(#f9f9fb, #111113)));
    border: var(--forgo-border-width, 1px) solid var(--forgo-listbox-border, var(--forgo-border, light-dark(#e0e0e4, #27272a)));
    border-radius: var(--forgo-listbox-radius, var(--forgo-radius-panel, 4px));
    box-shadow: var(--forgo-listbox-shadow, ${popupShadow});
    z-index: var(--forgo-z-dropdown, 10000);
  }
  .forgo-combo-dropdown.open { display: flex; }
  .forgo-combo-search { padding: var(--forgo-space-1, 4px); flex-shrink: 0; border-bottom: var(--forgo-border-width, 1px) solid var(--forgo-border, light-dark(#e0e0e4, #27272a)); }
  .forgo-combo-search input {
    width: 100%; box-sizing: border-box; min-height: var(--forgo-control-h-sm, 28px);
    padding: 0 var(--forgo-space-2, 8px);
    border: var(--forgo-border-width, 1px) solid var(--forgo-border, light-dark(#e0e0e4, #27272a)); border-radius: var(--forgo-radius-control, 4px);
    background: var(--forgo-bg, light-dark(#ffffff, #09090b)); color: var(--forgo-fg, light-dark(#18181b, #fafafa));
    font-family: var(--forgo-font-sans, "Inter", system-ui, -apple-system, sans-serif);
    font-size: var(--forgo-font-size-sm, 0.875rem); outline: none;
  }
  .forgo-combo-search input:focus { border-color: ${rest('accent')}; }
  .forgo-combo-search input::placeholder { color: var(--forgo-fg-muted, light-dark(#66666f, #8a8a94)); }
  .forgo-combo-header, .forgo-combo-footer {
    padding: var(--forgo-space-1, 4px) var(--forgo-space-2, 8px);
    font-size: var(--forgo-font-size-xs, 0.8125rem); color: var(--forgo-fg-muted, light-dark(#66666f, #8a8a94)); flex-shrink: 0;
  }
  .forgo-combo-header { border-bottom: var(--forgo-border-width, 1px) solid var(--forgo-border, light-dark(#e0e0e4, #27272a)); }
  .forgo-combo-footer { border-top: var(--forgo-border-width, 1px) solid var(--forgo-border, light-dark(#e0e0e4, #27272a)); }
  .forgo-combo-viewport { overflow-y: auto; max-height: calc(var(--forgo-control-h-sm, 28px) * 7.5); flex: 1; min-height: 0; }
  .forgo-combo-option {
    display: flex; align-items: center; padding: 0 ${panelPad(space(8), 'var(--forgo-listbox-radius, var(--forgo-radius-panel, 4px))')}; min-height: var(--forgo-control-h-sm, 28px); box-sizing: border-box;
    font-size: var(--forgo-font-size-sm, 0.875rem); color: var(--forgo-fg-2, light-dark(#52525b, #a1a1aa));
    cursor: pointer; flex-shrink: 0;
  }
  .forgo-combo-option:hover, .forgo-combo-option.active {
    background: var(--forgo-surface-raised, light-dark(#e7e7ea, #232329)); color: var(--forgo-fg, light-dark(#18181b, #fafafa));
  }
  .forgo-combo-option-selected { color: ${text('accent')}; }
  .forgo-combo-option[aria-disabled="true"] { opacity: 0.4; pointer-events: none; }
  .forgo-combo-group {
    padding: ${space(4)} var(--forgo-space-2, 8px) 2px; font-size: var(--forgo-font-size-xs, 0.8125rem);
    font-weight: 600; color: var(--forgo-fg-muted, light-dark(#66666f, #8a8a94)); letter-spacing: 0.04em;
    position: sticky; top: 0; background: var(--forgo-listbox-bg, var(--forgo-surface-sunken, light-dark(#f9f9fb, #111113)));
  }
  .forgo-combo-empty { padding: var(--forgo-space-2, 8px); font-size: var(--forgo-font-size-xs, 0.8125rem); color: var(--forgo-fg-muted, light-dark(#66666f, #8a8a94)); text-align: center; }
  .forgo-creatable-feedback {
    padding: var(--forgo-space-1, 4px) var(--forgo-space-2, 8px); font-size: var(--forgo-font-size-xs, 0.8125rem);
    border-top: var(--forgo-border-width, 1px) solid var(--forgo-border, light-dark(#e0e0e4, #27272a)); min-height: var(--forgo-control-h-sm, 28px); display: flex; align-items: center;
  }
  .forgo-creatable-feedback:empty { display: none; }
  .forgo-creatable-hint { color: var(--forgo-fg-muted, light-dark(#66666f, #8a8a94)); }
  .forgo-creatable-hint strong { color: var(--forgo-fg-2, light-dark(#52525b, #a1a1aa)); font-weight: 600; }
  .forgo-creatable-err { color: ${text('danger')}; }
  .forgo-creatable-feedback kbd {
    display: inline-block; padding: 0 ${space(4)}; min-width: 18px; height: 18px; line-height: 16px; box-sizing: border-box;
    text-align: center; font-family: var(--forgo-font-mono, "SF Mono", "Cascadia Code", "Fira Code", ui-monospace, monospace);
    font-size: var(--forgo-font-size-2xs, 0.75rem); font-weight: 600; color: var(--forgo-fg-2, light-dark(#52525b, #a1a1aa));
    background: var(--forgo-surface-raised, light-dark(#e7e7ea, #232329)); border: var(--forgo-border-width, 1px) solid var(--forgo-border, light-dark(#e0e0e4, #27272a));
    border-radius: 3px; vertical-align: middle; margin: 0 1px;
  }
`;

/** Read <option> children from an element into a flat array */

/** Create a removable pill element. `label` defaults to the value. The remove
    control is a real button, kept out of the tab order (Backspace removes the
    last pill from the keyboard). */
export function _comboMkPill(val, onRemove, label = val) {
  const pill = document.createElement('span');
  pill.className = 'forgo-combo-pill';
  pill.dataset.value = val;
  pill.appendChild(Object.assign(document.createElement('span'), { className: 'forgo-combo-pill-text', textContent: label }));
  const x = document.createElement('button');
  x.type = 'button';
  x.tabIndex = -1;
  x.className = 'forgo-combo-pill-x';
  x.textContent = '\u00d7';
  x.setAttribute('aria-label', 'Remove ' + label);
  x.onclick = e => { e.stopPropagation(); onRemove(val); };
  pill.appendChild(x);
  return pill;
}

/**
 * Mirror a multi-value control into its form value and validity.
 *   joinWith == null → one FormData entry per value under the host's `name`
 *   joinWith string  → a single joined string
 * The values are also stored as restore state (see _comboParseState).
 * `required` with no values → valueMissing, anchored to `anchor`.
 */
export function _comboFormSync(host, internals, values, anchor, joinWith) {
  let value;
  if (joinWith == null) {
    value = new FormData();
    const name = host.getAttribute('name') || '';
    for (const v of values) value.append(name, v);
  } else {
    value = values.join(joinWith);
  }
  internals.setFormValue(value, JSON.stringify(values));
  if (host.hasAttribute('required') && !values.length)
    internals.setValidity({ valueMissing: true }, 'Please add at least one value.', anchor);
  else
    internals.setValidity({});
}

/** Restore state written by _comboFormSync → array of values. */
export function _comboParseState(state) {
  try { const v = JSON.parse(state); return Array.isArray(v) ? v.map(String) : []; }
  catch { return []; }
}

/** Create a chevron-down icon element */
export function _comboChevron() {
  const el = document.createElement('forgo-icon');
  el.setAttribute('name', 'chevron-down');
  el.setAttribute('size', 'sm');
  el.className = 'forgo-combo-chevron';
  return el;
}

/** A custom trigger's disabled state: out of the tab order, aria-disabled,
    popup closed (`close()`), and never left holding focus. */
export function _comboSyncTrigger(host, trigger, disabled, close) {
  trigger.tabIndex = disabled ? -1 : 0;
  if (!disabled) { trigger.removeAttribute('aria-disabled'); return; }
  trigger.setAttribute('aria-disabled', 'true');
  close();
  if (host.shadowRoot.activeElement === trigger) trigger.blur();
}
