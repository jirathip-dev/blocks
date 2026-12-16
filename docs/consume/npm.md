# Consuming blocks: the npm package

An app's page takes blocks' web code from npm, or a staging commit by its 40-hex pin; neither runs a build, the files
are the committed `web/dist`:

```sh
npm install @jirathip-dev/blocks@<version>     # pnpm add, bun add: the same spec
npm install github:jirathip-dev/blocks#<sha>   # a staging commit
```

```ts
import { choose, css, tiles, type Scheme } from "@jirathip-dev/blocks";
import { adopt, mount, render } from "@jirathip-dev/blocks/shell";
import "@jirathip-dev/blocks/blocks.css";

const dark = matchMedia("(prefers-color-scheme: dark)").matches;
const wear: Scheme = choose(localStorage.getItem("b:look"), dark, schemes);
style.textContent = tiles + css(wear);
```

- `@jirathip-dev/blocks`: the core (generated types, the evaluator, `tree`, `gate`), `choose` (the owner's
  named scheme when on offer, else the device's default) and the one CSS writer: `css(scheme)` for one scheme,
  `css({ light, dark }, { space, motion })` for the crate's `theme::css` text, `tiles` for the default style.
- `@jirathip-dev/blocks/shell`: the HTML renderer and shell (`web/dist/blocks.js`): `mount`, `adopt`, `render`.
- `web/test/consume.test.ts` packs the root, installs it into an empty project and type-checks these imports.

## The screen harness: `blocks check --render` and `--app`

The package ships `blocks-shot`, the Playwright WebKit harness this repo's own `.blocks/guard.json` draws with.
Playwright is an optional peer: install it and its WebKit next to the package, then install the `blocks` CLI
(`cargo install blocks-cli`):

```sh
npm install --save-dev @jirathip-dev/blocks@<version> playwright
npx playwright install webkit     # add --with-deps on a bare Linux CI image
```

Point `.blocks/guard.json`'s `harness` at the shipped bin:

```json
"harness": [["node_modules/.bin/blocks-shot"]]
```

Then, from the folder that holds `.blocks/`:

```sh
blocks check --render                           # draws each screen at 390 in WebKit and runs the render rules
blocks check --app http://localhost:3000        # walks the running app's routes at phone and desktop sizes
```

`--app` loads the same `playwright` from the app's `node_modules`. The nightly `guard-sweep` gate packs the package,
installs it into a scratch app with this `harness` line and runs `blocks check --render` there.
