/**
 * forgo-ui — barrel entry point.
 *
 * Side-effect-imports every component (registering its custom element) and
 * re-exports the non-element APIs (modal/toast helpers, icon + utility
 * functions). Unlike the host app's shim, this module sets NO globals on
 * `window` — the library stays clean; legacy globals are the consumer's
 * concern.
 *
 * Per-component consumption stays free: importing a single component file
 * (e.g. `forgo-ui/components/button/button.js`) never pulls this barrel or
 * the shared positioning engine unless that component needs it.
 */

/* ── element registrations (side effects) ────────────────────────── */
import './components/icon/icon.js';
import './components/icon-button/icon-button.js';
import './components/button/button.js';
import './components/tabs/tab.js';
import './components/tabs/tabs-line.js';
import './components/tabs/tabs-box.js';
import './components/tabs/tabs-folder.js';
import './components/checkbox/checkbox.js';
import './components/segmented/segmented.js';
import './components/switch/switch.js';
import './components/slider/slider.js';
import './components/radio-group/radio-group.js';
import './components/tooltip/tooltip.js';
import './components/popover/popover.js';
import './components/menu/menu.js';
import './components/menu/context-menu.js';
import './components/toolbar/toolbar.js';
import './components/tree/tree.js';
import './components/scroll-area/scroll-area.js';
import './components/splitter/splitter.js';
import './components/layout/layout.js';
import './components/file-drop/file-drop.js';
import './components/color-picker/color-picker.js';
import './components/color-picker/color-swatch.js';
import './components/input/input.js';
import './components/prose/prose.js';
import './components/kbd/kbd.js';
import './components/card/card.js';
import './components/table/table.js';
import './components/nav/nav.js';
import './components/nav/nav-group.js';
import './components/form-field/form-field.js';
import './components/spinner/spinner.js';
import './components/skeleton/skeleton.js';
import './components/avatar/avatar.js';
import './components/avatar/avatar-group.js';
import './components/breadcrumbs/breadcrumbs.js';
import './components/pagination/pagination.js';
import './components/steps/steps.js';
import './components/steps/step.js';
import './components/empty/empty.js';
import './components/calendar/calendar.js';
import './components/textarea/textarea.js';
import './components/number-field/number-field.js';
import './components/phone-input/phone-input.js';
import './components/pin-input/pin-input.js';
import './components/select/select.js';
import './components/multiselect/multiselect.js';
import './components/tags/tags.js';
import './components/creatable/creatable.js';
import './components/combobox/combobox.js';
import './components/command/command.js';
import './components/drawer/drawer.js';
import './components/toast/toast.js';
import './components/accordion/accordion.js';
import './components/badge/badge.js';
import './components/indicator/indicator.js';
import './components/alert/alert.js';
import './components/progress/progress.js';
import './components/copy-button/copy-button.js';
import './components/code/code.js';
import './components/code-editor/code-editor.js';
import './components/date-picker/date-picker.js';
import './components/date-picker/time-picker.js';
import './components/date-picker/datetime-picker.js';

/* ── the fields a table's cells and filters use ───────────────────── */
import './fields.js';

/* ── non-element APIs ─────────────────────────────────────────────── */
export { ForgoModal, ForgoConfirm, ForgoPrompt } from './components/modal/modal.js';
export { ForgoToast } from './components/toast/toast.js';
export { ForgoTable } from './components/table/table.js';
export { useFields } from './shared/fields.js';
export { renderIcon } from './components/icon/registry.js';
export { addIcons, loadIcons, drawIcon } from './components/icon/draw.js';
export { cutTextTooltips } from './shared/cut-text.js';
export { esc } from './shared/escape.js';
export { position, autoUpdate, floatingParent, scrollParents } from './shared/positioning.js';
