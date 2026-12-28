# forgo-ui

**Web components that take on your look.** More than 50 accessible elements in plain JavaScript modules: no framework, no build step, no dependencies.

![The same card, form, tabs, switches and alert in four themes: warm paper, dark glass, bold yellow, and a green terminal](docs/images/four-themes.png)

<p align="center"><sub>The same HTML, four times. Only the theme changes.</sub></p>

> [!NOTE]
> This is a release candidate. Names can still change before 1.0; [CHANGELOG.md](CHANGELOG.md) says when they do.

## Try it

Save this as `hello.html` and open it. That's all there is to install.

```html
<!doctype html>
<html lang="en">
<meta charset="utf-8">
<title>Hello</title>
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/forgo/forgo-ui@v0.4.0-rc.4/theme/default-theme.css">
<script type="module" src="https://cdn.jsdelivr.net/gh/forgo/forgo-ui@v0.4.0-rc.4/src/index.js"></script>

<forgo-button variant="solid" intent="accent" commandfor="hi" command="--show">Say hello</forgo-button>
<forgo-modal id="hi" heading="Hello!">You just used a web component.</forgo-modal>
</html>
```

**New to web components?** They are HTML tags that JavaScript teaches the browser. Once the script has loaded, `<forgo-button>` works wherever `<button>` does: in a plain page, or in what React, Vue, Svelte or your server renders.

## Why this one

- **It's yours to style.** A theme is about twenty CSS variables. Hover, focus, tints and readable text are worked out from them.
- **It's yours to take apart.** Each component works alone. Import one file and you get that one, or copy its folder with the shared files into your project.
- **Forms just work.** Fields submit, validate and reset inside a normal `<form>`, like the browser's own.
- **Everybody can use it.** Keyboard, screen readers, right-to-left text and reduced motion are tested for every component, not added later.
- **Nothing to keep up with.** What you read in `src/` is what runs. There is no `node_modules`, for you or for us.

## Install

Pick one:

<details open>
<summary><strong>From a CDN</strong>: nothing to download</summary>

Importing everything is easiest while you try things out. It is about 430 KB compressed, in 160 small files. For a real page, import only what you use:

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/forgo/forgo-ui@v0.4.0-rc.4/theme/default-theme.css">
<script type="module">
  import 'https://cdn.jsdelivr.net/gh/forgo/forgo-ui@v0.4.0-rc.4/src/components/button/button.js';
</script>
```

</details>

<details>
<summary><strong>Copy the files</strong>: works offline, and nothing changes behind your back</summary>

Take `src/` and `theme/` from a [release](https://github.com/forgo/forgo-ui/releases) and commit them:

```html
<link rel="stylesheet" href="/forgo-ui/theme/default-theme.css">
<script type="module" src="/forgo-ui/src/components/button/button.js"></script>
```

</details>

<details>
<summary><strong>With npm and a bundler</strong></summary>

It isn't on the npm registry yet. Install the release file:

```bash
npm install https://github.com/forgo/forgo-ui/releases/download/v0.4.0-rc.4/forgo-ui-0.4.0-rc.4.tgz
```

```js
import 'forgo-ui/theme.css';
import 'forgo-ui/components/button/button.js';   // or 'forgo-ui' for everything
```

There are no TypeScript types yet.

</details>

## Use it

**One vocabulary for all of them.** `intent` is what it means, `variant` is how loud it is, `size` is how big:

```html
<forgo-button variant="solid" intent="accent">Save</forgo-button>
<forgo-button variant="ghost" intent="danger">Delete</forgo-button>
<forgo-badge intent="success">Live</forgo-badge>
<forgo-card intent="warn" heading="Two loaves left">The next batch is on Friday.</forgo-card>
```

| Attribute | Values |
|---|---|
| `intent` | `neutral` `accent` `success` `warn` `danger`, or a word of your own |
| `variant` | `solid` `soft` `outline` `ghost` |
| `size` | `sm` `md` `lg` |
| `color` | any CSS color, instead of an intent |

**In a form**, they behave like the browser's fields:

```html
<form action="/subscribe" method="post">
  <forgo-form-field label="Email" hint="Only for receipts">
    <forgo-input name="email" type="email" required></forgo-input>
  </forgo-form-field>
  <forgo-button type="submit" variant="solid" intent="accent">Subscribe</forgo-button>
</form>
```

**From JavaScript**, some things are easier to call than to place:

```js
import { ForgoConfirm, ForgoToast } from 'forgo-ui';

if (await ForgoConfirm.show('Delete this shop?', { intent: 'danger' })) {
  ForgoToast.show('Deleted');
}
```

> [!TIP]
> A `forgo-table` that edits or filters uses the browser's own fields unless you give it ours: import `src/fields.js` beside it. Importing everything does that for you.

## Make it yours

Write the colors you see at rest, light first and dark second. The rest follows, and text on a color stays readable.

```css
:root {
  --forgo-accent: light-dark(#c2410c, #ff7a45);
  --forgo-surface: light-dark(#f6ece3, #201916);
  --forgo-radius-control: 10px;
  --forgo-density: 1.1;
}
```

- **Start from a finished theme.** [`theme/looks/`](theme/looks) has twelve, such as `dusk.css` and `terminal.css`. Load one after the default theme.
- **Start from all the variables.** [`theme/tokens.css`](theme/tokens.css) is the default theme. Copy it and change what you like.
- **Change one part.** Every component has its own variables, such as `--forgo-button-bg`. [`theme/tokens.json`](theme/tokens.json) lists them all.
- **Add a meaning.** `[intent="vip"] { --forgo-intent: #7c3aed; }`, and then `<forgo-badge intent="vip">`.

Light or dark follows the visitor's system. `data-theme="light"` or `"dark"` on any element sets it for what's inside.

## Components

| | |
|---|---|
| **Forms** | button, calendar, checkbox, color picker, color swatch, combobox, creatable, date picker, date-time picker, file drop, form field, input, multiselect, number field, PIN input, radio group, segmented, select, slider, switch, tags, textarea, time picker |
| **Display** | alert, avatar, badge, card, code, code editor, copy button, empty state, icon, icon button, keys, meter, progress, prose, skeleton, spinner, table |
| **Navigation** | accordion, breadcrumbs, command palette, nav, pagination, steps, tabs, toolbar, tree |
| **Layout** | layout, scroll area, splitter |
| **Overlays** | context menu, drawer, menu, modal, popover, toast, tooltip |

Each has a page with live examples, a playground, its theme variables and its keys. To see them, and to mix a theme in the studio:

```bash
git clone https://github.com/forgo/forgo-ui
cd forgo-ui
node scripts/serve.mjs     # then open http://localhost:8000
```

For tools and editors, [`custom-elements.json`](custom-elements.json) describes every attribute, event and slot.

## Browsers

Current Chrome, Edge, Firefox and Safari. It relies on recent CSS such as `light-dark()` and relative colors, so old browsers won't draw it right.

About 3,400 tests press real keys and click a real mouse in Chrome and in Firefox. They run in Safari too, with simulated input.

## Contributing

[CONTRIBUTING.md](CONTRIBUTING.md) shows how to run it, test it and add a component. Found a bug? [Open an issue](https://github.com/forgo/forgo-ui/issues) with the smallest HTML that shows it.

Used by [forgo-auth](https://github.com/forgo/forgo/tree/main/products/auth), a login server whose every page is made with it.

## License

[MIT](LICENSE). The fonts in [`theme/fonts/`](theme/fonts) have open licenses of their own, kept beside them.
