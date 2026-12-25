/**
 * A level rule for <forgo-meter> / <forgo-progress>: when its condition holds,
 * it colors, labels and names the gauge. Rules apply in order and the later
 * one wins, property by property — so rules compose (a base rule, then an
 * override), and overlaps resolve predictably.
 *
 *   <forgo-meter aria-label="CPU" value="92" max="100">
 *     <forgo-level when="value < 60" intent="success" name="ok"></forgo-level>
 *     <forgo-level when="60 <= value < 85" intent="warn" label="Busy" name="busy"></forgo-level>
 *     <forgo-level when="value >= 85" intent="danger" label="Critical" name="critical"></forgo-level>
 *   </forgo-meter>
 *
 * Renders nothing itself.
 *
 * @tag forgo-level
 * @attr {string} when - The condition, as a CSS media-query range: "value < 60", "60 <= value < 85", "percent >= 90" (value / percent / ratio). No when = always.
 * @attr {'neutral'|'accent'|'success'|'warn'|'danger'} intent - What the level means; colors the gauge.
 * @attr {string} color - Any CSS color instead of an intent's.
 * @attr {string} label - Added to the announced value: "92% — Critical".
 * @attr {string} name - Exposes :state(level-<name>) on the gauge, for CSS.
 */
import { ForgoBase, css } from '../base.js';

const styles = css`:host { display: none; }`;

export class ForgoLevel extends ForgoBase {
  constructor() {
    super();
    this.createShadow(styles);
  }
}

if (!customElements.get('forgo-level')) customElements.define('forgo-level', ForgoLevel);
