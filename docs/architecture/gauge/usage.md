# gauge: how the callers read (#470)

Sketches, written before the code. Names are the ones in `shapes.md`. A name not in the tree today is new.

## 1. The app builds the gauge

```rust
fn readiness(today: &Today) -> Gauge {
    let mark = |label: &str, at: u8| GaugeMark { label: label.into(), at };
    let side = |label: &str, r: &Reading| GaugeSide {
        label: label.into(),
        value: r.share,                 // Option<u8>: None when the watch was not worn
        text: Some(r.figure.clone()),   // "64 ms", "7h 40"
        sub: r.change.clone(),          // "+6", "92%"
    };
    let gauge = Gauge::new("Send-o-meter")
        .id("ready")
        .marks(vec![mark("REST", 0), mark("TRAIN", 40), mark("SEND", 75)])
        .sides(vec![side("HRV", &today.hrv), side("Sleep", &today.sleep)]);
    match today.score {
        Some(score) => gauge.value(score),
        None => gauge.empty("Allow Apple Health to see your readiness"),
    }
}
```

The app sends the value and where each mark starts. It never says which mark is current: every client works that
out, so a change of value is one small op and the mark can never disagree with the number.

## 2. The value changes

The app builds the screen again; `diff` sends one op:

```json
{ "op": "merge", "id": "ready", "fields": { "value": 83 } }
```

The face moves to 83 and the number follows. Crossing 75 moves the current mark with no further op. A `value` of
`null` in a merge takes the reading away again.

## 3. A TS app builds the same

```ts
const ready = gauge({
  id: "ready",
  title: "Send-o-meter",
  value: 82,
  marks: [{ label: "REST", at: 0 }, { label: "TRAIN", at: 40 }, { label: "SEND", at: 75 }],
  sides: [{ label: "HRV", value: 72, text: "64 ms", sub: "+6" }, { label: "Sleep", value: 86, text: "7h 40", sub: "92%" }],
});
```

## 4. A client changes nothing

`mount` on the web, `<Blocks>` in React, the static page and `BlocksView` in SwiftUI draw it. No handler, no
registration: a gauge sends nothing. The desktop and an older client draw its fallback row:
`Send-o-meter` over `82, SEND · HRV 64 ms, +6 · Sleep 7h 40, 92%`.

## 5. An app draws the face its own way: the web

The face is the `gauge` finish. The main one is `primary`; the small ones are not. `--fraction` is how full it is,
0 to 1, absent with no reading. The number is the public part `b-gauge__value` and reads the same `--fraction`.

```css
.as-gauge { background: url(moon-dark.png) center / cover; mask: none; }
.as-gauge::after { content: ""; position: absolute; inset: 0; background: url(moon-lit.png) center / cover;
  clip-path: inset(0 0 0 calc((1 - var(--fraction, 0)) * 100%)); }
.as-gauge.primary { filter: drop-shadow(0 0 calc(var(--fraction, 0) * 24px) var(--halo)); }
.b-gauge__value { font-family: "Zilla Slab"; translate: calc((0.5 - var(--fraction, 0)) * 60px) 0; }
```

Everything Blocks paints for a face is one rule on `.as-gauge` (`web/src/css/look/gauge.css`), so the app's rule
replaces it. The marks, the number's text and the side figures are not the app's to draw.

## 6. An app draws the face its own way: SwiftUI

```swift
struct MoonFace: FinishStyle {
    func body(_ part: FinishPart) -> some View {
        let lit = part.fraction ?? 0
        part.content
            .font(.custom("Zilla Slab", size: part.size).weight(part.weight))
            .foregroundStyle(lit >= 0.5 ? Crag.onSand : Crag.moonlight)
            .visualEffect { text, face in text.offset(x: (lit >= 0.5 ? 1 - lit : -lit) * face.size.width / 2) }
            .background(CragFill(.moonGauge, score: lit, mini: part.variant != .primary))
    }
}

BlocksView(screen, source: source, act: send)
    .finishStyle(.gauge, MoonFace())
```

`part.content` is the number, laid out in the face's square and unpainted: Blocks made the text, the style inks and
places it. On a small gauge the content is the empty square and `part.text` is nil. `part.fraction` is nil with no
reading. With no style registered Blocks draws its ring and centres the number.

## 7. The kind's own files: nothing reads a look

The static page (the live page and React write the same markup):

```rust
pub(super) fn draw(w: &mut W<'_>, b: &Value) {
    let Ok(g) = serde_json::from_value::<Gauge>(b.clone()) else {
        return fallback(w, b);
    };
    w.open_block("div", "gg as-surface", b, &[]);
    w.el("div", "gt b-gauge__title as-title-label", &g.title);
    w.open("div", "gb", &[]);
    dial(w, &g.title, g.fraction(), g.reading().as_deref(), Some(&g.number()));
    match g.value {
        Some(_) => marks(w, &g),
        None => w.el("div", "ge", g.empty.as_deref().unwrap_or("No data yet")),
    }
    sides(w, &g);
    w.close("div");
    w.close("div");
}
```

SwiftUI:

```swift
VStack(alignment: .leading, spacing: Scale.gap) {
    LookText(.title, block.title, Scale.title, .semibold)
    HStack(alignment: .center, spacing: Scale.gap * 2) {
        VStack(spacing: Scale.gap) {
            GaugeFace(fraction: block.fraction, side: Scale.face, text: block.number, size: Scale.figure, weight: .bold)
                .accessibilityElement(children: .ignore)
                .accessibilityLabel(block.title)
                .accessibilityValue(block.reading ?? block.empty ?? "No data yet")
            if block.value == nil { emptyLine } else { marks }
        }
        sides
    }
}
.padding(Scale.gap * 2).frame(maxWidth: .infinity, alignment: .leading)
.surface(look, radius: 16)
```

`GaugeFace` is the finish's helper in `Finish/GaugeFinish.swift`. The kind draws no ring and reads no style. Its
sizes are `Scale` values, so the token lint's baseline does not grow.

## 8. The tests

- **Crate** (`crates/blocks/tests/`): `Gauge::mark` on a value below the first mark, on a mark's own `at` and above
  the last; `unfit` on each rule in `shapes.md` section 4; `Built::check` passes the three samples and faults a value
  of 150; the fallback's two lines.
- **Web** (`web/test/kind/gauge.test.ts`): the fixture's main face carries `--fraction: 0.82`, `as-gauge` and
  `primary`; exactly one mark has `aria-current`; a `merge` of `value: 30` moves it to REST; `gauge-none` has a face
  with no `--fraction`, the empty text and no current mark; the dial is a `meter` with its value text.
- **React**: the markup case holds its view to `fixtures/html/gauge*.html`.
- **SwiftUI** (`Render/GaugeTests.swift`): the plain ring's lead-colour pixels grow with the value and are none
  with no reading; with a recording style registered, the style is handed `.gauge` three times for the fixture, one
  `primary` with `fraction` 0.82 and `text` "82", and Blocks' ring paints nothing.
- **Both harnesses**: `blocks-shot --check` and `blocks-snap --check` draw `gauge`, `gauge-battery` and `gauge-none`
  and their stress variants at 390 and 1440; the worn report equals `fixtures/look/worn.json`'s `gauge` line.
