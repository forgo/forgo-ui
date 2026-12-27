import { readingAt, scrollerOf, watchReading } from '../../src/shared/reading.js';
import { suite } from '../harness/core.js';

suite('shared/reading', ({ test }) => {
  test('the last section past the line; the first before any is; the last of all at the end', async ({ expect }) => {
    await expect([readingAt([-50, 80, 400], 100), readingAt([200, 300], 100), readingAt([-50, 80, 400], 100, true), readingAt([], 100)]).toEqual([1, 0, 2, -1]);
  });

  test('follows the scrolling, through a shadow root; a held one stays until the reader scrolls on; stop() stops', async ({ mount, expect }) => {
    const host = await mount('<div style="width:200px"></div>');
    host.attachShadow({ mode: 'open' }).innerHTML = '<div style="height:200px;overflow:auto"><slot></slot><div style="height:200px"></div></div>';
    host.innerHTML = '<i style="display:block;height:300px" id=a></i><i style="display:block;height:300px" id=b></i><i style="display:block;height:60px" id=c></i>';
    const scroller = host.shadowRoot.firstElementChild, all = [...host.children], said = [];
    await expect(scrollerOf(all[0]) === scroller).toBe(true);
    const reading = watchReading(() => all, s => said.push(s.id));
    reading.update();
    scroller.scrollTop = 280;
    await expect(() => said.join('')).toBe('ab');
    reading.hold(all[2]);
    scroller.scrollTop = 290;
    await new Promise(r => setTimeout(r, 60));
    await expect(said.join('')).toBe('abc');
    document.dispatchEvent(new Event('wheel'));
    scroller.scrollTop = 295;
    await expect(() => said.join('')).toBe('abcb');
    scroller.scrollTop = 9999;
    await expect(() => said.join('')).toBe('abcbc');
    reading.stop();
    scroller.scrollTop = 0;
    await new Promise(r => setTimeout(r, 60));
    await expect(said.join('')).toBe('abcbc');
  });
});
