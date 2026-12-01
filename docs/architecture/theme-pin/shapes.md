# theme pin: the data shapes

## The files

```
a theme repo
  themes/<brand>/theme.json                 the brand: every value set
  themes/<brand>/variants/<variant>.json    a variant: its brand's name and a subset

an app
  .blocks/guard.json                        "theme": the pin, or "default", or absent
  <css>                                     tokens.css, written by `blocks theme write`
  <json>                                    the resolved theme, the same

a machine
  <cache>/themes/<commit>/<brand>[.<variant>]/theme.json, variant.json     what was fetched, as bytes
  shots/…/theme.css, theme.json             what the plan names, written per run
```

## The theme, in `blocks::theme`

New files `theme/brand.rs` and `theme/pinned.rs`. Every struct refuses unknown fields, so serde's error names the key.

```rust
pub struct Name(String);         // [a-z0-9][a-z0-9-]{0,31}, never "default": a brand or a variant
pub struct Family(String);       // a font family: 1 to 48 letters, digits, spaces, `-` or `_`, so it cannot leave its CSS string
pub struct ThemeFormat(u8);      // 1; any other is refused: "format 2: this reader takes 1"

pub struct Fonts {
    pub type_: TypeDesign,       // "type": default | mono | serif, as style.json
    pub text: Option<Family>,    // first in the label stack
    pub code: Option<Family>,    // first in the code stack
}

pub struct Brand {
    pub format: ThemeFormat,
    pub label: String,
    pub colours: PerMode<Tokens>,   // the existing 19-token struct, twice
    pub fonts: Fonts,
    pub radius: Scale,              // the existing 0 to 4 scale; 1 is 12px
    pub space: Scale,
}

pub struct Variant {
    pub format: ThemeFormat,
    pub brand: Name,
    pub label: Option<String>,
    pub colours: Over,              // light and dark, each a map of token name to Hex; a name outside the 19 is refused by name
    pub fonts: FontsOver,           // type, text, code: each optional
    pub radius: Option<Scale>,
    pub space: Option<Scale>,
}

/// A theme that resolved and passed the gate. Its fields are private: `resolve` and `read` are the only ways in.
pub struct Pinned { label: String, schemes: PerMode<Scheme>, style: Style, text: Option<Family>, code: Option<Family> }

impl Brand   { pub fn read(json: &[u8]) -> Result<Self, ThemeError>; }
impl Variant { pub fn read(json: &[u8]) -> Result<Self, ThemeError>; }
pub fn resolve(brand: Brand, under: &Name, variant: Option<Variant>) -> Result<Pinned, ThemeError>;
impl Pinned {
    pub fn css(&self) -> String;                                // tokens.css
    pub fn json(&self) -> String;                               // the resolved theme
    pub fn read(json: &str) -> Result<Self, ThemeError>;        // a written json back, gate included
    pub fn schemes(&self) -> &PerMode<Scheme>;                  // labels "<label> light" and "<label> dark"
    pub fn style(&self) -> &Style;                              // the default style with type, radius and space set
}

pub enum ThemeError {
    Read(String),                              // serde's message: an unknown key, a missing one, a bad colour, a newer format
    Brand { names: String, under: String },    // the variant is another brand's
    Empty,                                     // the variant sets nothing
    Gate(Vec<(Mode, Miss)>),                   // the existing Miss, per mode
}
```

Inheritance is one rule: for `label`, `radius`, `space`, each of the three font keys and each token of each mode,
the variant's value when it has one, else the brand's.

## The pin, in `blocks::guard`

```rust
pub enum Theme { Unpinned, Default, Pinned(Pin) }     // Config.theme: the key absent, the word "default", or the object

pub struct Pin {
    pub repo: Repo,                  // starts https://, ssh://, git@ or file://; never a `-`
    pub commit: Commit,              // 40 hex
    pub sha256: Sum,                 // 64 hex
    pub brand: theme::Name,
    pub variant: Option<theme::Name>,
    pub css: Option<String>,
    pub json: Option<String>,
}
```

`Theme` reads by hand, not as an untagged enum: a string must be `default`, an object is read as a `Pin` and its own
error is kept, so an unknown key in the pin is still named.

## The generated `tokens.css`

The golden in `fixtures/theme-repo/gen/` is the exact text; this is its shape.

```css
/* cooee/night sha256 2de343df…2113, written by `blocks theme write`: edit the theme and bump the pin, never this file */
:root {
  color-scheme: light dark;
  --space: 1;
  --radius: 12px;
  --font: "Inter", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  --font-code: "Fira Code", ui-monospace, SFMono-Regular, Menlo, monospace;
  font-family: var(--font);
  --bg: #f6f6f6;
  /* the other 18, in the wire's order */
}
@media (prefers-color-scheme: dark) {
  :root:not([data-mode="light"]) {
    --bg: #161616;
    /* the other 18 */
  }
}
:root[data-mode="light"] { color-scheme: light; }
:root[data-mode="dark"] {
  color-scheme: dark;
  --bg: #161616;
  /* the other 18 */
}
```

It holds only what a theme sets. Motion, the tile values and the axes stay where they are today (`tiles`, `blocks.css`),
so nothing a theme may not set can arrive through this file. A `mono` type with no family writes no font rule, as now.

## The plan

```rust
pub struct Plan {
    pub out: String,
    pub theme: Option<PlanTheme>,    // none: the harness paints the default pair, as today
    pub banner: Option<String>,      // some: one strip across the top edge of every shot, with these words
    pub runs: Vec<Run>,
}
pub struct PlanTheme { pub css: String, pub json: String }    // two files the command wrote under `out`
```

Both are optional on the wire and left out when none, so a plan from an older command still reads.

## What `blocks check` reports

| | Where | Severity | Text |
|---|---|---|---|
| `theme/unpinned` | `.blocks/guard.json`, at `theme` | warn | what: "no theme pinned: the screens are drawn in Blocks' default look"; fix: "Pin the app's theme (docs/theme.md), or set `\"theme\": \"default\"` to keep Blocks' default." |
| `theme/stale` | the output's path | error | what: "a generated theme file is not what the pinned theme writes"; fix: "Run `blocks theme write` and commit the result; never edit the file." |

Both are rule files in `guard/rules/`, `since: 6`, each with a bad fixture. They name no fixture, so `judge` already
puts them in `warned` or `new` and never in a baseline or under an ignore.

Everything else is exit 2 with one line that starts with the pin: `theme pin <repo's last segment>@<commit, 12 hex>
<brand>[/<variant>]: <why>`. The whys: `cannot fetch: …`, `sha256 is <got>, the pin says <want>; run blocks theme bump
<commit>`, `<file>: <serde's message>`, `variants/<v>.json names brand "<x>", it sits under <brand>`, `variants/<v>.json
sets nothing`, `fails the gate: <mode>: <what> is <got>, under <min>` for each miss.
