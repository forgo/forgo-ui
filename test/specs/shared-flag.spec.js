import { flagMark, flagOf, flagsShow } from '../../src/shared/flag.js';
import { suite } from '../harness/core.js';

suite('shared/flag', ({ test }) => {
  test('a flag is its two letters; anything else has none', async ({ expect }) => {
    await expect([flagOf('GB'), flagOf('US'), flagOf('gb'), flagOf('+800'), flagOf(null)]).toEqual(['🇬🇧', '🇺🇸', '', '', '']);
  });
  test('where flags can’t be drawn, the letters stand in a box; both are decoration', async ({ expect }) => {
    await expect(typeof flagsShow()).toBe('boolean');
    const flag = flagMark('GB', { flags: true }), letters = flagMark('GB', { flags: false });
    await expect([flag.dataset.country, !!flag.querySelector('svg'), letters.textContent, letters.classList.contains('letters'), flag.getAttribute('aria-hidden'), letters.getAttribute('aria-hidden')]).toEqual(['GB', true, 'GB', true, 'true', 'true']);
  });
  test('a drawn flag stands in the middle of its picture, and all of it is there', async ({ expect }) => {
    if (!flagsShow()) return;                                 // no flags in this system's fonts
    for (const country of ['US', 'FR', 'GB', 'NP']) {
      const svg = flagMark(country, { flags: true }).querySelector('svg'), image = new Image(), w = 200, h = 200;
      svg.setAttribute('width', w); svg.setAttribute('height', h); svg.setAttribute('viewBox', '-10 -10 120 120');         // some room around it, to see it all
      image.src = `data:image/svg+xml,${encodeURIComponent(new XMLSerializer().serializeToString(svg))}`;
      await image.decode();
      const pen = Object.assign(document.createElement('canvas'), { width: w, height: h }).getContext('2d');
      pen.drawImage(image, 0, 0, w, h);
      const dots = pen.getImageData(0, 0, w, h).data;
      let top = h, bottom = -1, left = w, right = -1;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (dots[(y * w + x) * 4 + 3] > 60) { top = Math.min(top, y); bottom = Math.max(bottom, y); left = Math.min(left, x); right = Math.max(right, x); }
      await expect([country, Math.abs(top - (h - 1 - bottom)) <= 4, top > 0 && left > 0 && right < w - 1]).toEqual([country, true, true]);
    }
  });
});
