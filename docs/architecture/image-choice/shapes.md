# image choice: the shapes (#471)

## The two fields

Both optional, both in `crates/blocks/src/kind/`. `Choice::new(action, options)` does not change.

```rust
wire! {
    /// One answer of a choice; `src` is its picture.
    pub struct ChoiceOption {
        value: String,
        label: String,
        src: Option<String>,
        values: Option<Fields>,
        confirm: Option<Confirm>,
    }
}

kind! {
    /// A question with options, as buttons or as a grid of pictures, one of them selected; a free answer and a default.
    pub struct Choice {
        id: Option<String>,
        action: String,
        question: Option<String>,
        recommended: Option<String>,
        selected: Option<String>,
        options: Vec<ChoiceOption>,
        other: Option<Other>,
        default: Option<ChoiceDefault>,
        values: Option<Fields>,
    }
}

impl Choice {
    /// Whether it is drawn as tiles: an option carries a picture.
    #[must_use]
    pub fn tiled(&self) -> bool {
        self.options.iter().any(|o| o.src.is_some())
    }
}
```

`just gen` writes the rest: the schema, `Choice` and `ChoiceOption` in TS and Swift, the TS builder, the catalog
card, the skill's `kinds/choice.md`. TS and Swift read the tiles rule off the generated types in one expression
(`b.options.some((o) => o.src != null)`); the static page reads it off the JSON the same way.

| Field | Means | Left out |
|---|---|---|
| `options[].src` | the option's picture: a link as `Built::check` allows one (`http`, `https` or relative) | the option has no picture |
| `selected` | the `value` of the option that is the current answer | no option is marked, and none says pressed or not |

Two rules, total over every input:

| Input | Drawn |
|---|---|
| no option has a `src` | buttons, as today |
| at least one has | tiles; an option with no `src`, or whose picture cannot be drawn, is a tile with an empty picture box over its label |
| `selected` equals an option's `value` | that option is marked and says pressed; every other says not pressed |
| `selected` equals none | no option is marked; every one says not pressed; no fault |

## The JSON, and what a tap sends

```json
{
  "type": "choice",
  "id": "icon",
  "action": "set-icon",
  "question": "App icon",
  "selected": "dark",
  "options": [
    { "value": "default", "label": "Default", "src": "/media/icon-default.png" },
    { "value": "dark", "label": "Dark", "src": "/media/icon-dark.png" },
    { "value": "sunset", "label": "Sunset", "src": "/media/icon-sunset.png" }
  ]
}
```

A tap on Sunset sends what a choice sends today, the block's `values`, then the option's, then `choice`:

```json
{ "screen": "settings", "block": "icon", "action": "set-icon", "values": { "choice": "sunset" } }
```

The app's next screen carries `"selected": "sunset"`; `diff` sends it as
`{"op": "merge", "id": "icon", "fields": {"selected": "sunset"}}`. No new op.

## The markup the three HTML writers share

What this issue adds to a choice's markup: `tiles` on the root, the picture inside each `pick` button, and on a
choice with `selected` the pressed state, `on as-tint` and the picked label's finish.

```html
<div class="choice as-surface tiles b b-choice" data-block="choice" data-id="icon" role="group" aria-label="App icon">
  <button class="pick" aria-pressed="false" data-action="set-icon">
    <img src="/media/icon-default.png" alt="" aria-hidden="true" loading="lazy"><span>Default</span>
  </button>
  <button class="pick on as-tint" aria-pressed="true" data-action="set-icon">
    <img src="/media/icon-dark.png" alt="" aria-hidden="true" loading="lazy"><span class="as-picked-label">Dark</span>
  </button>
</div>
```

`tint` and `picked-label` are finishes that exist; a selected chip and a picked diagram node wear them today. No new
finish, no new style part: a look styles the selected tile through them. The grid, the tile's size and the
picture's box are `web/src/css/kind/choice.css`, from the tokens.

## Roles and names

| Element | Role | Name | State |
|---|---|---|---|
| the block | `group`, as today | its `question`, else its `id`, as today | |
| an option, button or tile | `button` | its `label` | pressed or not, only when the choice has `selected`: `aria-pressed` in HTML, the selected trait in SwiftUI, a selectable button in egui |
| a tile's picture | none: it is decoration (`alt=""` and `aria-hidden`; `Image(decorative:)` in SwiftUI) | | |

The drawn tree does not change: a choice is one node with no children, role `group`, no variant.

## The fixture

A second sample in `kind/core/choice.rs`, the JSON above, becomes these files by `just gen`:

| File | Is |
|---|---|
| `fixtures/blocks/choice-icon.json` | the sample; every harness draws it at 390 and 1440 |
| `fixtures/trees/choice-icon.json`, `trees/react/`, `trees/swift/` | the tree each renderer must draw |
| `fixtures/html/choice-icon.html` | the shared markup |
| `fixtures/stress/choice-icon-long.json`, `-empty.json`, `-many.json` | long labels under tiles, no options, 200 tiles; the `choice` row of `fixtures/stress/table.json` covers them as it is |

No harness serves a picture: `blocks-shot` answers 404 to any file and SwiftUI draws no relative `src`. So the
fixture's shots show the tiles, labels and mark with empty picture boxes, the same state a failed download leaves.
The kinds page (`site/src/kinds.rs`) gains the picker with the site's own pictures (`site/media/`): there the web
shows it with the pictures in, and the verify stage shoots that page at 1440 and 390.
