## Summary

Decision: a tool call can hold blocks (a diff, a table, anything a message holds) beside its text body. Closed, it looks like today's row with its ›. Opened, it shows the body text first and then the blocks, inside the tool's own box under a hairline. A new helper builds a diff from a file's before and after texts, the way git shows it: 3 lines of context, nearby changes joined into one hunk, and a `+2 −1` summary. Apps don't need their own diff code or a new dependency.
Screens: the queue app's lane with an opened Edit, the tool's states (closed, open with body and blocks, blocks only, failed), and seven before/after cases of the diff helper. Each at 1440 and 390.
Open questions: (1) No pack from the theme repo is pinned in Cargo.toml, package.json or Package.swift, so these use the repo's default theme. (2) An opened tool's blocks have no height cap, but a body over 12 lines scrolls at a fixed height. Is that fine for a long diff? (3) The helper's summary is numbers and signs only (`+3`, `−4`, `+2 −1`, none when nothing changed), so the app never gets English text from it. OK?

## Images

| Image | What it shows |
|---|---|
| `tool-lane-1440.png`, `tool-lane-390.png` | the queue app's ACP lane (an issue in the queue app, its mockup `3-lane`): a queue app line, then the agent's message with Read, Edit and a running Bash. The Edit is open. Its body line (`The file has been updated.`) and its diff belong inside the Edit's box (STAND-IN). The diff is what `Diff::between` gives for the real file: `@@ -40,9 +40,9 @@`, 3 lines of context, two changes 1 line apart joined in one hunk, summary `+2 −2`, which the app also uses in the tool's summary |
| `tool-states-1440.png`, `tool-states-390.png` | 1: closed is today's row. › shows when the tool has a body **or** blocks. With neither, there's no › and nothing opens. 2: open, body first, then blocks. 3: open with blocks only (MultiEdit: one diff per file, a new file's `@@ -0,0 +1,3 @@`). 4: a failed tool keeps its red mark and red summary. Open, it shows its error body and then the diff it was asked to make |
| `diff-between-1440.png`, `diff-between-390.png` | The diff helper on 7 inputs: 1 one changed line, 3 context lines each side; 2 changes more than 6 unchanged lines apart give two hunks; 3 changes 6 or fewer apart give one hunk; 4 empty before: `@@ -0,0 +1,3 @@`, `+3`; 5 empty after: `@@ -1,3 +0,0 @@`, `−3`; 6 a newline at the end lost: git's `\ No newline at end of file` line, drawn as context as `diff` draws it today; 7 the same text: no hunks and no summary, so the diff draws its header only |

## Rules impl follows

- **Schema.** `Tool` gets `blocks: Option<Vec<Block>>` beside `body`, the same shape as `Message.blocks`. `just gen` updates the schema, the TS and Swift types and the sample. Ids inside it count for `Built::check`'s unique-id rule, and patch ops reach blocks inside a tool the way they reach blocks inside a message, so an app can add the diff once the Edit is done. The core sample adds one tool with a body and a diff. The stress fixtures follow the kind table.
- **Web** (`render/kind/tool.ts`). The head is a button when `body` or `blocks` is set, with the same open key, `aria-expanded` and ›. The opened region holds the `pre.tob` body (if any), then each block through `render`, inside the tool's box with the same padding and a 1px `--edge` hairline under the head. It adds no new token or raw size.
- **SwiftUI** (`Kind/Tool.swift`). Same rule: `head(chevron:)` when either is set, and when open, `shown(text)` then the blocks through the normal block view, inside the same background and border.
- **`Diff::between(file, before, after) -> Diff`** in `kind/core/diff.rs`, with no new dependency. Lines are split on `\n` (a `\r` stays part of its line). It uses a shortest-edit (Myers) line diff with a removed line before its added line, 3 lines of context, and hunks less than 7 unchanged lines apart joined. Headers are git's `@@ -a,b +c,d @@`: the count is left out when it is 1, and the start is 0 when the count is 0. The no-newline marker appears only when the last line's newline differs. The summary is `+A −R` (U+2212), with a zero side left out and `None` when equal. There is no index, slice, cast or panic: lint holds it. If the edit search would go past a fixed bound, it returns one hunk that removes all and adds all, so huge unrelated texts stay cheap. Tests pin the 7 cases drawn here, plus a property test showing that applying the hunks to `before` gives `after`.
- **For apps line:** `tool.blocks` and `Diff::between`; nothing changes for an app that sets neither.

## Stand-ins

Each is marked "⚠ STAND-IN" in the images.

- The opened tool with its body and blocks inside its box: Blocks has no `tool.blocks` yet. This is blocks#612 itself, so nothing new is filed. The body and diffs are drawn after the closed tool row instead, and the MultiEdit is given a blank body only to show its ›.

## blocks check

On `screens/` (a scratch folder whose `.blocks/guard.json` points at them, harness `web/shot/cli.ts`):

- `blocks check --all`: `3 screens checked: 0 new errors, 0 known, 0 ignored, 0 warnings. PASS`
- `blocks check --all --render`: `1 new errors … FAIL`. `render/overlap` on `tool-lane`, `tool#t1` covers `tool#t2`: two tool rows stacked in a message share their 1px border. This comes from Blocks' own drawing, with no app CSS, and the queue app's `3-lane` mockup shows the same finding. I left it to the owner whether to file it.

## Files

`screens/*.json` are the three screens, drawn by Blocks' own renderer (`web/dist`, WebKit) through `blocks check --shot <name>` at 390 and 1440. Since `--shot` crops to one viewport, the PNGs here are the same harness (`web/shot/cli.ts --screen … --size 390x<h>` / `1440x<h>`) with a taller height so each whole screen shows. The diffs in the fixtures are git-style output computed from real before/after texts. There is no hand-written CSS, and nothing moves, so there is no clip.

## Renders

The PNGs and `screens/*.json` named above are not kept in this folder: only this README lands under `docs/design/`. They stay in this branch's history at commit c154f6fe (`git show c154f6fe:docs/design/tool-blocks/<file>`).
