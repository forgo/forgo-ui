import { slotHasText, slotText, slotHasContent, trackSlots } from '../../src/shared/slots.js';
import { suite } from '../harness/core.js';

suite('shared/slots', ({ test }) => {
  test('slotHasText / slotText see assigned nodes, not fallback', async ({ mount, expect }) => {
    await mount('<div id=a>  Hello   <b>world</b> </div><div id=b>   </div>');
    const slotOf = id => {
      const host = document.getElementById(id);
      const root = host.attachShadow({ mode: 'open' });
      root.innerHTML = '<slot>fallback</slot>';
      return root.querySelector('slot');
    };
    const a = slotOf('a'), b = slotOf('b');
    await expect(() => [slotHasText(a), slotText(a), slotHasText(b), slotText(b)]).toEqual([true, 'Hello world', false, '']);
  });

  test('slotHasContent counts elements too; trackSlots keeps :state(slot-*) current', async ({ mount, expect }) => {
    if (!customElements.get('x-slot-probe')) customElements.define('x-slot-probe', class extends HTMLElement {
      constructor() {
        super();
        this.i = this.attachInternals();
        this.attachShadow({ mode: 'open' }).innerHTML = '<slot name="left"></slot><slot></slot>';
      }
      connectedCallback() { this.update ||= trackSlots(this, this.i); }
    });
    const el = await mount('<x-slot-probe><i slot="left"></i></x-slot-probe>');
    const left = el.shadowRoot.querySelector('slot[name=left]');
    await expect(() => [slotHasContent(left), slotHasText(left), el.matches(':state(slot-left)'), el.matches(':state(slot-default)')]).toEqual([true, false, true, false]);
    el.append('text');
    await expect(() => el.matches(':state(slot-default)')).toBe(true);
    el.lastChild.textContent = '   ';
    await expect(() => el.matches(':state(slot-default)')).toBe(false);
    el.querySelector('i').remove();
    await expect(() => el.matches(':state(slot-left)')).toBe(false);
  });
});
