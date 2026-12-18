# Blocks repository instructions

`blocks` is an opinionated UI framework whose screens are data: one set of Rust types defines a screen and
generates JSON Schema, TypeScript and Swift types, with HTML/React, SwiftUI, desktop (egui) and static-site
renderers plus headless check harnesses.

## Layout

- `crates/`: the Rust crates (`blocks`, `blocks-cli`, `blocks-macros`, `blocks-desktop`, `blocks-desk`, `blocks-server`)
- `web/`: the HTML renderer, shell, React adapter (`web/react/`) and the `blocks-shot` harness (`web/shot/`)
- `swift/`: the SwiftUI package and its snapshot harness
- `site/`, `fixtures/`, `schema/`, `themes/`, `docs/`, `.drover/`, `.gatekeeper/`
- `skill/blocks/`: the generated consumer usage skill shipped to apps using `blocks`; not a repo agent skill

## Commands

- Rust: `cargo test -p <crate> <filter>` or `cargo nextest run -p <crate> <filter>`; `cargo fmt` before committing
- Web: `npm --prefix web run check`, `npm --prefix web run lint`, `npm --prefix web run test` (plus `test:react`, `test:client`)
- Swift (macOS): `just swift` (`BLOCKS_STRICT=1 swift test`)
- Generated files (schema, TS/Swift types, fixtures, `skill/blocks/`): `just gen` (`sh scripts/gen.sh`); never hand-edit them
- Screen guard and UI verify: `just guard`, and `.drover/verify.md` (the `blocks-shot` WebKit harness)
- Full gates: `./.gatekeeper/run check` (`just check`) runs every gate in CI, `./.gatekeeper/run list` lists them;
  lanes run targeted tests locally

## More

- `.drover/rules.md`: the enforced "don't X" lines (at most 30, checked by `drover lesson-check`)
- `.drover/docs.md`: the docs you may trust (`docs/README.md` is the full docs index)
- `.agents/skills/`: on-demand repo agent runbooks when present; list them with `shed skill ls`
