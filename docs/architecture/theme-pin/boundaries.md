# theme pin: module boundaries and the statechart

## Who may call whom

| Module | Holds | May call | Never |
|---|---|---|---|
| `blocks::theme` (`brand.rs`, `pinned.rs`) | the format, inheritance, the gate on the result, the two writers | the rest of `theme` | a file, a process, a clock, `guard` |
| `blocks::guard` (`shape.rs`, two rule files) | `Config.theme`, `Pin`, the plan's `theme` and `banner`, the two rules' text | `theme`, for `Name` only | fetching, hashing, resolving |
| `blocks-cli::sum` | SHA-256 of bytes, as hex | nothing | |
| `blocks-cli::fetch` | the git commands and the cache: a pin in, the brand's and the variant's bytes out | `std::process`, `std::fs` | reading the bytes as a theme, checking the hash |
| `blocks-cli::theme` | `load`, `findings`, and the verbs `bump`, `write`, `gate` | `fetch`, `sum`, `blocks::theme`, `files` | running git itself |
| `blocks-cli` `lib.rs`, `draw.rs` | one `theme::load` per run; the plan's `theme` and `banner` | `blocks-cli::theme` | `fetch`, `sum` |
| `web/shot` (new `worn.ts`), `BlocksSnapshot` | wearing the plan's theme, drawing the plan's banner | the files the plan names | `guard.json`, the network, the banner's words, any verdict |
| `BlocksUI` (new `Look+Pinned.swift`) | `Look(pinned:)` from the resolved JSON | `Blocks` | reading a brand or a variant file |
| codegen | the goldens in `fixtures/theme-repo/gen/` from the fixture brand and variant | `theme` | |

There is one writer of `tokens.css`, `Pinned::css` in Rust: the web harness is handed its text and TypeScript gets no
second copy. `web/src/core/look.ts`'s `css` is untouched; it writes a style's look, which a theme is not.

## What enforces it

- The layers in `.drover/arch.toml`: `theme` stands alone; `guard` and `cli` gain `theme`.
- The `"fetch"` ban: only `fetch.rs` runs it. The existing `std::process` and `std::fs` bans already keep both out of
  the library.
- The `guard.json` ban on the harness folders.
- `Pinned`'s private fields: a theme that did not resolve and pass the gate cannot be written or worn.
- Tests, at the real entry points: `tests/theme_brand.rs` reads the fixture repo's files (each bad file refused with the
  key or the miss in the message, the goldens equal to `css()` and `json()`); blocks-cli's tests build a git repo from
  the same fixture in a temp folder and run the `blocks` binary against its `file://` path for every row of
  `usage.md` section 3, plus `bump` twice giving the same bytes; the harness tests draw one fixture with a plan theme
  and one with a banner and hold the tree to the same tree without it.

## A pin through one `blocks check`

```mermaid
stateDiagram-v2
    [*] --> Unpinned: no theme key
    [*] --> Default: "default"
    [*] --> Pinned: a pin object
    Pinned --> Held: the cache has commit, brand, variant
    Pinned --> Fetching: it does not
    Fetching --> Refused: git fails
    Fetching --> Held: files kept
    Held --> Fetching: hash differs, entry was cached (dropped, once)
    Held --> Refused: hash differs, entry was just fetched
    Held --> Read: hash is the pin's
    Read --> Refused: unknown key, newer format, wrong brand, empty variant
    Read --> Resolved: variant over brand
    Resolved --> Refused: a gate miss
    Resolved --> Worn
    Worn --> Stale: an output differs or is missing
    Worn --> Fresh: every output equal
    Unpinned --> [*]: warn theme/unpinned, banner, default look
    Default --> [*]: default look
    Refused --> [*]: exit 2, the line names the pin
    Stale --> [*]: error theme/stale, drawn in the theme
    Fresh --> [*]: drawn in the theme
```

`Refused` judges nothing and draws nothing: a look that cannot be verified is never shown as if it were the app's.
`Stale` still draws in the pinned theme, since the theme itself is sound; only the committed copy is behind.

## A bump

```mermaid
stateDiagram-v2
    [*] --> Fetching: blocks theme bump, with a commit
    Fetching --> Failed: git fails
    Fetching --> Read
    Read --> Failed: does not read, or a gate miss
    Read --> Written: guard file's commit and sha256 set, outputs written
    Failed --> [*]: exit 2, no file touched
    Written --> [*]: exit 0
```

Nothing is written until the new theme has resolved, so a failed bump leaves the old pin working.
