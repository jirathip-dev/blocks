# The guard: set it up in an app

The command is the crate `blocks-cli` at the app's blocks pin, run through a three-line bin in the app's workspace:

```toml
blocks-cli = { git = "https://github.com/jirathip-dev/blocks", rev = "<the blocks pin>" }    # tools/blocks/Cargo.toml
```
```rust
fn main() -> std::process::ExitCode { blocks_cli::main() }                                  // tools/blocks/src/main.rs
```

Then `.blocks/guard.json`, by hand. Unknown keys are refused (exit 2), so a typo never becomes a silent default:

```json
{ "screens": ["fixtures/screens"], "kinds": ["herd"] }
```

- `screens`: folders, not searched below. Each `*.json` whose root is a `screen` or a `sheet` is a fixture; any other
  file is listed in `skipped`. A fixture is named by its file name without `.json`, so two folders may not share one.
- `kinds`: the app's own kinds, as `Built::check` takes them, and the kinds a harness expects drawn natively.
- `css`: the app's stylesheets, loaded after `blocks.css`; the `css/` rules read them.
- `scripts`: run in the harness page before the screen is drawn: define island elements, set
  `window.blocksApps.<kind>` to an app kind's renderer.
- `harness`: each a command that takes `--plan <file>`, such as
  `["node", "--no-warnings", "node_modules/@jirathip-dev/blocks/web/shot/cli.ts"]`; with none, `--render` and `--shot`
  are refused.
- `inputs`: files or folders whose change, like one in `css` or `scripts`, has `--render` in a PR draw every fixture.
- `answer`: explore's answerer, a command run once per walk: it reads `{ "screen", "seed" }` then one `Action` per
  line and writes one `Answer` (or `{ "error": "why" }`) per line, a function of that first line and the actions so
  far. With none, each action is answered with nothing and `explore/unanswered` is skipped.
- `examples`: fixture names `blocks skill` adds to the usage skill as examples; each must have no finding.
- `handlers`: the actions the host handles, such as `["approve", "open-*"]`; a name ending in `*` is a prefix.
  `lint/dead-control` refuses a button, a row with a chevron or a `tap`, a nav link or an act (`actions`, `swipe`,
  `menu`, `button`) whose action is missing or blank, and, with `handlers` set, one that names an action not listed.
  With none, it skips that half and `guard/handlers-unlisted` warns once. Blocks held to a catalog are left to
  `catalog/action`.
- `placeholders`: the app's own stand-in words, such as `["Globex"]`, added to `lint/placeholder`'s built-in list
  (Lorem, ipsum, TODO, TBD, FIXME, xxx, asdf, foo, foobar, Acme, John Doe, Jane Doe, Example Inc). A word or phrase
  matches whole words, in any case, in a block's text, labels, titles and table cells.
- `theme`: the app's pinned theme (repo, commit, sha256, brand, variant and the `css` and `json` it writes), or
  `"default"` for Blocks' default look on purpose; see `docs/theme.md`. With none, `theme/unpinned` warns and every
  shot carries a no-theme banner. The command resolves it and hands it to each harness in the plan's `theme`, and
  the banner's words in its `banner`; a harness never reads the guard file.

Write each screen as `<screen>.<seed>.json` from the app's own builders over fixed data, and fail a test when a file
is not what the builder writes today; then a changed builder is a changed file. On the adopting PR, run
`blocks check --tighten` once: it records every error the app has today.

Each rule named here has its full row, what it fires on and its fix, in [the rule table](../../skill/blocks/rules.md).
