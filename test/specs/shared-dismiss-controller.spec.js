import { DismissController } from '../../src/shared/dismiss-controller.js';
import { suite } from '../harness/core.js';

suite('shared/dismiss-controller', ({ test }) => {
  test('outside click and Escape dismiss while enabled; inside clicks do not', async ({ mount, user, expect }) => {
    const host = await mount('<div><button id=in>in</button></div><button id=out>out</button>');
    let n = 0;
    const d = new DismissController({ isInside: t => host.contains(t), onDismiss: () => n++ });
    d.enable();
    await user.click('#in');
    await expect(() => n).toBe(0);
    await user.click('#out');
    await user.press('Escape');
    await expect(() => n).toBe(2);
    d.disable();
    await user.click('#out');
    await user.press('Escape');
    await expect(() => n).toBe(2);
  });

  test('escape:false leaves Escape to the owner', async ({ mount, user, expect }) => {
    await mount('<button id=b>b</button>');
    let n = 0;
    const d = new DismissController({ isInside: () => false, onDismiss: () => n++, escape: false });
    d.enable();
    document.getElementById('b').focus();
    await user.press('Escape');
    d.destroy();
    await expect(() => n).toBe(0);
  });

  test('a group keeps one open: enabling one dismisses its peers', async ({ expect }) => {
    const log = [];
    const mk = name => new DismissController({ isInside: () => true, onDismiss: () => log.push(name), group: 'spec-group' });
    const a = mk('a'), b = mk('b'), c = new DismissController({ isInside: () => true, onDismiss: () => log.push('c'), group: 'other' });
    a.enable(); c.enable(); b.enable();
    await expect(() => log).toEqual(['a']);
    b.disable(); a.enable();
    await expect(() => log).toEqual(['a']);
    a.disable(); c.disable();
  });

  test('enable/disable are idempotent (no double listeners)', async ({ mount, user, expect }) => {
    await mount('<button id=out>out</button>');
    let n = 0;
    const d = new DismissController({ isInside: () => false, onDismiss: () => n++ });
    d.enable(); d.enable();
    await user.click('#out');
    d.disable(); d.disable();
    await expect(() => n).toBe(1);
  });

  test('the click that opens it does not close it, though it goes on to the document', async ({ mount, user, expect }) => {
    await mount('<button id=out>out</button>');
    let n = 0;
    const d = new DismissController({ isInside: () => false, onDismiss: () => n++ });
    document.getElementById('out').addEventListener('click', () => d.enable(), { once: true });
    await user.click('#out');
    await expect(() => n).toBe(0);
    await user.click('#out');
    await expect(() => n).toBe(1);
    d.destroy();
  });
});
