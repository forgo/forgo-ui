import { syncLink } from '../../src/shared/link.js';
import { suite } from '../harness/core.js';

const host = attrs => { const el = document.createElement('div'); for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v); return el; };
const said = link => Object.fromEntries([...link.attributes].map(a => [a.name, a.value]));

suite('shared-link', ({ test }) => {
  test('the host\'s attributes, and nothing it doesn\'t have', async ({ expect }) => {
    const link = document.createElement('a');
    syncLink(link, host({ href: '/x' }));
    await expect(said(link)).toEqual({ href: '/x' });
    syncLink(link, host({ href: '/y', target: '_blank', download: 'a.csv' }));
    await expect(said(link)).toEqual({ href: '/y', target: '_blank', download: 'a.csv', rel: 'noopener' });
    syncLink(link, host({ href: '/x' }));
    await expect(said(link)).toEqual({ href: '/x' });
  });

  test('off: it leads nowhere and says so', async ({ expect }) => {
    const link = document.createElement('a');
    syncLink(link, host({ href: '/x' }), true);
    await expect(said(link)).toEqual({ role: 'link', 'aria-disabled': 'true' });
    syncLink(link, host({ href: '/x' }));
    await expect(said(link)).toEqual({ href: '/x' });
  });
});
