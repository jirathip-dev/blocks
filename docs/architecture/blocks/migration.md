# blocks: the migration issues, in order (#2)

Three repos: blocks, the queue app (a server app with a phone page) and the chat app (a server with a native SwiftUI
client). The orchestrator files each new issue with a link to this folder. An issue in either app is blocked on the
blocks issue it needs and starts by moving the pin. Every move is "migrate the callers, then delete": the app's PR
deletes its copy in the PR that adopts ours.

## The existing issues

Closed: blocks#1, #4, #5, #6 and #7; #13 and #27 have merged since. Four slices were split after the ADR: B1b, B4b,
B9b and B16b.

| Issue | Is slice | State |
|---|---|---|
| blocks#1 | the gates | closed |
| blocks#7 | the cap, 10,000 | closed; the budget below is against it |
| blocks#4 | B1, first part: typed blocks and ops, the schema, generated TS and Swift | closed; the rest is B1b (#26) |
| blocks#6 | B4, first part: schemes, tokens, theme-repo packs | closed; the rest was B4b (#27, merged) |
| blocks#5 | B9: the SwiftUI package, op apply and `Replica` | closed; the stream follower is B9b (#28) |
| blocks#13 | B2 | merged |
| blocks#27 | B4b | merged |
| five chat-app issues | C1, C2, C3, C4, half of C5 | their blockers, below |

## The order at a glance

```
merged:  #1, #7 ─> B1 (#4) ;  B2 (#13) ;  B4 (#6, #27) theme ;  B9 (#5) swift
B2 ─┬─> B3 (#14) layout ──────────────────────┐
    └─> B9b (#28) swift follower               │
B1b (#26), B2, B4 ─> B5 (#15) html ───────────┴─> B6 (#16) shell ─> B7 (#17) shot ─> B8 (#18) site (B1b) ─┐
B7, B9, B1b ─> B10 (#19) snap ────────────────────────────────────────────────────────────────────────────┴─> B11 (#20) behaviours (B1b) ─> B12 (#21) islands (B1b)
B5 ─> B14 (#23) diagram ─> B14 (#38–#44, with B7) ;  B1b ─> B15 (#24) ;  B5, B7 ─> B16 (#25) ;  B10, B15 ─> B16b (#30)
B13 compat (from the first tag, q2100)
queue:   stream slices 1–3 (nothing) ;  slice 4 the pin (B1b, B2) ;  slice 6 (B2, B1b) ─> D1 (B4) ─> D2 (B5) ─> D3 (B3, B6) ;  D4 (B1b) ;  D5 (C5) ;  D6 (owner) ;  D7 (B7)
chat:    C1 (B1b, B2) ─> C2 (B3) ─> C3 (B4) ─> C4 (B9) ─> C5 (B9b, stream slice 4) ;  C7 (B10)
```

The queue app's stream issue ("stream" above and below) is the urgent path and needs only B1b and B2. Everything
after B2 can run beside it.

## blocks

| # | Ships | From | Gate |
|---|---|---|---|
| **B1** = blocks#4 (closed) and **B1b** = blocks#26, the crate | `expr` (with `eval`), `kind/` (27 kinds, the parts, `Fallback`, the `kind!` macro, typed samples), `Built::of` and `check(app)`, `wire` (the op superset, `Action`, `Answer`), `diff` with `move`, `patch`; codegen: the schema, `types.ts`, `hooks.ts`, `Blocks.swift`, `fixtures/blocks`; the root `Package.swift` and `package.json`; `fixtures/screens` (both apps' goldens), `fixtures/behave` | the earlier screen prototype's B1; the chat app's schema; the queue app's `screens.rs` diff | every golden parses with no fault; `apply(a, ops(a, b)) == b`; blocks#1's perf and sim on the real types; arch-check on the generated files; the `json!` ban |
| **B2** = blocks#13 (merged), the stream protocol | `shelf`, `mirror`, `Frame`, `Hello`, `Sync`, `Format`, `MediaType`, `wire::old`; `stream.ts`, `patch.ts`; `fixtures/protocol` with the version cases; `web.yml` | the screen prototype's B1 and B2 | soak; sim with dropped, doubled and reordered frames; Rust and TS run `fixtures/protocol` |
| **B3** = blocks#14, layout | `layout` (types, `Contract`, `check`, `merge`, `resolved`); Swift `Layout` in `Blocks` on generated shapes; `SlotView` in `BlocksUI`; `fixtures/layouts` | the chat app's server's `layout.rs`, its core module's `Layout.swift` with its 12 bad fixtures, and its SwiftUI module's `SlotView` and `Layout` | Rust and Swift refuse each bad fixture with the same reason; the chat app's default layout passes with its contract (a fixture) |
| **B4** = blocks#6 and **B4b** = blocks#27 (both merged), theme | `theme` (`Scheme`, `gate`, `Style` with `space` and `motion`, `Theme`, `check_pack` over the schemes it is handed, `css`), the default pair (#53); the generated pair; `fixtures/schemes`, `fixtures/styles`, `fixtures/packs` (test inputs). The 12 schemes and the 3 packs went to the theme repo's crate (#54, q2115) | the chat app's `look.rs` and `packs/fixtures/styles`; the queue app's `docs/design/schemes/refused` | the default pair passes the gate; the fixture pack passes `check_pack`; each bad fixture is refused. The theme repo's CI gates its own schemes and packs with this crate |
| **B5** = blocks#15, HTML renderer | `render/<kind>.ts` for the 15 kinds the queue app draws, with the hooks; `gap(n)` for the rest; `theme.ts`; `blocks.css` in `@layer blocks` | the queue app's `web/src/blocks.ts`, `theme.ts`, the generic rules of `board.css` | `tsc` (the `Record<Kind, …>`); the queue app's page goldens unchanged (classes and attributes are only added) |
| **B6** = blocks#16, HTML shell and the bundle | `shell.ts` (`mount`: the resolved layout as tabs, cards, sheet, menu; kept copies; actions; the look sheet; an app's `css`); `web/dist`; `blocks::web` | the generic parts of the queue app's `web/src/main.ts` | arch-check on `web/dist`; B7 then mounts a two-tab layout and follows `fixtures/protocol` |
| **B7** = blocks#17, HTML headless | `tree` (`Node`, `Step`, `Report`, `expect`), `fixtures/trees`; `dump.ts`; `web/shot` (`blocks-shot`, `shot()`); this repo's verify recipe (`verify.md`) | the queue app's `crates/cli/tests/support/webview.mjs`, as the reference | every `fixtures/blocks` file passes `--check` in WebKit; first paint of the 200-row screen under 300 ms warm |
| **B8** = blocks#18, websites | `site` (a writer per kind, `page`, `Head`), `Action::from_form`, `fixtures/html`, `fixtures/site`; `prose`, `hero`, `media`, `nav` in `render/`; adopting in `shell.ts` | | the two writers give the same element per kind; the fixture site with JS off: links go, a form posts; PNG and tree equal before and after `blocks.js` |
| **B9** = blocks#5 (closed), SwiftUI package | `Blocks`: `JSONValue`, op `apply`, `Replica` (the ADR's Swift `Mirror`: a public `Mirror` would shadow Swift's own); `BlocksUI`: `BlocksView` (the `Kind` switch, `appBlocks`, the one wrapper, `BlockStyle`), `Look`, `Palette`, `Kinds/<Kind>.swift`; `Gap(n)` for `composer` and the content kinds | the chat app's core module (`JSONValue`, `Screen`) and its SwiftUI module (`Blocks`, `BlockRows`, `BlockLeaves`, `BlockCards`, `BlockActs`, `BlockFields`, `BlockEdits`, `BlockImages`, `BlockDiagram`, `BlockRounds`, `Stage`, `Theme`, `ThemeColours`, `Look+Style`, the shared components) | `swift build` in Swift 6 mode, warnings as errors; a render test per kind |
| **B9b** = blocks#28, the Swift stream follower | `Replica` moves to the B2 protocol (hello, have, frame, synced), a port of the crate's `mirror` | the crate's `mirror` | `Replica` runs `fixtures/protocol` |
| **B10** = blocks#19, SwiftUI headless | `BlocksSnapshot` (`Snapshot`: PNG, tree, steps), `blocks-snap` | the chat app's UI tests, `Frames.swift` and `SnapshotTests.swift`, as the reference | every `fixtures/blocks` file passes `--check`; its tree equals the one B7's harness gives |
| **B11** = blocks#20, behaviours | `behave` (`view`); `behave.ts`; Swift `eval` and `view`; `site` writes `hidden`, `required`, `type`, `maxlength` | | `fixtures/behave` has one value in Rust, TS and Swift; scripted typing and taps in both harnesses; sim: no expression panics |
| **B12** = blocks#21, islands | `island.ts`; the Swift registry; `site`'s element with its fallback; a test component `x-echo` in both harnesses | | props in, a named event out as an action, an unnamed one dropped, the fallback with no component and on the static page |
| **B13** compatibility | the release tag rule in `docs/consume.md`; `release.yml`; `compat.yml`; a `fixtures/protocol` case per version rule | | the last release's crate and TS pass today's `fixtures/protocol`, and its `blocks-shot` and `blocks-snap` today's fixtures once a release carries them. Starts at the first tag, not after B12 (q2100) |
| **B14** HTML gaps | `diagram` first, blocks#23 (the queue app's server sends it); then one issue per kind: `scene` (#38), `secret` (#39), `config` (#40), `web` (#41), `diff` (#42), `editor` (#43), and `rounds` on a row (#44) | the chat app's views, as the reference | no `gap(` left in `web/src/render`; a design stage each (new drawings) |
| **B15** = blocks#24, SwiftUI gaps | `composer`; `prose`, `hero`, `media`, `nav` | the queue app's `composer`, the HTML content kinds, as the reference | no `Gap(` left; a design stage |
| **B16** = blocks#25 (HTML) and **B16b** = blocks#30 (SwiftUI), typed reads | each renderer file reads its generated type, not keys (`--refactor`, one issue per renderer) | | the apps' goldens and frames unchanged |

## The line budget (blocks#7: 10,000)

Non-test, non-generated lines of Rust, TS and Swift, as the cap counts them. The moved code is measured (the
queue app's `web/src` at `dd475fcf0`, the chat app's `apple/Sources` at `4e831d972`); the new code is estimated.

| Slice | Rust | TS | Swift | Total after it |
|---|---|---|---|---|
| B1 (#4) and B1b (#26) (replaces blocks#1's 470) | 1,750 | | | 1,750 |
| B2 (#13) | 410 | 240 | | 2,400 |
| B3 (#14, with `SlotView` out of B9's Swift) | 330 | | 130 | 2,860 |
| B4 (#6) and B4b (#27) | 420 | | 80 | 3,360 |
| B5 (#15) | | 680 | | 4,040 |
| B6 (#16) | 10 | 400 | | 4,450 |
| B7 (#17) | 120 | 260 | | 4,830 |
| B8 (#18) | 650 | 160 | | 5,640 |
| B9 (#5) and B9b (#28) | | | 3,110 | 8,750 |
| B10 (#19) | | | 250 | 9,000 |
| B11 (#20) | 80 | 150 | 150 | 9,380 |
| B12 (#21) | 20 | 50 | 40 | 9,490 |
| B15 (#24) | | | 260 | 9,750 |
| B14, `diagram` (#23) | | 150 | | 9,900 |
| B14, the other kinds (#38–#44) | | 250 | | 10,150: over |
| B16 (#25) and B16b (#30) | lines given back | | | under 10,150 |

- Every amendment fits. What does not is the last 250 lines: HTML views for kinds no web page shows today. They
  keep drawing their fallback on the web (ADR open question 1).
- The estimate is good to one part in ten. If it runs over earlier, what waits, in order: B14's other kinds, B15's
  content kinds (no website is drawn in SwiftUI yet), B15's `composer`. A lane trims first and asks only when its
  own PR would cross the cap.
- What keeps it this low: the shapes are written once in Rust and generated (not counted) for TS and Swift, so
  the chat app's 570 lines of hand-written Swift models become about 210; expressions need no parser; B16 and B16b
  should give lines back as views stop reading keys.

## The queue app

| # | Does | Deletes | Blocked on |
|---|---|---|---|
| the stream issue, slices 1–7 | as the screen prototype's ADR: the pin, tokio, the hub, the device stream, patch in place, lane tails, gates | the diff in `screens.rs`, `web/src/ops.ts`, the per-screen streams | slices 1–3: nothing from blocks; slice 4 (the pin) needs N1: B1b (#26) and B2 (#13, merged); slice 6 needs N2: `stream.ts` and `patch.ts` (B2, #13, merged) and the generated types (B1b, #26) |
| **D1** schemes | serve takes the named schemes from the theme repo's crate (its `schemes()`, pinned beside blocks, q2115), parses them as `blocks::theme::Scheme` and gates them and the owner's own on load; the page hands them to the shell (`mount`'s `schemes`) and takes a scheme's CSS from the package | `assets/schemes/`, `web/src/schemes.ts` (the gate in the browser) | B4 (#6, #27, merged) |
| **D2** the renderer | the page draws through the package's `render`; the Herd block becomes `AppBlock` `herd` with a fallback; the queue app's own rules become its `app.css` on the hooks; `web/src/theme.ts` becomes its `Theme` port over `legacy-board/` | `web/src/blocks.ts`, the generic rules of `board.css` | B5 (#15), stream slice 5 |
| **D3** the shell and `layout.json` | `main.ts` becomes one `mount`; the places list becomes the queue app's `layout.json`, checked by `blocks::layout::check` with its contract | the generic parts of `web/src/main.ts`, the inlined `PL` | B3 (#14), B6 (#16), D2 |
| **D4** typed builders (q2063) | the `json!` blocks in `screens.rs` and `serve/chat.rs` become the crate's constructors; a `json!` ban on those paths in the queue app's `arch.toml` | about 170 `json!` blocks | B1b (#26); any time after stream slice 1 |
| **D5** the old stream route | | `GET /screens/<x>/stream`, the use of `wire::old` | C5 |
| **D6** the queue app's art onto `packs/` (open question 4) | the page's `Theme` is the package's `packs`, over the theme repo's `packs/` served from its crate; a design stage first | its copy of the theme repo's assets, its own theme sync script, its `Theme` port | D2, B4 (merged), the owner |
| **D7** headless (q2058) | its verify recipe (`verify.md`) and the WebKit tests of blocks screens call `blocks-shot`; the perf gates (q2019) read its `report.json` | `webview.mjs` where it drives a blocks screen | B7 (#17), D3 |

After D3 the queue app's `web/src` holds `main.ts` (the `mount` call), `herd.ts`, `app.css`, its pairing, alerts and
timings.

## The chat app

| # | Does | Deletes | Blocked on |
|---|---|---|---|
| **C1** the pin and the schema | `blocks` in `Cargo.toml` and `deny.toml`; its plugin check command validates against `blocks::SCHEMA` (the chat app keeps only its `attach` definition); its core crate's `blocks.rs` builds with the crate's types; the `json!` ban on its builders | `docs/plugins/screens.schema.json` | B2 (#13, merged), B1b (#26) |
| **C2** layout | the chat app's server's `layout.rs` keeps the file watch and the routes and calls `blocks::layout` with its contract; the app decodes with `Blocks.Layout`; the SwiftPM pin and the pin test | the rules in `layout.rs`, the core module's `Layout.swift`, `LayoutTransition.swift`, the layout fixtures | B3 (#14) |
| **C3** theme | `look.rs` keeps the pack loading and calls `blocks::theme`; the first-party schemes and packs come from the theme repo's crate (its `schemes()` and `packs()`), pinned beside blocks (q2115), parsed with blocks' types and checked with `check_pack` | the gate, `Scheme` and `Style` in `look.rs`; `design-system/schemes/`; its theme-pack manifest and its build step; `packs/fixtures/styles`; the core module's `Style.swift` | B4 (#6, merged), B4b (#27, merged) |
| **C4** the SwiftUI package | its SwiftUI module draws through `BlocksView` and `SlotView`; the chat app's own kinds (home, menu, persona, pairing, chats) are `AppBlock`s with fallbacks, registered with `appBlocks`; its components go through `SlotView`'s closure | the core module's `JSONValue.swift`, `Screen.swift`; the SwiftUI module's files B9 and B3 list (about 2,800 lines) | B9 (#5, merged), C2, C3 |
| **C5** the device stream: one issue for the server half, one for the app half | the app follows the queue app's screens on `GET /stream` with `Replica`; the chat app's server's own screens publish through `Shelf` on the same protocol | `LiveScreen`'s own op code, the per-screen `{seq, ops}` streams | the app half: B9b (#28); both: stream slice 4 |
| ~~**C6** the embedded HTML renderer~~ | dropped: the chat app has no web client (it was deleted) | | |
| **C7** headless (q2058) | the snapshot frames of blocks screens and the verify recipe use `BlocksSnapshot` | `Pixels` and `Frame.render` in its UI tests, for those frames | B10 (#19), C4 |

The chat app's snapshot frames are the gate of C2, C3 and C4: each passes them unchanged. C5 changes its own stream
routes, so it should get a short ADR in the chat app before it is queued.

## Later, not in blocks#2 (q2069)

| # | What | Needs first |
|---|---|---|
| **L1** a Rust desktop renderer (Linux, Windows, macOS; no HTML, no JS) | its own ADR ([`docs/architecture/desktop/`](../desktop/adr.md)) picks egui, iced or Slint; it links the crate, so `patch`, `mirror` and `eval` are the crate's; it passes `renderers.md` section 7 with a harness of its own | B13 |
| **L2** a wasm build of the core: no-go (#46, q2240; [`wasm-core`](../wasm-core/adr.md): 264 KB gzipped against 2.8 KB of TS) | `patch`, `diff`, `mirror`, `eval` and `view` compiled to wasm; `stream.ts`, `patch.ts` and `behave.ts` become calls into it. The crate's bans already keep those modules free of the host | B11, a measured bundle size |
| **L3** a markdown reader for `prose` | `Prose::from_markdown`, Rust only: the tree is what travels, so no renderer changes | B8 |

Each is a cap raise of its own when it is queued.

## What each app holds at the end

| | the queue app | the chat app |
|---|---|---|
| its data | the screen builders, the hub, the lane tails | the stores, the hub, core's screens |
| its kinds | `herd` | home, menu, persona, pairing and chat blocks |
| its layout | `layout.json` (tabs, cards, menu rows) | `layout.json` and its contract (`chat`, `sidebar`, `scanner`, `settings`, …) |
| its style layer | `app.css` | its `BlockStyle`s |
| its islands | none yet | none yet |
| its transport | serve on tokio, SSE | its server, SSE |
| from blocks | everything else | everything else |
