# Usage: how the callers read

Sketches, not final code. Part 1 is an app; parts 2 to 5 are the kind files of each renderer; 6 and 7 are the proof.

## 1. An app builds a screen: nothing new

```rust
let account = Act {
    label: "Account".into(),
    menu: Some(vec![
        Act { label: "Settings".into(), tap: Some(Tap { open: Some("/screens/settings".into()), ..Tap::default() }), ..Act::default() },
        Act { label: "Install app".into(), action: Some("install".into()), ..Act::default() },
        Act { label: "Sign out".into(), action: Some("sign-out".into()), tone: Some(Tone::Bad), confirm: Some(sure), ..Act::default() },
    ]),
    ..Act::default()
};
let brakes = Row::new("Brakes").id("brakes").menu(vec![up, down]);
let pack = Card::new().id("pack").title("Inspection pack").menu(vec![rename, duplicate, archive, delete]);
let say = Composer::new("say").id("say").acts(model_sends_pick).chips(vec![model, effort]);
Screen::new().id("menus").title("Packs").actions(vec![account]).blocks(vec![pack, say])
```

The rule above "Sign out" and the check mark on the chip's current option are drawn for it. `blocks check` refuses an
entry that has a `menu` of its own.

## 2. The HTML renderer

A kind file turns what it has into entries and hands them to the part. It writes no popover and no key handling.

```ts
import { entries, menu, options } from "../menu.ts";

for (const a of b.actions ?? []) head.append(...(a.menu ? menu({ name: a.label, label: a.label, icon: a.icon }, entries(a.menu, null, c), c) : [button(a)]));
```

```ts
const more = b.menu?.length ? menu({ name: "menu", label: "⋯", said: `${words.more} ${b.title}` }, entries(b.menu, b.id, c), c) : [];
```

```ts
for (const ch of b.chips ?? []) {
  const cur = String(d.picks[ch.name] ?? ch.cur ?? "");
  picks.append(...menu({ name: ch.name, label: cur ? `${ch.name} ${cur}` : ch.name }, options(ch.all, cur, (v, from) => pick(ch.name, v, from)), c));
}
```

`entries(acts, block, c)` gives each act its `pick`: `c.tap(a.tap)` or `c.act({ action, block, values, confirm })`, as
the flat buttons call them today.

## 3. React

The same three lines with the adapter's part, which draws the same markup and wires it once it is on the page:

```ts
import { entries, menu, options } from "../menu.ts";

const acts = (b.actions ?? []).map((a) => (a.menu ? menu({ name: a.label, label: a.label, icon: a.icon }, entries(a.menu, null, cx)) : act(a, "b-screen__actions", cx)));
```

## 4. The static page

```rust
let label = shown(a.get("label"));
match a.get("menu").and_then(Value::as_array) {
    Some(list) => menu::acts(w, &label, &label, list),
    None => button(w, a),
}
```

A chip is the same popover around a radio group bound to the composer's form, so its value still rides the send with
no script.

## 5. egui

```rust
use crate::menu;

for a in acts {
    match &a.menu {
        Some(list) => menu::acts(ui, cx, &a.label, &a.label, list),
        None => button(ui, cx, a),
    }
}
```

```rust
if let Some(list) = b.menu.as_deref().filter(|l| !l.is_empty()) {
    menu::acts(ui, cx, "menu", menu::MORE, list);
}
```

```rust
for ch in b.chips.iter().flatten() {
    let cur = ch.cur.as_deref();
    if let Some(value) = menu::options(ui, cx, &ch.name, &menu::chip(&ch.name, cur), &ch.all, cur) {
        picked(cx, b, &ch.name, value);
    }
}
```

`menu::acts` runs the picked act itself through `act::tap` and `act::send`. `menu::options` gives back the picked
option, and the composer decides what it sends (decision 10).

## 6. SwiftUI

```swift
MenuButton(name: item.label, acts: menu) { icon }
```

```swift
content.modifier(BlockActs(menu: block.menu ?? [], swipe: block.swipe ?? []))
MenuButton(name: "menu", acts: block.menu ?? []) { More(title: block.title) }
```

```swift
MenuButton(name: chip.name, options: chip.all, checked: cur) { value in pick(chip.name, value) } label: { ChipLabel(chip.name, cur) }
```

`MenuItems(acts:run:)` keeps its public shape and gains the rule, the icon and the disabled state, so an app's own
blocks get them too.

## 7. The scripts

One fixture, `fixtures/blocks/screen-menus.json`, and three scripts in `fixtures/menu/`, played by `blocks-shot` (once
per adapter), `blocks-desk` and `blocks-snap`:

```json
[
  { "tap": { "id": "menus", "menu": "Account" } },
  { "tap": { "id": "menus", "menu": "Account", "entry": "Install app" } },
  { "tap": { "id": "brakes", "menu": "menu" } },
  { "tap": { "id": "brakes", "menu": "menu", "entry": "Move down" } },
  { "tap": { "id": "pack", "menu": "menu" } },
  { "tap": { "id": "pack", "menu": "menu", "entry": "Archive" } },
  { "tap": { "id": "say", "menu": "model" } },
  { "tap": { "id": "say", "menu": "model", "entry": "fable" } },
  { "tap": { "id": "say", "menu": "model" } },
  { "tap": { "id": "say", "menu": "model", "entry": "sonnet" } }
]
```

That is `pick.steps.json`. Every harness must report the same three actions, in `fixtures/menu/pick.sent.json`, and
one dropped tap:

```json
[
  { "action": "install" },
  { "block": "brakes", "action": "down" },
  { "block": "say", "action": "pick", "values": { "model": "sonnet" } }
]
```

"Archive" is off, so its tap is dropped and its menu stays open; "fable" is the checked option, so nothing is sent.

`keys.steps.json` (web and egui) opens a menu, presses ArrowDown and Enter and expects `down`; types `s` and Enter on
the model chip and expects `pick`; then opens one, presses Escape, opens it again and taps the `hint` text outside. Its
last shot's tree must equal the closed one, and focus must be on the button after Escape.

## 8. The tests

| Harness | Runs | Fails when |
|---|---|---|
| `blocks-shot`, `html` and `react` | all three scripts, 390 and 1440, light and dark, `--check` | a shot overflows, overlaps wrongly or has an unnamed button; `sent` differs; the React markup differs from the HTML |
| the static page | `site.test` on the fixture, and one WebKit run that opens a menu with scripts off | a menu button has no popover to open |
| `blocks-desk` | all three scripts at 390 and 1440 | `sent` differs; a tap or key is dropped; the open shot's popup leaves the screen |
| `blocks-snap` | `pick.steps.json`; closed shots at 390 and 1440 | `sent` differs; a button has no role or name |
| `crates/blocks/tests/guard.rs` | the `menu-nested` fixtures | the bad one passes or the fixed one fails |
