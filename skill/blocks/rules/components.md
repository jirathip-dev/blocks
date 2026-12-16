---
description: complete core kind, field type, and theme axis selection matrix
---

# Component, Field & Theme Axis Selection Matrix

Use this matrix to pick the exact Blocks primitive, form field type, or theme axis for each job. Every active core kind, field kind, and theme axis registered in `blocks` is listed below and enforced by the skill/stale guard rule.

## Quick "when to use X vs Y" decisions

- **`list` + `row` vs `table` vs `card`**: use `list` + `row` for scannable hairlined collections; use `table` for multi-column typed data needing sort, filter, totals, or export; reserve `card` for distinct proposals, approvals, or alert callouts.
- **`choice` vs `picker` field**: use `choice` for <= 10 visible options (buttons, image grid, or chips); switch to a `picker` field (`search: true`) once options exceed 10 or need typeahead/multi-select.
- **`choice` cards vs `card` blocks vs follow-ups**: use `choice` with `layout: "cards"` (or option `icon`/`subtitle`/`badge`) for a guided agent decision between a few rich options; use `card` for a standalone proposal; use `choice` with `style: "follow_up"` for one-tap suggested next prompts in a chat.
- **`form` vs `config` vs `lines`**: use `form` for task submission; use `config` for workspace/app settings (with `groups`, `live`, or `autosave`); use `lines` for repeating line-item rows with add/remove and running totals.
- **`section` (`side`) vs `nav` vs `modal` (`variant: "side"`)**: use `nav` for app-wide navigation; use `section` with `side` + `drawer` for persistent in-screen master-detail context; use `modal` with `variant: "side"` for transient inspection/editing.
- **`stat` vs `gauge` vs `chart`**: use `stat` for KPI tiles and inline sparklines; use `gauge` for a single 0–100 dial with named thresholds; use `chart` for multi-series plots, box plots (`box`), and heat maps (`heat`).
- **`alert` vs `toast` vs `card`**: use `alert` for a persistent in-flow banner (stale data, a degraded runner, a validation summary, a load error with Retry); use `toast` for ephemeral feedback after an action; use `card` for a proposal or approval with its own body.
- **`skeleton` vs `"Loading..."` text**: draw a loading state with `skeleton` presets (`card`, `list`, `table`) shaped like the live screen, so the layout does not jump when data lands; pair it with a `bad` `alert` and a Retry action for the error state.
- **`command` vs `tree` `search` vs a `search` field**: use `command` for a ⌘K palette of grouped actions and destinations run from the keyboard (in a `modal` or as the shell's ⌘K screen, or inline on a page); use a `search` field with `filters` to narrow a list or table of records; use `tree` `search` to filter a hierarchy.
- **`list` (`style: "pairs"`) vs `list` vs `table`**: use a `pairs` list for one entity's label/value details (branch, SHA, status, owner), each row's `title` the label and its `value`, `badge`, `button` (a copy is a `button` whose `tap.copy` is the exact string) or `tap` the value, in `columns` 1–3 with hairlines and no box per pair; use a plain `list` of `row`s for a collection of entities; use `table` for multi-column data to sort or filter. Never stack bordered `row`s or `card`s to fake key/value metadata.
- **`toolbar` vs `section` header vs `screen.footer`**: use `toolbar` for a slim strip of search, filter, view switch (a `group` with one `pressed` item) and action items in `start`/`center`/`end`, with `low` items and `overflow` folding into one ⋯ menu on a phone; use `toolbar` with `style: "status"` as a standalone block at the bottom for quiet live telemetry (`10/10 lanes · staging · synced 4s ago`) in place of bulky `stat` or `card` chrome; keep a `section` title for a heading over its own blocks and `screen.footer` for a form's or wizard's submit bar.
- **`carousel` vs `images` vs `list` `across` vs `section` `columns`**: use `carousel` for a swipeable strip of whole blocks (comparison cards, stat groups, charts, inspection lists) where only a few fit at once; use `images` for a photo strip with a lightbox; use `list` with `across` for avatar tiles; use `section` with `columns` when every pane must stay in view side by side.
- **Citations + sources vs trace `source` steps**: in a grounded answer mark each claim with a `text` span's `cite: n` and list what it cites in a `list` with `style: "sources"` (row `n` is source `n`) inside a folding `section` (`fold`, header like `3 sources`), naming that list in the text's `sources`; keep retrieval steps the agent took in a `section` with `look: "trace"` and its `tool` `source` steps. Never invent a `sources` kind or write `[1]` markdown by hand.
- **`message` + `tool` + `composer` vs `terminal` + `keyrow`**: use `message`, `tool`, and `composer` for structured agent/team threads; use `terminal` + `keyrow` for raw PTY sessions.

---

## Core kinds

| kind | use when | avoid / use instead |
|---|---|---|
| `screen` | Root page container with top bar (`title`, `back`, `actions`), `status`, `trail`, `width`, `search`, `header`, or sticky `footer`. | Never nest `screen` inside another block; use `modal` for overlays. |
| `modal` | Overlay dialog, confirm/alert, tool window, trailing `side` drawer (`phone: "sheet"`), or near-full-screen workspace. | Never stack a second modal on top (`lint/overlay-stack`); never duplicate `close`/`cancel` with a manual Close button. |
| `section` | Titled band of blocks; supports `fold`, `columns`, `side` rail/column (`drawer` on phones), and kanban boards (`move`). | Never nest `section` inside `section` outside a `move` board (`lint/nesting`). |
| `list` | Hairlined vertical list of `row`s, horizontal avatar-tile strip (`across: true`), or a label/value details grid (`style: "pairs"`, `columns` 1–3), with explicit `empty` text; past 200 rows (or `virtualize: true`) only the rows in view are drawn. | Use `table` for sortable multi-column data; avoid wrapping every item in a `card`. |
| `row` | Single scannable item inside a `list` (or standalone sticky header): `key`, `title`, `subtitle`, `meta`, `value`, `bar`, `badges`, `buttons`, `peek`, `menu`, `current`, `unread`, `tick`, `rail`, `cells`. | Cap `buttons` at 3; keep row titles concise without prose paragraphs. |
| `card` | High-signal ask, proposal, run approval, or callout (`tone: "bad"`, `dot`, `avatars`, `badges`, `divider`, `buttons_at`). | Do not turn every list row into a bordered `card` ("box soup"); never nest `card` inside `card`. |
| `choice` | Pick from <= 10 options rendered as action buttons, a picture grid, named chips, option cards (`layout: "cards"`, or any option with `icon`, `subtitle` or `badge`: icon, label, badge and a 2-line subtitle, single or `multi`, one column on phones), or suggested next prompts (`style: "follow_up"`: pills under a `message` or above the `composer`, `mode: "send"` runs `action`, `mode: "fill"` puts the prompt in the composer, `across: true` keeps one scrolling line). | Never exceed 10 chips (`chips/too-many`); keep cards to <= 8 options and follow-ups to 3–5 short prompts (`chips/follow-up-many`); never add a new kind for follow-ups or cards; use `picker` field for larger or searchable option sets. |
| `form` | Structured input submission with typed `fields`, `groups`, `columns`, `inline`, `beside`, `autosave`, or `live`. | Use `config` for settings screens and `lines` for repeating line-item tables. |
| `config` | Settings screen built on `form` semantics with `groups`, `live` debounced updates, or `autosave`. | Use `form` for one-shot creation/action forms rather than persistent settings. |
| `secret` | Standalone write-only secret entry whose value is never echoed back. | Use a `secret` field inside `form`/`config` when editing secrets alongside other settings. |
| `run` | Command approval block showing the exact shell command for owner sign-off. | Use `tool` for already-running or completed tool calls inside a `message`. |
| `button` | Standalone action trigger (with optional `style`: `primary` / `plain` / `destructive`, `hint` explaining disabled state, or `form` binding). | Use `screen.actions`, `row.buttons`, or `card.buttons` instead of floating loose buttons; at most one `style: "primary"` button per container. |
| `stat` | KPI figure tiles (list of `items` or single inline tile) with `unit`, `tone`, `spark` sparklines, and optional `pick` single-select filter. | Use `gauge` for a single 0–100 dial with threshold marks; use `chart` for multi-series plots. |
| `text` | Short markdown, structured `parts`, or styled single-line copy. | Never dump long prose walls (`lint/text-wall`); break structured data into `list`, `table`, or `section`. |
| `carousel` | Horizontal snap-scrolling strip of child blocks (cards, stats, charts, media) with `item_width` (`compact`, `medium`, `wide`, `full`), `peek`, edge fades, ‹ › buttons and arrow keys on wide screens, swipe on phones, and `indicators` (`dots`, `counter`, `none`); `empty` text when it has no blocks. | Use `images` for photo strips; use `section` `columns` when every pane must stay visible; never nest a `carousel`, `screen`, `modal` or `nav` inside one. |
| `images` | Strip of one or more images with `alt` text and lightbox preview. | Use `media` for single sized video/image embeds with marks; use `pages` for paginated documents. |
| `web` | Fixed-height embedded web view (escape hatch tracked by `guard/hatch-grew`). | Prefer native Blocks kinds; never use `web` to bypass Blocks layout or theming. |
| `diff` | File diff viewer with optional `trimmed` single-row summary and `folded` header toggle. | Use `text` or `editor` when showing plain code without add/remove hunks. |
| `editor` | Editable source/text buffer with inline diagnostics/errors. | Use `text` field (`lines`) for short multiline form inputs. |
| `scene` | Live animated lane activity overview. | Use `list` or `table` for detailed inspectable queue rows. |
| `diagram` | State chart from source with node counts, or layered directed graph (`layout: "layers"`) with cycle highlights. | Use `chart` for numeric data series or `timeline` for calendar-day bars. |
| `composer` | Chat/console input box with `action`, picker `chips` (`name`, `cur`, `all`), `queued` messages, `working` status, `look: "pill"`, and `caret`. | Use `form` for structured multi-field inputs. |
| `lines` | Repeating rows of fields with add/remove, running totals, balance check, `autosave`, and foldable `detail` fields. | Use `table` for read-heavy grids without repeating line-item totals. |
| `hero` | Opening banner with title, lead line, picture, and primary actions (e.g., onboarding or empty landing). | Do not repeat `screen.title` inside a `hero` on routine data screens. |
| `media` | Single picture or video of a known aspect/size, with optional marks/annotations. | Always provide `alt` and explicit dimensions (`render/no-size`); use `images` for multi-image strips. |
| `nav` | Sidebar icon rail (`groups`, `brand`, `footer`, `pinned`, phone `labelled`/`drawer`) or horizontal link bar (`variant: "bar"`). | Every sidebar link needs `icon`/`image` (`nav/missing-icon`), <= 12 links per group (`nav/group-too-long`), and no unrelated content alongside it (`shell/side-chrome`). |
| `island` | Host-rendered client component with typed props in and named events out (tracked escape hatch; requires explicit size). | Always size it (`lint/island-unsized`); prefer core kinds unless interaction cannot be expressed declaratively. |
| `table` | Typed multi-column data grid with sort, filter, totals, row select, export, header bands, pinned columns, and `phone: "grid"`; past 200 rows (or `virtualize: true`) only the rows in view are drawn, sort, filter, totals and select still over every row. | Use `list` + `row` for simple single-column lists without sorting/export. |
| `steps` | Named step indicator with active step (or compact `style: "dots"` track). | Use `row.bar` inside a `section` for numeric progress bars instead of retired `steps.bars`. |
| `chart` | Multi-series bar/line charts, line plots (`plot`), box plots (`box`), and heat maps (`heat`). | Use `stat` (`spark`) for inline KPI sparklines; never use retired `plot`/`boxplot`/`heat` kind names. |
| `toast` | Short transient confirmation/error line in a `tone`, with optional undo action. | Use `card` (`tone: "bad"`) or field `error` for persistent errors that need reading or action. |
| `pages` | Server-rendered multi-page document viewer with paging, zoom, and PDF download. | Use `images` for photo strips or `media` for a single asset. |
| `timeline` | Day-axis schedule rows (`from` to `to`) with `move`/`stretch`/`draw` gestures and expandable `aside` detail blocks. | Use `table` for tabular lists without date-range bars. |
| `tree` | Nested hierarchy (files, repos, org charts, categories) with guide lines, expand/collapse, keyboard arrows, lazy `more` children, optional `search`, and `density: "compact"`. | Use `list` for flat rows; never fake nesting with indented rows. |
| `list` with `style: "sources"` | The sources a grounded answer cites: a hairlined numbered list (row `n` is source `n`: round index pill, `title`, `subtitle` as domain/path/line range, `body` as a two-line snippet, `tap` as its link), usually inside a folding `section` headed like `3 sources`; a `text` span's `cite: n` draws a small `[n]` pill that opens the section and jumps to row `n` of the list its `sources` names. | Use a `section` with `look: "trace"` for the steps the agent took; never write citation numbers as plain `[1]` text. |
| `list` with `style: "feed"` | Vertical activity stream or audit log: its rows on one rail with tone dots, `time`, `actor`, `body`, collapsible `detail` blocks, `density: "compact"`, and an earlier-entries `more`. | Use a plain `list` for rows a person scans or acts on, `timeline` for day-axis bars and `message` for conversations. |
| `import` | Spreadsheet upload, column mapping, row-error review, and one-step confirm flow. | Use `upload` field in a `form` for plain file attachment without column mapping. |
| `message` | Conversation turn (`role`, `name`, `avatar`, `time`, nested `blocks`, `files`, `activity`, `reactions`, `look: "group"`, or centred `system` divider). | Give every streamed `message` a stable `id` (`lint/stream-no-id`); keep empty messages out (`lint/empty-state`). |
| `tool` | Single tool invocation inside a trace/message with `name`, `state`, concise `summary`, and expandable `body`/`blocks`. | Keep `summary` short (`lint/summary-long`); use `run` when requesting pre-execution approval. |
| `glance` | Compact Live Activity / Dynamic Island / widget summary head and form parts. | Keep payload lightweight (`lint/glance-heavy`). |
| `gauge` | Single 0–100 value on a dial face with named threshold marks and companion mini-gauges. | Use `stat` for unbounded counters or currency figures. |
| `terminal` | Live styled terminal grid with cursor and keystroke action forwarding. | Use `tool` or `text` code blocks for static log output. |
| `face` | Animated ASCII face avatar (`face` preset or derived from `name`, with `state` loop). | Use `media` or `row.figure` for photographic avatars. |
| `keyrow` | Mobile/on-screen terminal modifier & navigation key bar (`esc`, `tab`, `ctrl`, arrows, `/`, `|`, `~`, `-`). | Pair only with `terminal`; do not use for regular app actions. |
| `alert` | Persistent inline callout banner in a `tone` (`info`, `ok`, `warn`, `bad`) with a `title`, markdown `body`, `dismiss` and up to 3 `actions`. | Use `toast` for ephemeral action feedback; use field `error` for one field's problem. |
| `skeleton` | Loading placeholder shaped like what is coming (`line`, `text`, `rect`, `circle`, `card`, `list`, `table`), shimmer off under Reduce Motion. | Use a `bad` `alert` with Retry when loading failed; never a bare "Loading..." text. |
| `command` | Command palette: a search field over `groups` of commands with icons, grey subtitles, badges and right-aligned shortcut keycaps (each holds `mod`, `ctrl` or `alt`), instant filtering, an optional server `query`, arrow-key navigation that skips `disabled` commands, an `empty` state and pop-up `footer` hints. | Use `list` rows for records to browse; use `nav` for always-visible app navigation. |
| `toolbar` | Slim action/filter strip (`start`/`center`/`end` items: buttons, joined `group`s, a view switch, filter menus, `overflow`), or with `style: "status"` a quiet bottom strip of live values with tone dots. | Use a `section` title for headings and `screen.footer` for submit bars; never box a toolbar inside a `card`. |
| `section` (`frame: "window"` / `"phone"`) | A laptop window (title bar, three dots, the `header` as its title) or a phone (bezel, notch, 340 × 680 screen that scrolls inside) holding any blocks, to show a product's real screens; two side by side in a `columns` section, stacked at phone widths (`first` leads), `anchor: "end"` opens a chat at its latest message. | Use `section` with `frame: "inset"` for an ordinary panel; never draw a device frame with app CSS. |
| `tokens` | Recipient/tag `To:` bar with removable picked tokens and keyboard-filterable pick list (`⌘1`–`⌘9`). | Use `picker` (`multi: true`) inside standard forms when not building an addressing bar. |
| `filter` | Structured facet Filter Bar (`fields`, `active`, `presets`, `search`, `target`, `name`, `action`) for filtering a `table` or `list` locally or via a server action. | Use `search` field for single free-text filtering without typed facet chips; `table` columns with `facet: true` automatically render a facet bar without a separate `filter` block. |
| `steps` (`style: "ticks"`) | Compact strip of toned status ticks (`items`): 30-day uptime bar, CI run history (`tap` per tick), or inline stage strip (`compact: true`), with `title`, `summary`, and `from`/`to` range labels. | Use plain `steps` for a named stepper with a current step; use `chart` for numeric series over time. |
| `steps` (`style: "play"`) | Scripted demo of real screens named by `title`: chips pick one of its `stories`, each step shows and hides blocks by id anywhere on the screen (a device's too) and the blocks it adds rise in; `captions` jump to their step, the current one lit; it plays once on screen (`repeat` goes round again), any tap stops it, a tap on its `blocks` steps on. Reduce Motion and no script show the first story's last step. | Use plain `steps` for a stepper the user works through; use `pages` for slides the user swipes. |
| `nav` (`variant: "trail"`) | Inline breadcrumb of levels (`items` with `label`, `icon`, `tap`, `groups: []`) to the current page; middle levels fold into a `…` menu past `max_visible`, and a phone shows a back link. | Use `screen.trail` for the shell's own trail; use `nav` (`variant: "bar"`) for a row of sibling links. |
| `pagination` | Server- or state-driven pager (`page` of `pages`, or `total` at `per_page`) with prev/next, a seven-slot window, and optional `sizes` picker, sending `action`, writing `name`, or filling `tap`. | Use `list.more` for load-more or infinite scroll; use `table`'s own client-side paging for rows it already holds. |
| `hover_card` | Lightweight preview of a referenced entity (PR, issue, user, lane, invoice) anchored to a `trigger`: opens after 300 ms hover or on keyboard focus, closes 150 ms after the pointer leaves or on `Esc`; a bottom sheet on touch (a trailing 44 px preview button when the trigger navigates). | Keep it to a header, a few `blocks` and at most 2 `actions`; use `modal` for heavier flows and `label.popover` for a list of plain lines. |

---

## Field types

| field | use when | key options / alternative |
|---|---|---|
| `text` | Single-line text, multiline notes (`lines`), OTP/PIN digit boxes (`code`), grouped currency (`currency`), or copyable locked values (`enabled: false`). | Set `keyboard` for email/number/url; use `secret` for passwords/tokens. |
| `toggle` | Boolean on/off preference or checkbox (`as: "check"`). | Use `picker` (`as: "segmented"`) when the choice is not a clear boolean. |
| `picker` | Select from discrete options: dropdown, `as: "segmented"` (<= 4 options), `search: true` (typeahead), `multi: true` (chips), `create: true`, `query` (remote search), `clear: true`. | Replaces >10-option `choice` chip walls and >12-item sidebar collections. |
| `secret` | Password or API key inside a `form`/`config`; empty submission leaves existing value untouched, `set: true` + `reveal: true` shows masked reveal/copy. | Use standalone `secret` block when no other form fields exist. |
| `search` | Live search box that filters a local `list`/`table` by `id` (`filters`) or submits query text in a `live` form. | Use `picker` with `search: true` when selecting from a finite option list. |
| `upload` | File or photo upload (`accept`: `image`/`pdf`/`sheet`, `style`: `files`/`photo`) routed through the app's file handler as bytes. | Use `scan` for camera-corrected multi-page A4 PDFs; use `import` for spreadsheet column mapping. |
| `scan` | Capture paper pages via camera/photos, corner-corrected to A4 and sent as one PDF id (`max` page cap). | Use `upload` for arbitrary digital files. |
| `slider` | Bounded numeric selection (`min`, `max`, `step`, `unit`) with live thumb readout. | Use `text` (`keyboard: "number"`) when exact arbitrary numbers matter more than range feel. |
| `tick` | Optional line item with checkbox, title, `sub` text, and trailing amount (sends amount when ticked, `false` otherwise). | Use `toggle` when there is no associated amount. |
| `date` | Calendar day (`YYYY-MM-DD`, with `min`, `max`, `today`) or date interval (`range: true` -> `YYYY-MM-DD/YYYY-MM-DD`, a two-month popover on wide screens, one month on phones), with optional `presets` (`today`, `yesterday`, `last-7-days`, `last-30-days`, `this-month`, `last-month`, `this-quarter`, or `{label, value}`) resolved against `locale.today`. | Respects the screen's `locale` and `era` automatically; never format dates manually in `text`. |
| `time` | Time of day (`HH:MM`, 24-hour, with optional `min`, `max`, and `step` in minutes), drawn with the platform's native time picker. | Use `time` instead of free-text `text` for work windows or schedules; use `date` for calendar days. |
| `colour` | Pick one of the theme's twelve semantic `SeriesHue` swatches (or a restricted `palette` subset). | Never ask users for raw hex strings when tagging series/lanes. |
| `number` | Exact number in a connected `−` / input / `+` stepper (`min`, `max`, `step`, `precision`, `prefix`, `suffix`), arrow keys step it (Shift for 10×) and it clamps on blur; `disabled`, `read_only`, `required`. | Use `slider` when the feel of a range matters more than the exact value; never a `text` with `keyboard: "number"` for counts, limits or caps. |
| `cascader` | One choice in a tree of levels (`options` with nested `children`), drawn as one column a level on desktop and a drill-down list on phones; sends the picked path as a list; `change_on_select` allows a branch, `search` filters paths. | Use `picker` for a flat list or groups; use `cascader` when the choice needs its parents (fleet → repo → branch). |
| `signature` | Finger/pen/mouse signature pad (or typed script name unless `typed: false`), sent as a transparent PNG via the file handler. | Use `text` for plain typed acknowledgment names. |

---

## Theme axes

| axis | values | what it controls & when to pick |
|---|---|---|
| `type` | `default`, `mono`, `serif`, `inter` | Base font family across labels (`default` system UI, `inter` crisp UI sans, `mono` operator/terminal feel, `serif` editorial). |
| `figures` | `default`, `tabular` | Sets `font-variant-numeric: tabular-nums` on `stat`, `table`, `lines`, and `chart`; pick `tabular` for dashboards, finance, and ops. |
| `page` | `dots`, `plain` | Page canvas backdrop behind blocks: subtle dot grid (`dots`) or clean solid `--bg` (`plain`). |
| `current` | `bar`, `fill` | Active sidebar row, tab, and chip highlight: crisp accent indicator (`bar`) or soft neutral fill (`fill`). |
| `frames` | `line`, `fill` | Surface separation: 1 px borders around surfaces (`line`) vs borderless elevated fills with hairlined list dividers (`fill`). |
| `corners` | `one`, `nested` | Corner radius system: one shared radius everywhere (`one`) vs concentric nested radii (`--radius` cards, 2/3 rows/buttons, pill chips/tabs). |
| `sizes` | `fit`, `readable` | Typography and hit-target scale: renderer defaults (`fit`) vs dense desktop (`14px`/`36px`) with 44 px phone targets (`readable`). |
| `surface` | `glass`, `dashed`, `solid` | Card/panel surface treatment: translucent rimmed glass (`glass`), dashed outline (`dashed`), or opaque elevated solid (`solid`). |
| `fills` | `tint`, `outline`, `solid` | How tinted badges, tones, and status pills fill: soft tinted wash (`tint`), 1 px hairline border (`outline`), or solid fill (`solid`). |
| `buttons` | `plain`, `filled`, `pill` | Button chrome: plain renderer buttons (`plain`), solid primary + ghost secondary (`filled`), or capsule pills (`pill`). |
| `marks` | `symbols`, `text` | Status/check marks rendered as geometric icons (`symbols`) or short text tokens (`text`). |
| `sections` | `title`, `quiet` | Section heading prominence: standard display title (`title`) vs subtle metadata-scale label (`quiet`). |

---

## Retired aliases

Never write these legacy names in new screens (`lint/old-kind`):

| retired | write instead |
|---|---|
| `sheet` | `modal` |
| `chips` | `choice` with `name` |
| `boxplot` | `chart` with `chart: "box"` |
| `heat` | `chart` with `chart: "heat"` |
| `plot` | `chart` with `chart: "plot"` |
| `prose` | `text` with `parts` |
| `sidebar` | `nav` |
