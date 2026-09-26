/**
 * Fixture — a fresh sandbox per test, plus leak cleanup.
 *
 * Components append floating panels to <body>, the focus trap inerts body
 * siblings, toasts create containers… cleanup() snapshots <body>'s children
 * before the test and removes anything added since, clears `inert`, and
 * restores focus/scroll so every test starts from the same state (which is
 * what makes rewind-by-replay deterministic).
 */
import { nextFrame } from './core.js';

export function createFixture() {
  const before = new Set(document.body.children);
  const root = document.createElement('div');
  root.setAttribute('data-forgo-fixture', '');
  document.body.appendChild(root);

  return {
    root,

    /**
     * Render markup (test-authored, trusted) and resolve with the first element.
     *   mount('<forgo-checkbox>A</forgo-checkbox>')
     *   mount('<forgo-input name=q>', { form: true })  → wrapped in <form>; el.form is set
     * Waits for any forgo-* elements to upgrade and one frame to settle.
     */
    async mount(markup, opts = {}) {
      let host = root;
      if (opts.form) {
        host = document.createElement('form');
        host.noValidate = !!opts.noValidate;
        host.addEventListener('submit', e => e.preventDefault());
        root.appendChild(host);
      }
      const tpl = document.createElement('template');
      tpl.innerHTML = markup.trim();
      const first = tpl.content.firstElementChild;
      host.appendChild(tpl.content);
      const tags = new Set([...root.querySelectorAll('*')]
        .map(n => n.localName).filter(n => n.includes('-')));
      await Promise.all([...tags].map(t => customElements.whenDefined(t)));
      await nextFrame();
      return first;
    },

    /** The <form> wrapping the most recent `mount(…, { form: true })`. */
    get form() { return root.querySelector('form'); },

    async cleanup() {
      root.remove();
      for (const el of [...document.body.children]) {
        if (!before.has(el)) el.remove();
        else el.inert = false;
      }
      document.activeElement?.blur?.();
      window.scrollTo(0, 0);
      await nextFrame();
    },
  };
}
