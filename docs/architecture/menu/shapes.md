# Shapes

## The wire: unchanged

`Act`, `Row.menu`, `Row.button`, `Card.menu`, `Screen.actions` and `ComposerChip` stay as they are in
`crates/blocks/src/kind/`. No field, kind or op is added. The schema changes only by the script steps below.

## An entry, as drawn

| Part | From an act | From a chip's option | Drawn |
|---|---|---|---|
| label | `label` | the option's string | one line; wraps past the menu's widest |
| icon | `icon` | none | before the label, where the renderer has art for the name (`theme.figure`, `Art`, the symbol map); the column is kept only when an entry of the menu has one |
| destructive | `tone` is `bad` | never | the label in the scheme's red; any other tone draws plain |
| rule above | it is the first `bad` entry and a plain one comes before it | never | a 1 px line in the edge colour, a `separator` to a screen reader |
| check mark | none | it equals the chip's shown option | `✓` before the label; every option keeps the column |
| off | its `enabled` is false in the screen's state (`view.acts`), or its action is in flight | never | dimmed, skipped by the keys, cannot be chosen |
| what a pick does | its `tap`, else its `action` with `values` and `confirm` | the composer's pick (ADR decision 10) | |

## The part's input, per renderer

TypeScript, in `web/src/render/menu.ts`; the React part takes the same two types:

```ts
export type Named = { name: string; label: string; icon?: string | null; said?: string };
export type Entry = { label: string; icon?: string | null; bad?: boolean; checked?: boolean; off?: boolean; action?: string; url?: string; pick: (from: HTMLElement) => void };

export function entries(acts: Act[], block: string | null | undefined, c: Ctx): Entry[];
export function options(all: string[], cur: string, pick: (value: string, from: HTMLElement) => void): Entry[];
export function menu(n: Named, list: Entry[], c: Ctx): HTMLElement[];
```

`name` is the menu's name in a script, `label` what the button shows, `said` its accessible name when the label is a
glyph. `checked` is absent on an act and present, true or false, on every option. `menu` gives back the button and
its popover, in that order, or nothing for an empty list.

The behaviour, in `web/src/menu.ts`, knows elements only: no block, no `Ctx`:

```ts
/// Brings a drawn menu to life once it is on the page: focus on open and close, the keys, type-ahead, closing on a pick; returns what stops it.
export function wired(button: HTMLButtonElement, popover: HTMLElement): () => void;
```

Rust, in `crates/blocks-desktop/src/menu.rs`:

```rust
pub(crate) const MORE: &str = "⋯";

/// The button `label` and, while it is open, its popup of `list`; a picked act runs through `act`.
pub(crate) fn acts(ui: &mut Ui, cx: &mut Cx<'_>, name: &str, label: &str, list: &[Act]);

/// The button `label` and its popup of `all` with `cur` checked; the option picked in this pass, if any.
pub(crate) fn options<'a>(ui: &mut Ui, cx: &mut Cx<'_>, name: &str, label: &str, all: &'a [String], cur: Option<&str>) -> Option<&'a str>;
```

Swift, in `swift/Sources/BlocksUI/Part/MenuButton.swift`:

```swift
internal struct MenuButton<Label: View>: View {
    internal init(name: String, acts: [Act], @ViewBuilder label: () -> Label)
    internal init(name: String, options: [String], checked: String?, pick: @escaping (String) -> Void, @ViewBuilder label: () -> Label)
}
```

## The web's markup

The HTML renderer, React and the static page write this, each with its own code:

```html
<button type="button" class="mnb" popovertarget="m-menus-pack-menu" aria-haspopup="menu" data-menu="menu" aria-label="More Inspection pack"><span>⋯</span></button>
<div class="mnu as-surface" id="m-menus-pack-menu" popover role="menu" aria-label="More Inspection pack">
  <button type="button" class="mni" role="menuitem" data-action="rename" data-act="rename"><span>Rename</span></button>
  <button type="button" class="mni" role="menuitem" data-action="duplicate" data-act="duplicate"><span>Duplicate</span></button>
  <button type="button" class="mni" role="menuitem" data-action="archive" data-act="archive" disabled><span>Archive</span></button>
  <hr>
  <button type="button" class="mni bad" role="menuitem" data-action="delete" data-act="delete"><span>Delete</span></button>
</div>
```

- A chip's options are `role="menuitemradio"` with `aria-checked`. On the static page they are radio inputs named
  after the chip and bound to the composer's form.
- An entry whose tap is a link is an `<a role="menuitem">`, with no `data-action`, as a link has none anywhere.
- The popover's `id` is made from the screen's id, the block's id and the menu's name. It is private.
- `mnb`, `mnu`, `mni` and `data-menu` are private. The popover wears the `surface` finish and each entry the `button`
  finish, so a look dresses a menu as it dresses a card and a button. No public hook is added.
- `aria-expanded` on the button is kept in step by `wired` (WebKit does not write it: `measured.md`).
- The word "More" joins the generated words, in English and Thai.

## The script steps

In `crates/blocks/src/tree.rs`; `just gen` carries them to the schema, TS and Swift:

```rust
/// The block a tap or a scroll goes to; with `menu`, that block's menu button of this name; with `entry` too, the entry of this label in that menu.
pub struct On {
    pub id: String,
    pub menu: Option<String>,
    pub entry: Option<String>,
}

/// A key pressed on whatever has focus: `ArrowDown`, `ArrowUp`, `Home`, `End`, `Enter`, `Escape`, `Tab` or one character.
pub struct Pressing {
    pub key: String,
}

pub enum Step {
    Tap(On),
    Key(Pressing),
    // the steps there today
}
```

- A menu's name is `menu` for a row's or card's own, the act's label for an act with a menu, the chip's name for a chip.
- A tap on a menu button toggles it. A tap on an entry of a closed menu, or on an entry that is off, is dropped and
  reported, as a tap on a dead block is today.
- `blocks-snap` cannot open the system's menu: there a tap on a button changes nothing it can draw, a tap on an entry
  runs that entry, and a `key` step is dropped.

## The fixture

`fixtures/blocks/screen-menus.json`, written from a new sample in `kind/core/screen.rs`, as `screen-hub` is:

```json
{
  "type": "screen", "id": "menus", "title": "Packs", "state": { "archivable": false },
  "actions": [
    { "label": "Account", "icon": "more", "menu": [
      { "label": "Settings", "tap": { "open": "/screens/settings" } },
      { "label": "Install app", "action": "install" },
      { "label": "Sign out", "action": "sign-out", "tone": "bad", "confirm": { "title": "Sign out?", "destructive": true } } ] },
    { "label": "New pack", "action": "new" } ],
  "blocks": [
    { "type": "card", "id": "pack", "title": "Inspection pack",
      "menu": [
        { "label": "Rename", "action": "rename" },
        { "label": "Duplicate", "action": "duplicate" },
        { "label": "Archive", "action": "archive", "enabled": { "get": "archivable" } },
        { "label": "Delete", "action": "delete", "tone": "bad", "confirm": { "title": "Delete this pack?", "destructive": true } } ],
      "blocks": [ { "type": "list", "id": "modules", "rows": [
        { "type": "row", "id": "brakes", "title": "Brakes",
          "button": { "label": "Remove", "action": "drop", "tone": "bad", "confirm": { "title": "Remove Brakes?", "destructive": true } },
          "menu": [ { "label": "Move up", "action": "up" }, { "label": "Move down", "action": "down" } ] },
        { "type": "row", "id": "lights", "title": "Lights, reflectors and every lamp fitted to the trailer", "tap": { "open": "/screens/lights" },
          "menu": [ { "label": "Move up", "action": "up" }, { "label": "Move down", "action": "down" } ] } ] } ] },
    { "type": "text", "id": "hint", "markdown": "Tap outside a menu to close it." },
    { "type": "composer", "id": "say", "action": "say", "placeholder": "message the team", "acts": { "model": "pick" },
      "chips": [
        { "name": "model", "cur": "fable", "all": ["fable", "opus", "sonnet", "haiku"] },
        { "name": "effort", "cur": null, "all": ["low", "medium", "high"] },
        { "name": "project", "cur": "blocks", "all": ["blocks", "atlas", "harbour", "…eleven more, one of them 60 characters long"] } ] }
  ]
}
```

It covers: a header menu beside a plain action; a rule before a destructive entry; an entry that is off; a row with a
button and a menu, and a row that is a link with a menu; a chip with a current option, one with none, and one long
enough to scroll with a label long enough to wrap; a menu at the screen's top edge and one at its bottom.

## The shots

`fixtures/menu/open.steps.json` takes six, at 390 × 844 and 1440 × 900, light and dark:

| Shot | Open |
|---|---|
| `closed` | nothing |
| `account` | the header's Account menu: lined up on the trailing edge, a rule above "Sign out" |
| `card` | the card's `⋯`: "Archive" dimmed, a rule above "Delete" |
| `row` | the `⋯` of "Brakes", beside its Remove button |
| `model` | the model chip: opens above the composer, `✓` on "fable" |
| `project` | the project chip: 60 % of the screen tall, scrolled to its checked option |

Each open step also proves one menu at a time: the menu before it is gone from its shot.
