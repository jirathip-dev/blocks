# gauge: boundaries and state (#470)

## 1. Which module may call which

```
kind/core/gauge.rs ──▶ kind (parts: Fallback), expr          the shape and its rules; no renderer, no theme
built.rs ──▶ Gauge::unfit, Gauge::fallback                    the check and the fallback writer ask the kind
site/kind/gauge.rs ──▶ kind, site/write                       markup only; tags parts `as-<finish>`
theme/finish.rs                                               names the finish; knows no kind
web/src/render/kind/gauge.ts ──▶ gen/types, render/dom        markup only
web/react/src/kinds/gauge.ts ──▶ core, h                      the same markup
web/src/css/kind/gauge.css                                    layout: boxes, gaps, type sizes; paints no face
web/src/css/look/gauge.css                                    the face's paint: one rule on `.as-gauge`
BlocksUI/Kind/Gauge.swift ──▶ Finish/ helpers, Look tokens    layout; calls GaugeFace, .surface, LookText
BlocksUI/Finish/GaugeFinish.swift ──▶ FinishStyle.swift       the part's facts, Blocks' ring as the plain path
an app ──▶ `.as-gauge`, `--fraction`, `.finishStyle(.gauge)`  never a private class, never the kind's view
```

All of it sits inside layers `.drover/arch.toml` already has: `kind` under `built`, `site` over them, `theme` alone.
The gauge kind does not import `theme`, and `theme` does not import the kind: the finish's name is the only thing
they share, and the markup carries it.

## 2. Whose is what

| Whose | What |
|---|---|
| the app's server | the title, the value, where each mark starts, each side's value and figure |
| the kind's (each renderer's kind file) | which mark is current; the layout; the number's text; the marks' and sides' text; the roles and names |
| the finish's: Blocks' ring, or the app's style | the face's paint; the number's ink and its place on the face |
| never the app's | the marks, the side figures, the title's text, the accessible reading |

## 3. The rules and what holds each

| Rule | Enforcer |
|---|---|
| every renderer tags the same parts: the tile `surface`, the title `title-label`, each face `gauge` | `fixtures/look/worn.json` (generated from the static page); the live page and React by the same-markup tests; SwiftUI by `blocks-snap`'s report. `ci/tokens/finishes.txt` only shrinks, so SwiftUI cannot differ |
| an `as-gauge` class is a real finish | `just gen` on the static page's HTML; `web/lint.mjs` on the CSS |
| the Swift kind hands the face to the app's style | the `.finished(` ban outside `Finish/`: the kind can only call `GaugeFace` |
| the Swift kind reads no style value | the `look.style` ban outside `Finish/` |
| no raw colour or size in the gauge's CSS or Swift | the token lints; their baselines only shrink |
| an app's CSS names only real hooks | guard `css/private-selector`, which reads the finish list |
| the three HTML writers give one markup | `fixtures/html/gauge*.html` and the markup tests |
| a gauge out of range or over its caps is not sent | `Built::check`'s `Shape` fault from `Gauge::unfit` |
| a block has a role and a name; a meter has its value | `blocks-shot --check` and `blocks-snap --check` at 390 and 1440 |
| long text, no marks and no sides do not break the layout | the stress fixtures, drawn by both harnesses |
| an older client and the desktop still show the reading | the fallback in `fixtures/built`; the desktop's fallback row |

No new check, lint or ban is added.

## 4. A face

```mermaid
stateDiagram-v2
    [*] --> NoReading: drawn without a value
    [*] --> Reading: drawn with a value
    NoReading --> Reading: a merge sets the value / the fill grows from empty, the number replaces the dash, the marks replace the empty text
    Reading --> Reading: a merge changes the value / the fill moves over the look's enter time, the number changes at once
    Reading --> NoReading: a merge sets the value to null / the fill empties, the dash and the empty text come back
```

A side gauge's face has the same two states, by its own `value`. Under reduced motion or a `motion` of 0 every move
is a jump. A gauge keeps no state of its own on the client: all of it is the block's fields.

## 5. The current mark

```mermaid
stateDiagram-v2
    [*] --> None: no value, no marks, or a value under the first mark
    None --> At: the value reaches a mark
    At --> At: the value crosses into another mark / `aria-current` and the emphasis move
    At --> None: the value falls under the first mark, or goes away
```

It is derived on every draw from `value` and `marks`; no op names it.

## 6. Which paint a face gets

```mermaid
stateDiagram-v2
    [*] --> Plain: no app style for the finish
    Plain --> Styled: SwiftUI, the app registers `.finishStyle(.gauge, …)` / the app's view replaces the ring, is handed the number, the fraction and the variant
    Plain --> Styled: web, the app's stylesheet has a rule on `.as-gauge` / the cascade replaces Blocks' rule
    Styled --> Plain: the style or the rule is removed
```

Either way Blocks reports the part as worn, names it and lays it out.
