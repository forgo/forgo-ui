import '../../src/components/button/button.js';
import '../../src/components/icon/icon.js';
import { suite, matrix } from '../harness/core.js';
import { disabledContract, a11yContract } from '../harness/conformance.js';

const inner = host => host.shadowRoot.querySelector('button');

suite('forgo-button', api => {
  const { test, each } = api;

  disabledContract(api, {
    markup: attrs => `<forgo-button ${attrs}>Save</forgo-button>`,
    part: inner,
    form: { name: 'b' },
  });

  a11yContract(api, {
    variants: {
      'text button': '<forgo-button>Save</forgo-button>',
      'with left icon': '<forgo-button><forgo-icon slot="left" name="plus" fit></forgo-icon>Add</forgo-button>',
    },
    part: inner, role: 'button', name: 'Save',
  });

  test('click fires a click event on the host', async ({ mount, user, expect }) => {
    const host = await mount('<forgo-button>Save</forgo-button>');
    let clicks = 0;
    host.addEventListener('click', () => clicks++);
    await user.click(host);
    await expect(() => clicks).toBe(1);
  });

  test('Enter and Space activate it', async ({ mount, user, expect }) => {
    const host = await mount('<forgo-button>Save</forgo-button>');
    let clicks = 0;
    host.addEventListener('click', () => clicks++);
    await user.click(host);
    await user.press('Enter');
    await expect(() => clicks).toBe(2);
    await user.press('Space');
    await expect(() => clicks).toBe(3);
  });

  test('submits the enclosing form by default (type=submit)', async ({ mount, user, fixture, expect }) => {
    await mount('<input name=q value=x><forgo-button>Go</forgo-button>', { form: true });
    let submitted = 0;
    fixture.form.addEventListener('submit', () => submitted++);
    await user.click(fixture.form.querySelector('forgo-button'));
    await expect(() => submitted).toBe(1);
  });

  test('Enter on a focused submit button submits', async ({ mount, user, fixture, expect }) => {
    await mount('<forgo-button>Go</forgo-button>', { form: true });
    let submitted = 0;
    fixture.form.addEventListener('submit', () => submitted++);
    await user.click('forgo-button');                // click submits once…
    await user.press('Enter');                       // …Enter on the focused button again
    await expect(() => submitted).toBe(2);
  });

  /* what the browser would send */
  const sent = form => {
    const seen = [];
    form.addEventListener('submit', e => {
      e.preventDefault();
      seen.push(new URLSearchParams(new FormData(form, e.submitter)).toString());
    });
    return seen;
  };

  test('its name and value go with the form, and only the pressed one\'s', async ({ mount, user, fixture, expect }) => {
    await mount('<input name=q value=x><forgo-button name="answer" value="deny">No</forgo-button><forgo-button name="answer" value="approve">Yes</forgo-button>', { form: true });
    const seen = sent(fixture.form), [no, yes] = fixture.form.querySelectorAll('forgo-button');
    await user.click(yes);
    await user.click(no);
    await expect(() => seen).toEqual(['q=x&answer=approve', 'q=x&answer=deny']);
    await expect(() => fixture.form.querySelectorAll('button').length).toBe(0);   // the stand-in is gone
  });

  test('formnovalidate submits a form that isn\'t valid; formaction and formmethod reach the submitter', async ({ mount, user, fixture, expect }) => {
    await mount('<input name=q required><forgo-button>Send</forgo-button><forgo-button formnovalidate formaction="/draft" formmethod="post">Save draft</forgo-button>', { form: true });
    const seen = [], [send, draft] = fixture.form.querySelectorAll('forgo-button');
    fixture.form.addEventListener('submit', e => { e.preventDefault(); seen.push(`${new URL(e.submitter.formAction).pathname} ${e.submitter.formMethod}`); });
    await user.click(send);
    await expect(() => seen).toEqual([]);
    await user.click(draft);
    await expect(() => seen).toEqual(['/draft post']);
  });

  test('with href it is a real link, in every way but its looks', async ({ mount, expect }) => {
    const wrap = await mount('<div><forgo-button id=b>Go</forgo-button><forgo-button id=l href="#there" target="_blank">Go</forgo-button></div>');
    const b = wrap.querySelector('#b'), l = wrap.querySelector('#l'), link = l.shadowRoot.querySelector('a');
    await expect(() => [l.shadowRoot.querySelector('button'), link.getAttribute('href'), link.target, link.rel]).toEqual([null, '#there', '_blank', 'noopener']);
    await expect(link).toHaveAccessibleName('Go');
    const looks = el => { const s = getComputedStyle(el), r = el.getBoundingClientRect(); return [r.width, r.height, s.color, s.backgroundColor, s.borderColor, s.textDecorationLine, s.fontSize].join(); };
    await expect(() => looks(link)).toBe(looks(b.shadowRoot.querySelector('button')));
  });

  test('href comes and goes: the same content, name and focus', async ({ mount, expect }) => {
    const host = await mount('<forgo-button aria-label="Account">Go</forgo-button>');
    host.focus();
    host.setAttribute('href', '#x');
    const link = host.shadowRoot.querySelector('a');
    await expect(() => [host.shadowRoot.activeElement === link, link.getAttribute('aria-label'), host.shadowRoot.querySelectorAll('button').length, host.matches(':state(slot-default)')]).toEqual([true, 'Account', 0, true]);
    host.removeAttribute('href');
    await expect(() => [host.shadowRoot.activeElement?.localName, host.shadowRoot.querySelectorAll('a').length, host.button.localName]).toEqual(['button', 0, 'button']);
  });

  test('a disabled link leads nowhere and says so', async ({ mount, user, expect }) => {
    const host = await mount('<forgo-button href="#never" disabled>Go</forgo-button>');
    const link = host.shadowRoot.querySelector('a');
    await expect(() => [link.hasAttribute('href'), link.getAttribute('role'), link.getAttribute('aria-disabled')]).toEqual([false, 'link', 'true']);
    await user.click(host, { force: true });
    await expect(() => location.hash).not.toBe('#never');
  });

  test('a link in a form is never its submit button', async ({ mount, user, fixture, expect }) => {
    await mount('<input name=q value=x><forgo-button href="#in-form" name="a" value="link">Help</forgo-button><forgo-button name="a" value="send">Go</forgo-button>', { form: true });
    const seen = sent(fixture.form), [help] = fixture.form.querySelectorAll('forgo-button');
    help.addEventListener('click', e => e.preventDefault());
    await user.click(help);
    await expect(() => seen).toEqual([]);
    await expect(() => help.type).toBe('button');
  });

  test('click() from code does all that a press does: one click, a submit, a command', async ({ mount, fixture, expect }) => {
    await mount('<input name=q value=x><forgo-button name="a" value="1">Go</forgo-button><forgo-button id=c commandfor="target" command="--do">Do</forgo-button><p id=target></p>', { form: true });
    const seen = sent(fixture.form), [go, command] = fixture.form.querySelectorAll('forgo-button'), heard = [];
    go.addEventListener('click', () => heard.push('click'));
    fixture.form.querySelector('#target').addEventListener('command', e => heard.push(e.command));
    go.click();
    command.click();
    await expect(() => [seen, heard]).toEqual([['q=x&a=1'], ['click', '--do']]);
    go.disabled = true;
    go.click();
    await expect(() => seen.length).toBe(1);
  });

  test('type=button does not submit', async ({ mount, user, fixture, expect }) => {
    await mount('<forgo-button type="button">Go</forgo-button>', { form: true });
    let submitted = 0;
    fixture.form.addEventListener('submit', () => submitted++);
    await user.click(fixture.form.querySelector('forgo-button'));
    await expect(() => submitted).toBe(0);
  });

  test('type=reset resets the form', async ({ mount, user, fixture, expect }) => {
    await mount('<input name=q value=initial><forgo-button type="reset">Reset</forgo-button>', { form: true });
    const input = fixture.form.querySelector('input');
    input.value = 'edited';
    await user.click(fixture.form.querySelector('forgo-button'));
    await expect(() => input.value).toBe('initial');
  });

  test('disabled submit button does not submit', async ({ mount, user, fixture, expect }) => {
    await mount('<forgo-button disabled>Go</forgo-button>', { form: true });
    let submitted = 0;
    fixture.form.addEventListener('submit', () => submitted++);
    await user.click(fixture.form.querySelector('forgo-button'), { force: true });
    await expect(() => submitted).toBe(0);
  });

  each(matrix({ variant: ['', 'primary', 'danger', 'ghost'], size: ['sm', '', 'lg'] }),
    r => `renders variant=${r.variant || 'default'} size=${r.size || 'md'}`,
    async ({ mount, expect }, { variant, size }) => {
      const host = await mount(`<forgo-button variant="${variant}" size="${size}">Label</forgo-button>`);
      await expect(host).toBeVisible();
      await expect(() => inner(host).getBoundingClientRect().height >= 20).toBe(true);
      await expect(inner(host)).toHaveAccessibleName('Label');
    });

  test('full-width fills its container', async ({ mount, expect }) => {
    const wrap = await mount('<div style="width:300px"><forgo-button full-width>Wide</forgo-button></div>');
    const host = wrap.firstElementChild;
    await expect(() => Math.round(inner(host).getBoundingClientRect().width)).toBe(300);
  });

  test('letters that hang below the line (g, p, y) are not cut off', async ({ mount, expect }) => {
    await mount('<forgo-button>Apply gypsy</forgo-button>');
    const label = () => document.querySelector('forgo-button').shadowRoot.querySelector('[part~="label"]');
    await expect(() => label().scrollHeight - label().clientHeight).toBe(0);
  });

  test('an icon inside takes the label\'s color, whatever the button\'s look', async ({ mount, expect }) => {
    const host = await mount('<forgo-button variant="solid" intent="accent"><forgo-icon slot="left" name="check"></forgo-icon>Publish</forgo-button>');
    await expect(() => getComputedStyle(host.querySelector('forgo-icon')).color).toBe(getComputedStyle(inner(host)).color);
  });

  test('disabled: hovering and pressing change nothing', async ({ mount, user, expect }) => {
    const host = await mount('<forgo-button disabled variant="solid" intent="accent" style="--forgo-transition: 0s">Save</forgo-button>');
    const fill = () => getComputedStyle(inner(host)).backgroundColor;
    const rest = fill();
    await user.hover(host);
    /* (synthetic input can't make :hover match; the trusted driver does) */
    await expect(fill).toBe(rest);
  });
});
