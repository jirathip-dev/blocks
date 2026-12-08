# terminal: how the callers read (#499)

Sketches, written before the code. Names are the ones in `shapes.md`. `svc.input`, `keys` and `resize` stand
for the terminal service's `terminal.input`, `terminal.keys` and `terminal.resize`; `paste` and `read_history`
for the calls `shed.md` maps them to; `run`, `term_key`, `rows_of` and `paint_of` are the adapter's few lines.

## 1. An app builds the screen

```rust
fn screen(t: &Shell) -> Screen {
    let mut term = Terminal::blank(&t.label, 80, 24).id("term");
    if t.owner {
        term = term.input("type");
    }
    Screen::new().id(format!("terminal/{}", t.name)).title(&t.label).blocks(vec![Block::Terminal(Box::new(term))])
}
```

The terminal is alone on its screen, so a `put` costs the terminal and no more. Tabs, a picker and a close
button are the app's own blocks on the screens around it. An agent's terminal is the same value with no `input`.

## 2. Each update from the source is one `Paint`

```rust
fn on_update(state: &mut State, u: ScreenUpdate) -> Result<(), String> {
    let [row, col] = u.cursor;
    let paint = Paint {
        id: "term".into(),
        size: u.full.then(|| TermSize { cols: u.cols, rows: u.rows }),
        rows: u.lines.into_iter().map(|l| PaintRow { at: l.row, runs: l.runs.into_iter().map(run).collect() }).collect(),
        cursor: Some(TermCursor { row, col, ..TermCursor::default() }),
        ..Paint::default()
    };
    state.term.paint(&paint)
}

fn on_tick(state: &State, shelf: &mut Shelf<Key>) -> Result<Option<Arc<str>>, Broken> {
    Ok(match shelf.put(&state.key, &state.wire, &state.screen())? {
        Put::Changed(delta) => Some(delta.frame),
        Put::Same | Put::First => None,
    })
}
```

`run` copies a terminal-service run field for field: the names and the colour form are the same. The app writes
no op: `diff` writes the `paint` of `shapes.md` part 2. The terminal service sends at most 20 updates a second, so
`on_tick` runs as often at most.

## 3. The action comes back

```rust
fn on_action(state: &mut State, svc: &Service, a: &Action) -> Result<Answer, Refused> {
    match a.action.as_str() {
        "type" => {
            for e in a.read::<Vec<TermEvent>>("events")? {
                match e {
                    TermEvent::Text { text } => svc.input(&state.name, &text)?,
                    TermEvent::Key(k) => svc.keys(&state.name, &[term_key(&k)?])?,
                    TermEvent::Paste { text } => svc.paste(&state.name, &text)?,
                    TermEvent::Resize { cols, rows } => svc.resize(&state.name, cols, rows)?,
                    TermEvent::Focus | TermEvent::Blur => {}
                }
            }
            Ok(Answer::default())
        }
        "earlier" => earlier(state, svc, a.read("cursor")?),
        _ => Err(Refused::unknown()),
    }
}
```

The app checks who may type, as it does today: an action on a terminal it served with no `input` is refused.
The answer carries no ops: the screen changes when the terminal service's next update arrives.

## 4. Earlier lines

```rust
fn earlier(state: &mut State, svc: &Service, cursor: String) -> Result<Answer, Refused> {
    let page = svc.read_history(&state.name, &cursor, 500)?;
    let mut rows = rows_of(&page.text);
    rows.extend(state.term.history.take().unwrap_or_default());
    state.term.history = Some(rows);
    state.term.earlier = page.more.then(|| Page { action: "earlier".into(), cursor: page.cursor });
    Ok(Answer::default())
}
```

The next `put` sends it as a `merge` of `history` and `earlier`. From then on the adapter fills each `Paint`'s
`scrolled` with the rows that left the top and its `drop` with what passes its cap, so `history` stays joined
to the screen. With no `history` held it sends neither.

## 5. An egui app with the source in its own process

```rust
fn on_update(&mut self, u: ScreenUpdate) {
    let op = Op::Paint(paint_of(u));
    if apply(&mut self.screen, std::slice::from_ref(&op)).is_ok() {
        self.stage.set(Some(&self.screen));
    }
}

fn update(&mut self, ctx: &egui::Context, _: &mut eframe::Frame) {
    egui::CentralPanel::default().show(ctx, |ui| {
        for e in self.stage.show(ui, &self.kit, self.unix_now()) {
            if let Event::Act(a) = e {
                self.on_action(&a);
            }
        }
    });
}
```

No `Shelf`, no `diff`: the app writes the op. `on_action` is part 3's. `Kit` needs nothing registered: the
terminal is a core kind.

## 6. A stage test

One script for every harness, on the `terminal` sample at 390:

```json
[
  { "clock": { "ms": 300 } },
  { "type": { "id": "term", "text": "ls" } },
  { "key": { "id": "term", "key": "enter" } },
  { "key": { "id": "term", "key": "c", "ctrl": true } },
  { "key": { "id": "term", "key": "up", "shift": true } },
  { "paste": { "id": "term", "text": "echo one\necho two" } },
  { "key": { "id": "term", "key": "esc", "via": "row" } },
  { "key": { "id": "term", "key": "ctrl", "via": "row" } },
  { "type": { "id": "term", "text": "d" } },
  { "frame": { "k": "s", "from": 1, "rev": 2, "ops": [{ "op": "paint", "id": "term",
      "rows": [{ "at": 2, "runs": [{ "text": "Cargo.toml", "fg": 2 }] }], "cursor": { "row": 3, "col": 0 } }] } },
  { "shot": { "name": "typed" } },
  { "refuse": { "toast": "The shell is gone." } },
  { "type": { "id": "term", "text": "x" } },
  { "type": { "id": "term", "text": "y" } }
]
```

The report's `sent`, one action's `events` per line, each with `block: "term"` and `action: "type"`:

```json
[
  { "on": "resize", "cols": 45, "rows": 30 },
  { "on": "focus" }, { "on": "resize", "cols": 45, "rows": 30 }, { "on": "text", "text": "ls" },
  { "on": "key", "key": "enter" },
  { "on": "key", "key": "c", "ctrl": true },
  { "on": "key", "key": "up", "shift": true },
  { "on": "paste", "text": "echo one\necho two" },
  { "on": "key", "key": "esc" },
  { "on": "key", "key": "d", "ctrl": true },
  { "on": "text", "text": "x" },
  { "on": "text", "text": "y" }
]
```

45 by 30 stands for that harness's own fit: the test works it out with `fit` from the box and the cell it drew.
The first line is the first draw's size, 300 ms after it. The second has a `resize` again because focus came
and the grid is still 60 wide. The `x` is refused, and the `y` after it goes out: the terminal is not stuck.
What waits behind a send that fails is dropped: that is `fixtures/terminal/outbox.json`, since a script's
steps run one after another. A harness with no keys row (egui, and any at 1,440) lists the two `via: "row"`
steps in `dropped` and sends `d` as text.

On `terminal-watch` the same script sends nothing, and a `scroll` step to its top sends the `earlier` action
with its cursor once.

The crate's own tests are the cases of `fixtures/terminal/`: each language reads a case's terminal and op (or a
rule's input) and must give the case's result, or refuse where the case says so.

## 7. A view's author

What every view does, in the HTML renderer's words:

```ts
export const terminal: Renderer = (b, c) => {
  const root = h("div", "term");
  const out = outbox((events) => c.act({ action: b.input, block: b.id, values: { events } }));
  for (const [i, row] of b.rows.entries()) root.append(drawRow(row, i));
  placeCursor(root, b.cursor);
  if (b.input) onKey(root, (press) => out.push(typed(press)));
  if (b.input) onBox(root, (box) => out.push(resized(fit(box.width, box.height, box.cellW, box.cellH))));
  return root;
};

export const sync: Sync = (el, b) => {
  for (const [i, row] of b.rows.entries()) if (!same(el, i, row)) replaceRow(el, i, drawRow(row, i));
  placeCursor(el, b.cursor);
  return true;
};
```

`typed`, `fit`, `batch` (inside `outbox`), `colour` and `column` (inside `drawRow`) are the shared rules. The
view owns elements, focus and scrolling, and nothing else.
