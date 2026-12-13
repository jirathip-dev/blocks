# extensions: who may call whom (#794)

## 1. The modules

```
a package ──▶ Extensions ──and / extend / merging──▶ the app's one Extensions ──▶ the renderer's entry point
                                                                                       │
Rust core   blocks::extensions ──kinds()──▶ Built::check, guard::lint, testing::gate   │  (names only)
desktop     blocks_desktop::Extensions ──▶ Kit ──▶ Stage::show ──▶ cx, island          ◀┤
web shell   core/extend.ts ──▶ shell/extensions.ts ──▶ mount, adopt ──▶ host ──▶ Ctx.apps ──▶ render/block.ts
React       core/extend.ts ──▶ react/src/view.ts ──▶ useCx ──▶ Cx.kinds, Cx.islands
SwiftUI     BlocksUI/Extensions.swift ──▶ \.extensions ──▶ AppBlockView, IslandBlock, Styled, Finished
```

| Module | May use | May not | Enforced by |
|---|---|---|---|
| `crates/blocks/src/extensions.rs` | `kind` (for `Block::KINDS`) | serde, any other layer, a view type | the new `extensions` layer in `arch.toml`; `deny.toml`'s transport bans; the `targets` and `client` gates |
| `built`, `guard`, `testing`, `tree`, `site` | their `app: &[&str]` | `extensions` | their layers' `may_use`, which do not gain it |
| `blocks-desktop/src/island.rs`'s `Extensions` | `blocks::Extensions`, its own `View`, `Make`, `Wrap` | `Look`, `Art`, `Pictures` | the `desktop-cx` layer, which is under `desktop-stage` and cannot reach `Kit`; the struct has no field for them |
| `blocks-desktop/src/stage.rs` | `Extensions` through `Kit` | its own maps of kinds, islands and wraps | `Kit` holds one `Extensions`; the three old methods are one line each |
| `web/src/core/extend.ts` | nothing | the DOM, `render/`, `shell/` | the existing bans on `document.` and `render/` in `web/src/core/**` |
| `web/src/shell/mount.ts`, `adopt.ts` | `extend`, `customElements.define`, the `<link>` it appends | handing the bundle to `render/` | `Ctx` gains no field: `render/` still reads `Ctx.apps` |
| `web/src/render/**`, `web/src/island.ts` | `Ctx.apps`, `customElements.get` | `customElements.define`, the bundle | S2's `[[ban]]` on `customElements.define` outside `web/src/shell/**` |
| `web/react/src/**` | `extend`, its own `Extensions` | the shell's `Extensions`, `customElements` | tsc: the two types share no view type |
| `BlocksUI/Extensions.swift` | `AppBlocks.Draw`, `IslandDraw`, `BlockStyle`, `FinishStyle`, `Block.tags` | `Look`, `AppBlocks`' `figure`, `poster`, `unknown` | the struct has no field for them |
| `BlocksUI` views | `\.extensions` | the four old environment entries | they are deleted in S3; the compiler |
| `BlocksSnapshot` | `.extensions(_:)` | its own copy of each registration | one `Snapshot.extensions`; the four twins are one line each |
| a package | `Extensions`, the public draw types | a side effect at import: defining an element, linking CSS, a global | none in this repo: `docs/consume/packages.md` says it, and a bundle is a value, so there is nothing to run |

A renderer never asks which package a view came from, and a package never asks which app it is in. That is the whole
boundary.

## 2. A bundle, from empty to handed over

```mermaid
stateDiagram-v2
    [*] --> Open: Extensions::new() / empty
    Open --> Open: a kind or an island under a new name / added
    Open --> Open: a style for a kind or a finish / added, in place of an earlier one for it
    Open --> Open: merged with another, no kind or island shared / both; the other's styles are the later ones
    Open --> Refused: a kind under a core kind's name / Core, clash
    Open --> Refused: a kind or an island it has already, added or merged in / Twice
    Open --> Handed: the app gives it to Kit, mount, BlocksView or .extensions
    Handed --> Handed: a draw reads it / never changed
    Refused --> [*]: the error names the name; the app's start or its test fails
    Handed --> [*]: the view goes
```

`Refused` is a value (`Err`, a thrown `Twice`, a thrown `ExtensionsError`), never a panic. There is no `boot` state:
nothing in a bundle runs before a block is drawn, so no bundle can depend on another having run.

## 3. One block, at draw time (unchanged)

| The block | Drawn by, first that fits |
|---|---|
| a core kind | core's view, inside the bundle's style for that kind if it has one; never a bundle's view |
| any other `type` | the bundle's kind of that name; else its fallback row |
| an `island` | the bundle's island of that `name` (web: the element once defined); else its fallback |
| a part wearing a finish | the bundle's style for that finish (SwiftUI), the page's CSS (web); else core's paint |

An island's own life (fallback, mounted, props merged, removed) is the statechart in
`docs/architecture/blocks/renderers.md`, part 4, and does not change.
