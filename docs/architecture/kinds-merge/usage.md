# kinds merge: how the callers read (#682)

Written first. Each pair shows an app's code or JSON at 2.x, then at 3.0. An app that changes nothing still
draws at 3.x: the old spelling is read, drawn as the new one, and `blocks check` warns once per block.

## 1. Markdown: `text` takes `prose`

```rust
// 2.x (a live chat turn)
Prose::new(Prose::read(markdown)).id(id).streaming(true)

// 3.0
Text::new().parts(Text::read(markdown)).id(id).streaming(true)
```

```json
{ "type": "prose", "id": "turn-4", "parts": [{ "part": "para", "spans": [{ "text": "Hi" }] }], "streaming": true }
{ "type": "text",  "id": "turn-4", "parts": [{ "part": "para", "spans": [{ "text": "Hi" }] }], "streaming": true }
```

- `text` with `markdown` is unchanged: every `Text` built from markdown and every `{"type":"text","markdown":…}`.
- The app still builds the next screen and puts it. `diff` still writes `append` for a text whose parts grew.
- A model writes `{"type":"text","markdown":"…"}` for short and long text alike; the model layer reads it into parts
  where it read `{"type":"prose","markdown":"…"}` before.

## 2. Charts: `chart` takes `plot`, `boxplot` and `heat`

```rust
// 2.x
Chart::new("Load", ChartKind::Line, x, series).empty(why)
Plot::new("Power", traces).window(60)
Boxplot::new("Force", "Peak force", boxes).unit("kg")
Heat::new("Load", columns, grid)

// 3.0: each is a chart; the struct says which
Chart::from(Named::new("Load", ChartKind::Line, x, series).empty(why))
Chart::from(Plot::new("Power", traces).window(60))
Chart::from(Boxplot::new("Force", "Peak force", boxes).unit("kg"))
Chart::from(Heat::new("Load", columns, grid))
```

```json
{ "type": "plot",  "title": "Power", "series": [{ "name": "W", "x": [0, 1], "y": [200, 210] }], "window": 60 }
{ "type": "chart", "chart": "plot", "title": "Power", "series": [{ "name": "W", "x": [0, 1], "y": [200, 210] }], "window": 60 }

{ "type": "heat",  "title": "Load", "columns": ["Mon"], "grid": [{ "name": "wk 1", "cells": [{ "value": 3 }] }] }
{ "type": "chart", "chart": "heat", "title": "Load", "columns": ["Mon"], "grid": [{ "name": "wk 1", "cells": [{ "value": 3 }] }] }
```

The rule for every one of the three: `type` becomes `chart`, the old name becomes the `chart` word (`plot`, `box`
for boxplot, `heat`), and no other field moves. `Plot::push` and the `points` op are unchanged.

## 3. Navigation: `nav` takes `sidebar`

```rust
// 2.x
Sidebar::new("main", groups).brand(brand).footer(footer)
Nav::new(links).brand(brand)                                        // the site's top bar

// 3.0
Nav::new("main", groups).brand(brand).footer(footer)                // a side nav is the default
Nav::new("site", vec![NavGroup { title: None, links }]).variant(NavVariant::Bar).brand(brand)
```

```json
{ "type": "sidebar", "id": "side", "label": "main", "groups": [{ "links": [{ "label": "Inbox", "href": "#inbox" }] }] }
{ "type": "nav",     "id": "side", "label": "main", "groups": [{ "links": [{ "label": "Inbox", "href": "#inbox" }] }] }

{ "type": "nav", "brand": { "label": "Blocks", "href": "/" }, "links": [{ "label": "Docs", "href": "/docs" }] }
{ "type": "nav", "variant": "bar", "label": "site", "brand": { "label": "Blocks", "href": "/" },
  "groups": [{ "links": [{ "label": "Docs", "href": "/docs" }] }] }
```

## 4. Picks: `choice` takes `chips`

```rust
// 2.x
Choice::new("answer", options).question("Merge it?").recommended("yes")
Chips::new("state", options).action("filter").selected(vec!["open".into()])
Chips::new("labels", options).multi(true).action("filter")

// 3.0: an ask has an action; a pick kept under a name has a name; it may have both
Choice::new(options).action("answer").question("Merge it?").recommended("yes")
Choice::new(options).name("state").action("filter").selected("open")
Choice::new(options).name("labels").multi(true).action("filter")
```

```json
{ "type": "chips",  "name": "state", "action": "filter", "selected": ["open"], "options": [{ "value": "open", "label": "Open" }] }
{ "type": "choice", "name": "state", "action": "filter", "selected": "open",   "options": [{ "value": "open", "label": "Open" }] }
```

What the app's handler receives:

| | 2.x | 3.0 |
|---|---|---|
| a choice with no name | `values.choice` = the option's value | the same |
| one pick under a name | web, React, desktop: `values.state` = `["open"]`; SwiftUI, the static page: `"open"` | `"open"` everywhere |
| many picks under a name | `values.labels` = a list | the same |
| a multi pick left empty | web and React send `["all"]`; the others an empty list | an empty list everywhere |

## 5. Progress bars: `steps` keeps only the stepper

```rust
// 2.x (a host load screen)
Steps::new().id("cpu-bars").title("CPU").bars(bars)

// 3.0: each bar is a row
Section::new(rows).id("cpu-bars").header("CPU")
// where each row is
Row::new("build").subtitle("8 of 10 cores").value("82 %").bar(Bar { label: "build load".into(), value: 82, tone, sub: None })
```

`steps` with `steps` and `current` is unchanged.

## 6. Pictures: nothing changes

`images` (a strip that opens a viewer) and `media` (one picture or video of a known size, with marks) stay two kinds.

## 7. What an app sees while it has not migrated

```
$ blocks check
warn  lint/old-kind  fixtures/screens/queue.json  blocks[2]  a `chips` block: write `choice` with its `name`; `chips` is gone in 4.0
warn  lint/old-kind  fixtures/screens/load.json   blocks[0]  a `steps` block with `bars`: write a row with `bar` for each; gone in 4.0
```

A warning never fails the check. The line's exact layout is `blocks check`'s own; the rule id and the fix text are fixed.

## 8. An app that serves clients of both versions

Nothing to write. The app builds 3.0 blocks; `MediaType::write` hands a client that asked for version 2 the form
before (`shapes.md`, section 7), as it does today for an answer's toast.

## 9. The migration: what any caller changes at its 3.0 bump

Each caller files its own migration issue with its own counts; this repo keeps only the checklist.

- [ ] Rust: each `Chips::new` and `Choice::new` call becomes `Choice::new` with a `name` and no `action` (section 4).
- [ ] Rust: each `Chart::new` becomes `Named::new`; each `Plot`, `Boxplot` and `Heat` is a `chart` (section 2).
- [ ] Rust: each `Prose` builder becomes `Text` with parts; each `Sidebar` becomes `Nav`, and an old `Nav::new` takes a label and
      groups (sections 1 and 3).
- [ ] Rust: each `Steps` with `bars` becomes a section of rows, each with a `bar` (section 5).
- [ ] A handler that reads a single-pick `chips` as a list reads a string (section 4).
- [ ] A renderer of the caller's own that matches on the `type` text learns `choice` with a `name`, `text` with
      parts, `nav` with `variant: bar` and `chart`'s new types, before the caller's server writes them.
- [ ] A model prompt or catalog that names `prose`, `chips`, `sidebar`, `plot`, `boxplot`, `heat` or `steps`'
      `bars` names the survivor instead.
- [ ] JSON fixtures, goldens and design screens: rewrite each old kind as its survivor, or regenerate them; until
      then `blocks check` warns (section 7).
- [ ] A Swift client moves to 3.0 with its server, or after it (section 8).
- [ ] `images` and `media`: nothing (section 6).

In this repo, every fixture under `fixtures/screens/`, `site/`, `demo/` and `examples/` moves in the slice that
merges its kind.

No caller uses `plot`, `boxplot`, `media` or the block `nav` in code today. Layout files' `nav` root and `sidebar`
component (`blocks::layout`) are a different namespace and do not change.
