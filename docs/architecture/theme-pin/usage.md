# theme pin: how the callers read

## 1. A theme repo

A brand is a folder; a variant is one more file in it. Nothing else is read.

```
themes/cooee/theme.json
themes/cooee/variants/night.json
```

```json
{
  "format": 1,
  "label": "Cooee",
  "colours": {
    "light": { "--bg": "#f6f6f6", "--card": "#ffffff", "--edge": "#d0d0d0", "…": "all 19, as a scheme file's tokens" },
    "dark": { "--bg": "#161616", "--card": "#1f1f1f", "--edge": "#3a3a3a", "…": "all 19" }
  },
  "fonts": { "type": "default", "text": "Inter", "code": "Fira Code" },
  "radius": 1,
  "space": 1
}
```

```json
{ "format": 1, "brand": "cooee", "label": "Cooee night", "colours": { "dark": { "--l": "#9ad1ff", "--fk-l": "#9ad1ff" } } }
```

The repo's CI holds every brand and variant to the format and the contrast gate, and prints each checksum:

```
$ blocks theme gate
ok    cooee          sha256 7354e218…3289
ok    cooee/night    sha256 2de343df…2113
FAIL  cooee/dawn     light: --mute on --card is 4.21, under 4.5
```

Exit 0 when every line is `ok`, 1 on a `FAIL`, 2 on a file that does not read.

## 2. An app pins it

`.blocks/guard.json`, by hand, once. `sha256` starts as 64 zeros; the bump fills it in.

```json
{
  "screens": ["fixtures/screens"],
  "theme": {
    "repo": "https://github.com/jirathip-dev/swag",
    "commit": "a5a6475be2f8ff4fa704d33bbf9a07d9b64028f3",
    "sha256": "0000000000000000000000000000000000000000000000000000000000000000",
    "brand": "cooee",
    "variant": "night",
    "css": "web/src/tokens.css",
    "json": "apple/Resources/theme.json"
  }
}
```

```
$ blocks theme bump a5a6475be2f8ff4fa704d33bbf9a07d9b64028f3
theme pin swag@a5a6475be2f8 cooee/night: sha256 2de343df…2113
wrote .blocks/guard.json, web/src/tokens.css, apple/Resources/theme.json
```

`variant`, `css` and `json` are each optional. A repo that wants Blocks' default on purpose writes
`"theme": "default"` (open question 1).

## 3. What `blocks check` says

| State | Output | Exit |
|---|---|---|
| pinned, all in step | nothing about the theme | 0 |
| no `theme` key | `warn theme/unpinned` at `.blocks/guard.json`: "no theme pinned: the screens are drawn in Blocks' default look" | 0 |
| `"theme": "default"` | nothing | 0 |
| the committed `tokens.css` is not what the theme writes, or is missing | `error theme/stale` at `web/src/tokens.css`; fix: run `blocks theme write` | 1 |
| the files' hash is not the pin's | `blocks: theme pin swag@a5a6475be2f8 cooee/night: sha256 is 2de343df…2113, the pin says 7354e218…3289` | 2 |
| git cannot fetch | `blocks: theme pin swag@a5a6475be2f8 cooee/night: cannot fetch: <git's last line>` | 2 |
| a key outside the format | ``blocks: theme pin … : themes/cooee/theme.json: unknown field `shadow`, expected one of `format`, `label`, …`` | 2 |
| the variant is another brand's | `blocks: theme pin … : variants/night.json names brand "drover", it sits under cooee` | 2 |
| the result fails the gate | `blocks: theme pin … : fails the gate: dark: --l on --card is 4.21, under 4.5` | 2 |

The warning and `theme/stale` are findings: they show in text, JSON and SARIF. Neither can be ignored or baselined,
because they belong to no fixture. An exit 2 judges and draws nothing.

## 4. A bump

```
$ blocks theme bump 9c1d0e4f…          # the theme repo's new commit, 40 hex
$ git diff --stat
 .blocks/guard.json  | 4 ++--
 web/src/tokens.css  | 6 +++---
```

The PR carries the new `commit`, the new `sha256` and the regenerated files; the `tokens.css` diff is the review: each
changed value on its own line. A PR that moves `commit` alone fails with the checksum line above, unless the theme's
files are the same at both commits. `blocks theme write` rewrites the outputs with no bump, for after a blocks upgrade
changes the writer's text.

## 5. CI and lanes

`blocks check` needs the theme repo once per commit per machine: it keeps what it fetched under `$BLOCKS_CACHE`, else
`$XDG_CACHE_HOME/blocks`, else `~/.cache/blocks`. A public repo needs nothing more. A private one needs a read
credential wherever `blocks check` runs: `repo` is what `git fetch` takes, so an ssh deploy key or the runner's https
credential helper. The command never prompts: with no credential it exits 2 with git's line.

## 6. Mockups and screenshots

Nothing changes in how they are asked for: `blocks check --shot <fixture>`, `--render`, `--explore --render`. The
command puts the resolved theme in the plan, and every harness wears it under the app's `css`. The app does not list
its generated `tokens.css` under `css`; an `@import` in an app stylesheet is no longer in the way of the look.

With no theme pinned, every shot has one strip across its top edge: `no theme pinned: Blocks' default look`.

## 7. A native app, or a server

The `json` output is the resolved theme, for code that cannot read CSS:

```rust
let theme = blocks::theme::Pinned::read(include_str!("../Resources/theme.json"))?;   // gate included
let (schemes, style) = (theme.schemes(), theme.style());                              // as theme::css and site::Look take them
```

```swift
let look = try Look(pinned: Data(contentsOf: Bundle.main.url(forResource: "theme", withExtension: "json")!), dark: dark)
```

## 8. An app with its own switch, or its own variables

`tokens.css` follows the device. An app that lets its user force a mode sets `data-mode="light"` or `"dark"` on
`<html>`; the file answers both. A variable Blocks does not have stays in the app's own stylesheet, written from the
theme's: `--surface: var(--card);`. The named schemes an app offers its user (`mount`'s `schemes`) are untouched.

## 9. Inside the command

```rust
let worn = theme::load(&config)?;                 // Err is exit 2 and names the pin
found.extend(theme::findings(&config, &worn)?);   // theme/unpinned or theme/stale
found.extend(draw::render(&config, &worn, &screens)?);
```
