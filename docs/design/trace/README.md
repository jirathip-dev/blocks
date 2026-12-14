## Summary

Decision: consecutive settled tool calls inside any message automatically collapse into a single compact trace rail on a version bump, with zero schema changes; running or failed tools stay visible until settled, and single tools stay unchanged. Explicit agent traces reuse the existing collapsible section with a trace look and typed steps on tool (thought, tool, source, plan), so the same vertical rail works in both chat threads and ops dashboards, keeping a fixed one-row height while streaming for zero scroll jump and preserving open state across patches. Inline code blocks and tool output logs automatically gain a compact Wrap toggle beside Copy whenever lines overflow horizontally, plus optional line highlights with a left accent bar (red on failed tools) while leaving line numbers and syntax colours to the standalone code block.
Screens: an agent conversation with auto-grouped settled tools, a live streaming trace, and an overflowing highlighted code block; an expanded trace rail showing thought, tools (with wrapped highlighted output), numbered sources, a plan checklist, and auto-grouping boundary cases; and an ops deploy screen with standalone collapsed and failed trace rails, unwrapped error-highlighted logs, and short versus overflowing code blocks. Clean light at 1440 and 390, no stand-in cards.
Open questions: (1) Should a message get an optional opt-out flag for automatic settled-tool grouping, or keep it unconditional with no extra knob (recommended, since single, running, and failed tools already stay visible)? (2) For short single-line tool bodies that do not overflow, keep Copy visible in a quiet header bar for parity with code blocks (recommended) or hide the utility bar until a body is multi-line, highlighted, or overflowing?

## Images

| Image | What it shows |
|---|---|
| `agent-chat-light-1440.png`, `agent-chat-light-390.png` | **Chat surface — automatic grouping, live trace, and inline code controls.** Turn 1: three consecutive settled (`Done`) tools emitted with zero consumer schema changes collapse automatically into one compact 44 px trace rail (`✓ Read, Edit, Test · 3 tools ›`). Below it, an overflowing Rust `Part::Code` block automatically shows `Wrap` (off, horizontal scroll inside the box) beside `Copy`, with opt-in highlighted lines 3–4 wearing the `--l` accent bar. Turn 2: a live explicit trace section stays one fixed 44 px row while streaming (`↻ Thinking 4s · 2 tools · 1 source ›`) so live ticks cause zero scroll jump, above a streaming reply and working glass composer pill. |
| `trace-expanded-light-1440.png`, `trace-expanded-light-390.png` | **Expanded trace rail anatomy and auto-grouping boundaries.** Top: an expanded explicit trace rail (`✓ Thought 4s · 3 tools · 2 sources · Plan 2/2 ⌄`) connecting every step along a 1 px `--edge` vertical rail that stops cleanly at the last step's node: muted `Thought` with tabular duration (`4s`), collapsed `Read` and `Edit` tools, expanded `Test` tool with `Tool.body` (`✓ Wrap` active beside `Copy`, word-boundary wrapping at 390 px, opt-in highlighted line 2), clickable numbered `Source` rows (`1`, `2` with `--link` titles and `↗`), and a `Plan 2/2` checklist. Bottom: boundary rules — a single settled `Read` tool remains ungrouped; in `[Done, Done, Failed]`, only the two settled tools collapse (`✓ Read, Edit · 2 tools ›`) while the failed `Test` row stays immediately visible below with its red mark. |
| `ops-logs-light-1440.png`, `ops-logs-light-390.png` | **Ops dashboard surface (no `Message` bubbles) and wrap/highlight states.** Under the `Rollout status` row (`Failed`), a standalone settled trace `Section` sits collapsed (`✓ Preflight · 4 tools · 2 sources ›`), followed by an expanded failed ops trace (`✕ Thought 6s · 2 tools · Plan 1/2 ⌄`) whose opened failed `Healthcheck` step shows `Tool.body` unwrapped (horizontal scroll, `Wrap` auto-shown beside `Copy`) with opt-in lines 2–3 highlighted in `--r` error tone, and a live `Plan 1/2` checklist. Below, two `Part::Code` blocks contrast automatic wrap detection: a short `sh` command hides `Wrap` (only `Copy` shows), while an overflowing `yaml` block shows `✓ Wrap` active beside `Copy` with full-height highlight bars across wrapped continuations. |

## Reuse

- **Zero new block kinds (strictly additive v3, `SCHEMA_VERSION = 3`):** extends existing `Section`, `Tool`, and `Part::Code` (`crates/blocks/src/kind/core/section.rs`, `tool.rs`, `prose.rs`). Older v3 clients ignore unknown optional fields and still render a foldable `Section`, `Tool` rows, and `Part::Code` with zero wire breakage.
- **Look & surface tokens:** uses `clean` (`site/looks.json`, `surface: "glass"`), existing tokens only (`--bg`, `--card`, `--edge`, `--line`, `--fg`, `--mute`, `--l`, `--link`, `--g`, `--fk-g`, `--r`, `--fs-meta`, `--font-code`, `--s1`–`--s4`, `--hit`, `--ctl`, `--mark`, `--ring`, `--radius`, `--r-pill`, `--enter`, `--motion`, `--ease`). Zero new colour tokens or raw sizes.
- **Copy control (`#1048`):** reuses `.pcode-h`, `.pcode-l`, `.cpy`, and `wireCopy` (`web/src/render/kind/prose.ts`, `web/src/render/text.ts`), extending the same compact utility bar to `Tool.body` without duplicating `#1040`'s standalone `code` block (no line numbers, no syntax colours, no line tap).
- **Tool glyphs & clock:** reuses `glyph()` (`↻` running, `✓` done, `✕` failed) and `clock()` / `secs()` (`web/src/core/clock.ts`) for live duration formatting.

## Rules impl follows

### 1. Schema (strictly additive v3, `SCHEMA_VERSION = 3`)

- **`Section` (`crates/blocks/src/kind/core/section.rs`):**
  - Add `words!(SectionLook { Default, Trace });` and optional `look: Option<SectionLook>` on `Section`.
  - Relax `Section::unfit`: `fold` is allowed when `header` is omitted if `look == Some(SectionLook::Trace)` (the renderer derives the summary from the trace steps).
- **`Tool` (`crates/blocks/src/kind/core/tool.rs`):**
  - Add `words!(ToolKind { Tool, Thought, Source, Plan });`, `words!(TraceItemState { Todo, Running, Done, Failed });`, and `wire! { pub struct TraceItem { label: String, state: TraceItemState } }`.
  - Add optional fields on `Tool`:
    - `kind: Option<ToolKind>` (defaults to `Tool`)
    - `since: Option<String>` (RFC 3339 timestamp for live elapsed time while `Running`)
    - `duration_ms: Option<u64>` (settled duration in ms, formatted as `320ms`, `4s`, `1m 12s`)
    - `tap: Option<Tap>` (clickable action or URL, primarily for `Source` steps)
    - `items: Option<Vec<TraceItem>>` (checklist entries for `Plan` steps)
    - `highlight: Option<Vec<u32>>` (1-based line numbers to highlight inside `Tool.body`; out-of-range or duplicate entries are ignored safely)
- **`Part::Code` (`crates/blocks/src/kind/core/prose.rs`):**
  - Add `#[serde(default, skip_serializing_if = "Option::is_none")] highlight: Option<Vec<u32>>` (1-based line numbers; continuous across `fold` head and tail).
- Run `just gen` to update schema, sample, TS, and Swift types.

### 2. Automatic settled-tool grouping inside `Message.blocks`

- **Trigger (automatic default on bump, zero consumer schema changes):** while walking `Message.blocks` in order, group every maximal consecutive run of **2 or more** `Block::Tool` items where every item has `state == Done` (and `kind` is `None` or `Some(ToolKind::Tool)`).
- **Boundaries:**
  - A single `Done` tool stays an ordinary tool row (never wrapped in a rail).
  - Any `Running` or `Failed` tool breaks the run and stays directly visible outside the collapsed rail. When a `Running` tool adjacent to a settled run transitions to `Done`, it joins the run automatically.
- **Summary text:** up to 3 distinct tool names in first-seen order (appending `…` if more than 3 distinct names), joined by `, `, followed by ` · <N> tools` in `--mute` tabular numerals (e.g. `Read, Edit, Test · 3 tools`).
- **Stable open-state preservation:** key the open state by `trace:<message.id>:<first-tool-id-or-index>`. If the user opens the rail before another tool settles into the run, it stays open cleanly without snapping shut or jumping scroll.

### 3. Explicit trace rail (`Section` with `look: "trace"`)

- **Works everywhere:** renders identically inside `Message.blocks` (chat/agent) and directly inside `Screen` / `Section` (ops dashboards).
- **Summary header:** uses `Section.header` when provided; otherwise auto-derives a compact summary in order from its steps using tabular numerals:
  - Thought duration (`Thought 4s` when settled, `Thinking 4s` when a thought step is running)
  - Tool count (`3 tools`, or `1 tool`)
  - Source count (`2 sources`, or `1 source`)
  - Plan progress (`Plan 2/3` from `items`)
  - Joined by ` · `. Status glyph is `✕` (`--r`) if any step is `Failed`, else `↻` (`--fk-g`) if any step is `Running`, else `✓` (`--l`).
- **Live streaming with zero scroll jump:**
  - When collapsed (`fold.open` false / omitted while settled, or user closed it), the rail stays strictly one fixed-height 44 px row (`min-height: var(--hit)`, single-line `text-overflow: ellipsis`). As steps tick (`Thinking 2s` → `Thinking 4s` → `Thought 4s · 3 tools · 2 sources`), height stays constant (0 px delta).
  - Open/closed state is keyed by `trace:<section.id>` and preserved across `merge`, `insert`, and `append` streaming patches; an opened rail never auto-collapses out from under the user.
- **Expanded vertical rail anatomy:**
  - Container: `1 px solid var(--line)`, `--card` fill, `--radius` corners; header button is ≥ 44 px tall (`aria-expanded`, trailing `›` rotating 90° when open).
  - Vertical connector: a `1 px` `--edge` line centered on the glyph column (`--s3 + --s4 / 2`), drawn between consecutive steps and stopping cleanly at the last step's glyph (never dangling beside trailing checklist items).
  - Step nodes have an opaque `--card` backing so the connector joins cleanly into each glyph:
    - **Thought:** `◦` (done) / `↻` (running), name + tabular duration, muted reasoning prose indented under the rail.
    - **Tool:** standard `Tool` row with outer border stripped inside the rail; failed tools retain `inset var(--mark) 0 0 var(--r)`.
    - **Source:** circular numbered tabular badge (`1`, `2`, …), `--link` title, `--mute` meta, trailing `↗`; full 44 px tappable button/link row when `tap` is set.
    - **Plan:** `☑` (all done) / `↻` (in progress) + `done/total` count, followed by indented checklist rows (`✓` `--g`, `↻` `--fk-g`, `○` `--mute`, `✕` `--r`).

### 4. Inline code / log controls (`Part::Code` and `Tool.body`)

- **Default scroll vs. wrap:** both `Part::Code` and `Tool.body` default to unwrapped horizontal scroll (`white-space: pre; overflow-x: auto`) inside their own container so code/log alignment is preserved and the page never overflows horizontally.
- **Automatic `Wrap` toggle:**
  - Shown automatically beside `Copy` (`#1048`) **only** when unwrapped content overflows the container width (`scrollWidth > clientWidth`). Short blocks that fit without overflow hide `Wrap`.
  - **Persistence while wrapped:** cache the unwrapped width (or re-measure on resize) so toggling `Wrap` ON does **not** hide the `Wrap` button; only hide it if the container widens past the unwrapped width.
  - **Control states & sizing:** both `Wrap` (`aria-pressed="false" | "true"`, accessible name `"Wrap lines"`) and `Copy` sit inside 44 × 44 px (`--hit`) button targets with compact `--ctl` visual pills. Active `Wrap` wears `--edge` fill, `--fg` text, and a leading `✓` (`✓ Wrap`) so state is never colour-only.
  - Wrapped mode uses `white-space: pre-wrap; overflow-wrap: break-word` so identifiers wrap at word boundaries first and only break ultra-long tokens when needed.
  - `Copy` always copies the exact raw source text (`\n`-joined) with no highlight markup artifacts.
- **Opt-in line highlighting (`highlight: [1-based lines]`):**
  - Each line renders in a full-width row span (`min-width: 100%` inside a `min-width: max-content` code container when unwrapped) so the highlight band spans the full scrollable width when scrolled horizontally, and wraps seamlessly across continuation lines when wrapped.
  - Visual treatment: `box-shadow: inset var(--mark) 0 0 var(--l)` with `--edge` fill on `Part::Code` (over `--card`) or `--line` fill on `Tool.body` (over `--bg`), and `--fg` ink; on a `Failed` tool's `body`, the left accent bar switches to `--r`.

### 5. Motion, accessibility, and 4-renderer parity

- **Motion:** chevron rotation animates `transform` only over `calc(var(--enter) * var(--motion, 1))` with `var(--ease)`. Running glyphs use the existing spinner rule; under `prefers-reduced-motion: reduce` (and SwiftUI `accessibilityReduceMotion` / desktop reduced motion), all transitions and spinners stop cleanly.
- **Accessibility:** every trace toggle, step toggle, source link/button, `Wrap`, and `Copy` control has an explicit accessible name and ≥ 44 × 44 px hit target; running traces mark `aria-busy="true"` on active steps without stealing focus or spamming live announcements on every tick.
- **4 renderers:**
  - **Web (DOM + React):** `web/src/render/kind/message.ts`, `section.ts`, `tool.ts`, `prose.ts`, `web/react/src/`, with `ResizeObserver` overflow detection for `Wrap` and `c.open` persistence.
  - **`site` HTML (`crates/blocks/src/site`):** auto-groups consecutive `Done` tools and renders `Section(look: "trace")` using native `<details>`/`<summary>` (zero JS); renders the `Wrap` toggle with a zero-JS checkbox + `<label>` switch whenever `max_line_chars > 48` (keeping 44 px hit target), plus highlighted line spans.
  - **SwiftUI (`BlocksUI`):** `DisclosureGroup`/custom rail toggle keyed by stable state ID, `ScrollView(.horizontal)` vs. wrapped `Text` with `onGeometryChange` overflow detection for `Wrap`, `Button` / `Link` source rows, VoiceOver labels and traits.
  - **Desktop (`blocks-desktop`):** vertical rail painter + collapsible state map, horizontal `ScrollArea` vs. wrapped layout measured through `bidi` and `words`, AccessKit expanded/pressed states.
- **Fixtures & gates:** add parity fixtures in `fixtures/blocks/` (auto-grouped tools, boundary single/failed tools, live + settled explicit traces, short vs. overflowing `Part::Code` and `Tool.body` with wrap and highlights, plus long-text and empty stress cases); verify `blocks check --render` at 390 and 1440.
- **For apps line:** `section.look: "trace"`, `tool.{kind,since,duration_ms,tap,items,highlight}`, `Part::Code.highlight`, automatic grouping of 2+ consecutive `Done` tools in `Message`, and automatic `Wrap` toggle on overflowing `Part::Code` and `Tool.body`.

## Stand-ins

No `⚠ STAND-IN` cards appear in the images; every shot renders the target Clean layout over Blocks' real DOM via `proposal.css` and `preview.js` because the following primitives are built by this issue itself ([blocks#1093](https://github.com/jirathip-dev/blocks/issues/1093)):

- **Automatic settled-tool grouping rail in `Message.blocks`** (`agent-chat`, `trace-expanded`): built by `#1093`.
- **Explicit trace rail (`Section.look: "trace"`) and typed steps (`Thought`, `Source`, `Plan`)** (`agent-chat`, `trace-expanded`, `ops-logs`): built by `#1093`.
- **Auto `Wrap` toggle on overflowing `Part::Code` and `Tool.body`, plus opt-in `highlight` line bands** (`agent-chat`, `trace-expanded`, `ops-logs`): built by `#1093`.
- **Streaming tick / expand motion:** a still shot cannot pin a frame of motion; motion and zero-scroll-jump rules are specified above.

## blocks check

Ran from `docs/design/trace` with `.blocks/guard.json` pointing at `screens/`, `proposal.css`, `preview.js`, and `web/shot/cli.ts`:

```sh
blocks check --all --render
```

Last line:

```
3 screens checked: 0 new errors, 0 known, 0 ignored, 0 warnings. PASS
```

## Files

- **Screens:** `screens/agent-chat.json`, `screens/trace-expanded.json`, `screens/ops-logs.json` (valid core Blocks v3 JSON).
- **Look & preview:** `clean.css` generated from `site/looks.json` (`clean`, `surface: "glass"`) via `web/src/core/look.ts`'s `css()`; token-only `proposal.css` and `preview.js` previewing `#1093` over Blocks' real DOM; `.blocks/guard.json`.
- **Renders:** drawn via `render.sh` using `web/shot/cli.ts` (Playwright WebKit on `web/dist`), light scheme, 1440 × 900 and 390 × 844 (`{agent-chat,trace-expanded,ops-logs}-light-{1440,390}.png`). No clip (motion specified in text per `.drover/design.md`).

## Renders

`1093-trace/` at 9468775
