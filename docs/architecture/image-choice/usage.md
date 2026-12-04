# image choice: how the callers read (#471)

Sketches, written before the code. Names are the ones in `shapes.md`.

## 1. The app builds the picker

```rust
fn icon_picker(current: &str) -> Choice {
    let icon = |value: &str, label: &str| ChoiceOption {
        value: value.into(),
        label: label.into(),
        src: Some(format!("https://sendmeter.example/icons/{value}.png")),
        ..ChoiceOption::default()
    };
    Choice::new("set-icon", vec![icon("default", "Default"), icon("dark", "Dark"), icon("sunset", "Sunset")])
        .id("icon")
        .question("App icon")
        .selected(current)
}
```

A `src` on the options is all that makes it a grid. Without `selected` nothing is marked; without any `src` it is
the row of buttons a choice is today, and `selected` marks one of those just the same.

## 2. The app takes the tap and moves the selection

A tap on Dark arrives as the action a choice has always sent:

```json
{ "screen": "settings", "block": "icon", "action": "set-icon", "values": { "choice": "dark" } }
```

```rust
fn on_action(state: &mut State, a: &Action) -> Answer {
    match (a.action.as_str(), a.values.get("choice").and_then(Value::as_str)) {
        ("set-icon", Some(icon)) => match state.device.set_icon(icon) {
            Ok(()) => state.icon = icon.into(),
            Err(why) => return Answer { toast: Some(Toast::new(why).tone(Tone::Bad)), ..Answer::default() },
        },
        _ => {}
    }
    Answer::default()
}

fn on_change(state: &State, shelf: &mut Shelf<Key>) -> Result<Option<Arc<str>>, Broken> {
    Ok(match shelf.put(&state.key, "/settings", &state.screen())? {
        Put::Changed(delta) => Some(delta.frame),
        Put::Same | Put::First => None,
    })
}
```

The app writes no op: it builds the screen again with `icon_picker(&state.icon)` and `diff` sends one `merge` of
`{"selected": "dark"}` on block `icon`. A pick the device refuses changes nothing on the screen: the toast says why.
A tap on the option already selected sends the same action, so the handler is safe to run twice.

## 3. A TS app builds the same

`choice` is the generated builder in `web/src/gen/builders.ts`:

```ts
const picker = choice({
  id: "icon",
  action: "set-icon",
  question: "App icon",
  selected: current,
  options: icons.map((i) => ({ value: i.id, label: i.name, src: i.preview })),
});
```

## 4. A client changes nothing

`BlocksView` in SwiftUI, `mount` on the web, `<Blocks>` in React and the desktop's `Stage` draw the tiles and send
the action through the `act` each already has. No new handler, registration or setting.

An older client that does not know `src` or `selected` draws the options as buttons by their labels and sends the
same action.

## 5. The test, the same script in every harness

On `fixtures/blocks/choice-icon.json`, whose `selected` is its second option, `dark`. A scripted tap on a block
presses its first control, here the first tile, `default`:

```json
[
  { "shot": { "name": "dark" } },
  { "tap": { "id": "icon" } },
  { "answer": { "ops": [{ "op": "merge", "id": "icon", "fields": { "selected": "default" } }] } },
  { "shot": { "name": "default" } }
]
```

Each harness asserts: the action out is `set-icon` with `values.choice` the tapped option's `value`; before the
answer the mark has not moved; after it exactly one option is pressed, the one named. `blocks-shot --check` and
`blocks-snap --check` find a role and a name on every tile at 390 and 1440, and no picture without `alt` or
`aria-hidden`.
