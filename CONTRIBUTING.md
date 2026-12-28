# Contributing

You need [Node](https://nodejs.org) 22 or later and Chrome. There is nothing to install: the tools and the tests have no dependencies either.

```bash
npm run dev       # the docs at http://localhost:8000, the visual tests at /test/
npm run check     # everything a change must pass
```

## The rules

1. **No dependencies**, not even for tools.
2. **No build.** What is in `src/` is what ships.
3. **Every component stands alone.** It imports its own folder, `base.js` and `src/shared/`, and never another component.
4. **Every visual value is a CSS variable**, and it looks right without a stylesheet.
5. **Text from outside is never HTML.**

`npm run lint` holds you to most of them. [CLAUDE.md](CLAUDE.md) has the whole of it: the contracts for forms, focus and accessibility, and what a finished component includes. [docs/decisions.md](docs/decisions.md) says why things are as they are.

## Tests

```bash
npm test                                   # Chrome, hidden
npm test -- --browser=firefox              # Firefox, hidden; must pass too
npm test -- --grep="forgo-button"          # only some
npm run test:headed                        # watch it in a window
```

If Chrome isn't found, set `CHROME_PATH` to its program. Everything takes about ten minutes; on a slow computer add `--timeout=3000000`.

At http://localhost:8000/test/ you can watch a cursor take each component through its states, pause, and go back a step.

Each component has a spec in `test/specs/`. What they all have to do (disabled, forms, accessibility, focus, clean-up) is in `test/harness/conformance.js`. `test.fixme` marks a known bug: it has to fail, and turns the run red once the bug is fixed.

## Where things are

| | |
|---|---|
| `src/components/` | one folder for each component |
| `src/shared/` | what several use: positions, keys, looks, forms |
| `src/index.js`, `src/fields.js` | starting points that import several |
| `theme/` | the default theme, the finished looks, the fonts |
| `docs/` | the site: a page for each component, and the theme studio |
| `test/` | the test runner, the shared checks and the specs |
| `scripts/` | the development server, lint and generators |

After changing a component's header comment, run `npm run manifest`. After changing a CSS variable, run `npm run tokens`.
