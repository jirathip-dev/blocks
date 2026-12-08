# The guard: renderer parity (blocks' own CI)

`crates/blocks/tests/guard/parity.rs`, in CI's `test` gate, holds every renderer to every field of each kind it draws:
HTML (`web/src/render/kind`), React (`web/react/src/kinds`), SwiftUI (`swift/Sources/BlocksUI/Kind`) and egui
(`crates/blocks-desktop/src/draw`). For each kind in `schema/blocks.schema.json` (but `id` and `show`, which every
block has) it reads the renderer's files named for the kind (or its type, or a kind sharing that type, such as
`sheet` and `modal`; the screen also reads the renderer's shell) and lists each field no `.field` read names. A
kind a renderer does not draw natively (no file, or egui's `DRAW = None`) is skipped: its fallback draws it.

Today's gaps are in `ci/parity/known/<renderer>/<kind>.txt`, a line per field: `<field> #<issue>`. `<renderer>` is
`html`, `react`, `swift` or `egui`. A file is never empty: the last line out deletes the file. The test fails on a
gap not listed (draw the field, or add its line with the issue that will) and on a stale line, a gap that is read
now (drop the line). A gap with no issue of its own yet names #492, the issue that found it.
