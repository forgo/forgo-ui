/**
 * characters.js — the detail work of a look: how buttons are lit, how fields are drawn, how a chosen
 * row is marked. Variables only, so a look works for one component alone, and inside anyone's
 * shadow DOM (docs only; no DOM).
 *
 *   CHARACTERS   name → { say, shapes, contrasts, moods, types?, vars(theme) → { '--forgo-…': value } }
 *                shapes, contrasts, moods, types: what it suits; chance picks only from those
 *
 * What stays the same in all of them: control heights, centered text, a clear focus ring, a clear edge
 * on what must be found (a checkbox), and popups that stand out from what's behind them.
 */
const see = (color, by) => `color-mix(in srgb, var(--forgo-${color}) ${by}%, transparent)`;
const step = by => `color-mix(in oklab, var(--forgo-fg) ${by}%, var(--forgo-bg))`;
const both = (light, dark) => `light-dark(${light}, ${dark})`;
const black = a => `rgb(0 0 0 / ${a})`, white = a => `rgb(255 255 255 / ${a})`;
const ANY = ['soft', 'balanced', 'bold'];

export const CHARACTERS = {
  Plain: { say: 'Thin edges, quiet fills', shapes: ['square', 'soft', 'round', 'pill'], contrasts: ANY, moods: ['quiet', 'tinted', 'vivid'], vars: () => ({}) },

  Flat: {
    say: 'No edges: tone alone tells things apart', shapes: ['soft', 'round', 'pill'], contrasts: ['soft', 'balanced'], moods: ['quiet', 'tinted', 'vivid'],
    vars: ({ on }) => ({
      /* page, panel, popup: three steps, so nothing needs a line */
      '--forgo-panel-bg': step(5), '--forgo-panel-border': 'transparent',
      '--forgo-popup-bg': both('color-mix(in oklab, white 80%, var(--forgo-bg))', step(14)), '--forgo-popup-border': 'transparent',
      '--forgo-popup-shadow': `0 10px 32px ${both(black(0.16), black(0.55))}, 0 2px 8px ${both(black(0.08), black(0.35))}`,
      '--forgo-button-plain-bg': see('fg', 9), '--forgo-button-plain-bg-hover': see('fg', 15), '--forgo-button-plain-border': 'transparent', '--forgo-button-plain-border-hover': 'transparent',
      '--forgo-button-weight': '600', '--forgo-icon-button-bg-hover': see('fg', 10),
      /* see-through, so a field shows on the page, a panel and a popup alike; focus draws a line under it */
      '--forgo-field-bg': see('fg', 8), '--forgo-field-border': 'transparent', '--forgo-field-border-focus': 'transparent',
      '--forgo-field-ring': 'inset 0 -2px 0 var(--forgo-accent)',
      '--forgo-field-shadow-invalid': 'inset 0 -2px 0 var(--forgo-danger)', '--forgo-field-ring-invalid': 'inset 0 -3px 0 var(--forgo-danger)',
      '--forgo-code-editor-bg': step(7),
      '--forgo-row-radius': '6px', '--forgo-row-inset': '4px', '--forgo-row-bg-highlighted': see('fg', 9),
      '--forgo-row-bg-selected': 'var(--forgo-accent)', '--forgo-row-fg-selected': on, '--forgo-row-bg-selected-highlighted': 'color-mix(in oklab, black 14%, var(--forgo-accent))',
      '--forgo-match-bg': 'transparent', '--forgo-match-weight': '700', '--forgo-match-decoration': 'underline',
      '--forgo-track-bg': see('fg', 14),
      '--forgo-switch-bg': see('fg', 24), '--forgo-switch-border': 'transparent', '--forgo-switch-thumb': both('white', 'var(--forgo-fg)'),
      '--forgo-segmented-bg': see('fg', 8), '--forgo-segmented-bg-selected': 'var(--forgo-accent)', '--forgo-segmented-fg-selected': on, '--forgo-segmented-shadow-selected': 'none',
      '--forgo-tab-track-bg': see('fg', 8), '--forgo-tab-track-bg-selected': 'var(--forgo-accent)', '--forgo-tab-track-fg-selected': on, '--forgo-tab-shadow-selected': 'none',
      '--forgo-tab-indicator-size': '3px',
      '--forgo-badge-soft-border': 'transparent', '--forgo-alert-soft-border': 'transparent', '--forgo-alert-edge-width': '0px',
      '--forgo-toast-bg': both('color-mix(in oklab, white 80%, var(--forgo-bg))', step(14)),
      '--forgo-file-drop-bg': see('fg', 5), '--forgo-file-drop-border': 'transparent', '--forgo-date-picker-shadow-today': 'inset 0 -2px 0 var(--forgo-accent)',
    }),
  },

  Tactile: {
    say: 'Lit from above: things rise, sink and click', shapes: ['soft', 'round', 'pill'], contrasts: ['balanced'], moods: ['quiet', 'tinted', 'vivid'],
    vars: () => {
      const lip = `inset 0 1px 0 ${both(white(0.55), white(0.2))}`, well = `inset 0 1px 3px ${both(black(0.2), black(0.6))}, 0 1px 0 ${both(white(0.8), white(0.07))}`;
      const raised = `${lip}, 0 1px 2px ${both(black(0.18), black(0.55))}, 0 2px 5px ${both(black(0.08), black(0.3))}`;
      const metal = 'linear-gradient(#ffffff, #d3d8e2)';
      return {
        '--forgo-button-finish': `linear-gradient(${both(white(0.24), white(0.16))}, transparent 45%, ${both(black(0.07), black(0.16))})`,
        '--forgo-button-finish-active': `linear-gradient(${black(0.2)}, ${black(0.05)})`,
        '--forgo-button-shadow': raised, '--forgo-button-shadow-hover': `${lip}, 0 1px 2px ${both(black(0.22), black(0.55))}, 0 4px 10px ${both(black(0.12), black(0.4))}`,
        '--forgo-button-shadow-active': `inset 0 2px 5px ${both(black(0.3), black(0.6))}`, '--forgo-button-press': 'translateY(1px)', '--forgo-button-weight': '600',
        '--forgo-button-plain-bg': both('color-mix(in oklab, white 70%, var(--forgo-surface))', step(15)), '--forgo-button-plain-bg-hover': both('white', step(20)),
        '--forgo-button-plain-border': both(step(22), 'color-mix(in oklab, black 45%, var(--forgo-bg))'),
        /* what you type in is pressed into the page */
        '--forgo-field-bg': both('color-mix(in oklab, white 65%, var(--forgo-bg))', 'color-mix(in oklab, black 34%, var(--forgo-bg))'),
        '--forgo-field-border': both(step(22), step(16)), '--forgo-field-shadow': well,
        '--forgo-field-ring': `0 0 0 2px var(--forgo-accent), ${well}`,
        '--forgo-panel-finish': `linear-gradient(${both(white(0.7), white(0.05))}, transparent 90px)`,
        '--forgo-panel-shadow': `${lip}, 0 1px 3px ${both(black(0.1), black(0.5))}, 0 6px 18px ${both(black(0.05), black(0.25))}`,
        '--forgo-popup-bg': both('white', step(11)), '--forgo-popup-border': both(step(20), step(22)),
        '--forgo-popup-shadow': `${lip}, 0 2px 6px ${both(black(0.12), black(0.5))}, 0 14px 36px ${both(black(0.16), black(0.6))}`,
        /* chosen: pushed in, and it stays in */
        '--forgo-row-radius': '5px', '--forgo-row-inset': '4px', '--forgo-row-bg-highlighted': see('fg', 9),
        '--forgo-row-bg-selected': see('accent', 16), '--forgo-row-shadow-selected': `inset 0 1px 3px ${both(black(0.22), black(0.6))}`,
        '--forgo-mark-bg': both('white', 'color-mix(in oklab, black 34%, var(--forgo-bg))'), '--forgo-mark-shadow': `inset 0 1px 2px ${both(black(0.2), black(0.6))}`, '--forgo-mark-shadow-checked': raised,
        '--forgo-switch-shadow': `inset 0 1px 4px ${both(black(0.3), black(0.6))}`, '--forgo-switch-thumb-finish': metal, '--forgo-switch-thumb-shadow': `0 1px 3px ${black(0.5)}`,
        '--forgo-track-bg': both(step(13), 'color-mix(in oklab, black 34%, var(--forgo-bg))'), '--forgo-track-shadow': `inset 0 1px 2px ${both(black(0.25), black(0.6))}`,
        '--forgo-track-finish': `linear-gradient(${white(0.35)}, transparent 60%)`,
        '--forgo-slider-track-h': '6px', '--forgo-slider-thumb-border': both(step(35), black(0.7)), '--forgo-slider-thumb-border-width': '1px',
        '--forgo-slider-thumb-finish': `repeating-linear-gradient(90deg, ${black(0.35)} 0 1px, transparent 1px 3px) center / 7px 6px no-repeat, ${metal}`,
        '--forgo-slider-thumb-shadow': `0 1px 4px ${black(0.45)}`,
        '--forgo-segmented-shadow': well, '--forgo-segmented-bg': both(step(11), 'color-mix(in oklab, black 34%, var(--forgo-bg))'),
        '--forgo-segmented-bg-selected': both('white', step(18)), '--forgo-segmented-finish-selected': `linear-gradient(${both(white(0.6), white(0.12))}, transparent)`, '--forgo-segmented-shadow-selected': raised,
        '--forgo-tab-track-shadow': well, '--forgo-tab-track-bg': both(step(11), 'color-mix(in oklab, black 34%, var(--forgo-bg))'),
        '--forgo-tab-track-bg-selected': both('white', step(18)), '--forgo-tab-shadow-selected': raised,
      };
    },
  },

  Print: {
    say: 'Rules and small capitals, like a good newspaper', shapes: ['square'], contrasts: ['balanced', 'bold'], moods: ['quiet'], types: ['Book', 'Editorial', 'Slab', 'Humanist'],
    vars: () => {
      const caps = { case: 'uppercase', tracking: '0.07em' };
      return {
        '--forgo-ring': '0 0 0 2px var(--forgo-bg), 0 0 0 4px var(--forgo-fg)',
        '--forgo-button-case': caps.case, '--forgo-button-tracking': caps.tracking, '--forgo-button-text-scale': '0.88', '--forgo-button-weight': '600',
        '--forgo-button-plain-bg': 'transparent', '--forgo-button-plain-bg-hover': see('fg', 9), '--forgo-button-plain-border': 'var(--forgo-fg)', '--forgo-button-plain-border-hover': 'var(--forgo-fg)',
        /* one rule to write on */
        '--forgo-field-bg': 'transparent', '--forgo-field-border': 'var(--forgo-fg)', '--forgo-field-border-focus': 'var(--forgo-fg)', '--forgo-field-border-width': '0 0 1px', '--forgo-field-radius': '0px',
        '--forgo-field-ring': '0 2px 0 var(--forgo-accent)', '--forgo-field-shadow-invalid': '0 1px 0 var(--forgo-danger)', '--forgo-field-ring-invalid': '0 2px 0 var(--forgo-danger)',
        '--forgo-textarea-bg': 'repeating-linear-gradient(transparent 0 calc(1.5em - 1px), var(--forgo-border) calc(1.5em - 1px) 1.5em) 0 6px local',
        /* a double rule above, a thin one below */
        '--forgo-panel-bg': 'var(--forgo-bg)', '--forgo-panel-border': 'var(--forgo-fg)', '--forgo-panel-border-width': '3px 0 1px', '--forgo-panel-border-style': 'double none solid',
        '--forgo-drawer-border-width': '3px', '--forgo-drawer-border-style': 'double', '--forgo-alert-edge-width': '0px',
        '--forgo-popup-bg': 'var(--forgo-surface-sunken)', '--forgo-popup-border': 'var(--forgo-fg)', '--forgo-popup-shadow': 'none',
        '--forgo-row-shadow': 'inset 0 -1px 0 var(--forgo-border)', '--forgo-row-shadow-selected': 'inset 0 -2px 0 var(--forgo-fg)', '--forgo-row-bg-highlighted': see('fg', 8), '--forgo-tree-bg-selected': 'transparent',
        '--forgo-match-bg': 'transparent', '--forgo-match-decoration': 'underline', '--forgo-match-weight': '700',
        '--forgo-mark-radius': '0px', '--forgo-mark-border': 'var(--forgo-fg)', '--forgo-mark-border-width': '1px', '--forgo-mark-bg-checked': 'var(--forgo-fg)', '--forgo-checkbox-check': 'var(--forgo-bg)',
        '--forgo-switch-radius': '0px', '--forgo-switch-thumb-radius': '0px', '--forgo-switch-bg': 'transparent', '--forgo-switch-border': 'var(--forgo-fg)', '--forgo-switch-thumb': 'var(--forgo-fg)', '--forgo-switch-thumb-checked': 'var(--forgo-bg)',
        '--forgo-track-radius': '0px', '--forgo-track-bg': 'var(--forgo-border)', '--forgo-slider-fill-bg': 'var(--forgo-fg)', '--forgo-progress-fill-bg': 'var(--forgo-fg)',
        '--forgo-slider-track-h': '2px', '--forgo-slider-thumb-radius': '0px', '--forgo-slider-thumb-bg': 'var(--forgo-bg)', '--forgo-slider-thumb-shadow': 'none',
        '--forgo-segmented-bg': 'transparent', '--forgo-segmented-shadow': 'inset 0 0 0 1px var(--forgo-fg)', '--forgo-segmented-bg-selected': 'var(--forgo-fg)', '--forgo-segmented-fg-selected': 'var(--forgo-bg)', '--forgo-segmented-shadow-selected': 'none',
        '--forgo-segmented-case': caps.case, '--forgo-segmented-tracking': caps.tracking,
        '--forgo-tab-case': caps.case, '--forgo-tab-tracking': caps.tracking, '--forgo-tab-indicator-size': '3px', '--forgo-tabs-line-indicator': 'var(--forgo-fg)',
        '--forgo-tab-track-bg': 'transparent', '--forgo-tab-track-shadow': 'inset 0 0 0 1px var(--forgo-fg)', '--forgo-tab-track-bg-selected': 'var(--forgo-fg)', '--forgo-tab-track-fg-selected': 'var(--forgo-bg)', '--forgo-tab-shadow-selected': 'none',
        '--forgo-badge-radius': '0px', '--forgo-badge-case': caps.case, '--forgo-badge-tracking': '0.05em',
        '--forgo-file-drop-border-style': 'double', '--forgo-file-drop-border-width': '3px', '--forgo-file-drop-border': 'var(--forgo-fg)', '--forgo-file-drop-bg': 'transparent',
        '--forgo-date-picker-shadow-today': 'inset 0 -2px 0 var(--forgo-fg)',
      };
    },
  },
};
