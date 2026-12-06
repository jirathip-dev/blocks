# How the callers read

Sketches, not code to paste: the names inside `blocks-desktop` are the impl lane's to settle, the public three
(`Pictures`, `Kit::pictures`, `Stage::loading`) are the decision.

## The app: one function, given once

```rust
use blocks_desktop::{Kit, Pictures, Stage};

let pictures = Pictures::new(move |src: &str| -> Option<Vec<u8>> {
    if let Some(path) = src.strip_prefix("file://") {
        return std::fs::read(path).ok();
    }
    let url = server.join(src).ok()?;
    client.get(url.as_str()).call().ok()?.body_mut().read_to_vec().ok()
});
let kit = Kit::new(look).pictures(pictures);

for event in stage.show(ui, &kit, unix_now) {
    carry_out(event);
}
```

- `fetch` gets the block's `src` exactly as the screen holds it: a full address, a link relative to the app's server
  (`/media/a.png`), a path, a `data:` URI. What each means is the app's to say; `blocks-desktop` never reads it.
- `fetch` may block: it runs on a thread `blocks-desktop` starts, never on the UI thread. It must come back: its
  timeout is the app's (`blocks-desktop` reads no clock). An async app blocks on its runtime's handle inside it.
- `None` means no picture: the label is drawn. The app logs its own reason.
- `Kit::new(look)` with no `pictures` starts no thread and draws today's labels.
- `Pictures::new(fetch).budget(32 << 20)` for an app that wants less than the 128 MB default.
- Make one `Pictures` and clone it (a `Kit` clones it with itself): the clones share their pictures. Each
  `Pictures::new` is its own source, so two apps' kits in one `Context` never draw each other's `/media/a.png`.
- Nothing else changes: `Stage::set`, `Stage::show`, the events. A finished picture asks egui for a repaint, which a
  window's event loop already honours.

## A view: ask, then the picture, the placeholder or today's label

A picture that is only looked at (`images`, `media`):

```rust
pub(super) const DRAW: Option<Draw<Images>> = Some(draw);

fn draw(b: &Images, ui: &mut Ui, cx: &mut Cx<'_>) {
    ui.horizontal_wrapped(|ui| {
        for i in &b.items {
            let name = named(i);
            if cx.picture(ui, &i.src, name, STRIP).is_none() {
                bidi::label(ui, RichText::new(name).color(cx.look.mute(ui)));
            }
        }
    });
}
```

`cx.picture` reserves the box, draws the picture or the placeholder in it with the image role and `name`, and gives
`None` when there is nothing to draw: no `Pictures` in the kit, or the picture failed. `STRIP` is the box's rule
(`design.md`).

A picture that is pressed (an attachment, a choice tile): the control stays the button it is today, so its action id,
its hit rect and its name do not change; only what is drawn inside it does.

```rust
let press = match f.src.as_deref().map(|src| cx.have(ui, src, Fit::Thumb)) {
    Some(Have::Ready(texture)) => picture::button(texture, THUMB),
    Some(Have::Loading) => picture::waiting(THUMB),
    Some(Have::Missing) | None => Button::new(bidi::text(ui, &f.name))
        .truncate()
        .min_size(vec2(ui.available_width(), TAP)),
};
if act::press_as(ui, cx, None, on, action, press) {
    act::tap(ui, cx, &f.tap);
}
```

The last arm is today's line, untouched. The pressed forms are named by the file name or the option's label, as today.

## The tests: through `Stage`, with a `fetch` the test owns

```rust
let calls = Arc::new(AtomicUsize::new(0));
let count = calls.clone();
let kit = Kit::default().pictures(Pictures::new(move |src| {
    count.fetch_add(1, Ordering::SeqCst);
    std::fs::read(src).ok()
}));
let mut stage = staged(images(&[fixture("red.png"), fixture("red.png")]));
settle(&ctx, &mut stage, &kit);
assert_eq!(calls.load(Ordering::SeqCst), 1);
```

`settle` runs passes, with a short sleep between, until `stage.loading() == 0`. The never-blocks test holds the
picture back itself:

```rust
let (open, gate) = mpsc::channel::<()>();
let gate = Mutex::new(gate);
let kit = Kit::default().pictures(Pictures::new(move |src| {
    gate.lock().ok()?.recv().ok()?;
    std::fs::read(src).ok()
}));
let mut stage = staged(media(&fixture("red.png"), 640, 360));
pass(&ctx, &mut stage, &kit);
assert_eq!(stage.loading(), 1);
let waiting = rect_of(&stage, "chart");
open.send(()).unwrap();
settle(&ctx, &mut stage, &kit);
assert_eq!(rect_of(&stage, "chart"), waiting);
```

The pass came back while `fetch` was still held: that is the proof. A `media` block knows its size, so its box is the
same before and after. The full list is in `design.md`.

## The harness: wait, then shoot

`Desk::new(screen).kit(Kit::default().pictures(...))` works as it is. `blocks-desk`'s run gains one rule, at the end
of `land`:

```rust
fn land(&mut self) {
    self.stage.set(Some(&self.screen));
    self.passes(vec![]);
    let clock = Stopwatch::start();
    while self.stage.loading() > 0 && clock.ms() < WAIT_MS {
        Stopwatch::nap();
        self.passes(vec![]);
    }
    if self.stage.loading() > 0 {
        self.run.faults.push(format!("{} pictures still loading", self.stage.loading()));
    }
}
```

`WAIT_MS` is 5 s. `Stopwatch::nap` is the 2 ms sleep, in `stopwatch.rs`: the one file of the harness that already
reads the clock is the one that sleeps, and the `thread::` ban excepts it by name (`adr.md`). The harness starts no
thread. The sleep is there because egui does not always call the repaint callback (`measured.md`), and a loop
without it would spin a core for as long as a fetch takes. A shot is so taken with every picture on screen drawn or
failed. A run with no `Pictures` in its kit never sleeps and is byte for byte today's; with them, a step's time in
the report holds its wait. Its rasteriser already draws any texture: no change there.
