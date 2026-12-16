# Fields

A `form`'s `fields` (and a `lines` block's `columns`) are a union tagged by `type`, as blocks are. The design is
`docs/architecture/form-v2/`; this page is how to work with what is built.

## The types

| `type` | Rust | Holds | Role in the drawn tree |
|---|---|---|---|
| `text` | `TextField` | `value`, `placeholder`, `keyboard`, `lines`, `max` | `textbox` |
| `toggle` | `ToggleField` | `value` | `switch` |
| `picker` | `PickerField` | `value`, `options`, `as` (`dropdown`, `segmented`), `clear` | `combobox`; `radiogroup` when segmented |
| `secret` | `SecretField` | `placeholder`, `set` | `textbox` |
| `search` | `SearchField` | `value`, `placeholder`, `filters` (a list's or table's id) | `searchbox` |
| `upload` | `UploadField` | `accept` (`image`, `pdf`, `sheet`), `capture`, `style` (`files`, `photo`), `many`, `mb`, `files`, `ghost` | `group` |
| `scan` | `ScanField` | `max` (pages, default 20), `file` (the PDF it holds) | `group` |
| `slider` | `SliderField` | `min`, `max` (both required), `step` (default 1), `value` (default `min`), `unit` | `slider` |
| `tick` | `TickField` | `on`, `sub` (`subtitle` in Rust), `value`, `placeholder`, `keyboard` | `group` |
| `date` | `DateField` | `value`, `min`, `max` (ISO days, `2026-12-09`), `today`, `range`, `presets` | `button` |
| `number` | `NumberField` | `value`, `min`, `max`, `step` (default 1), `precision`, `prefix`, `suffix`, `placeholder`, `disabled`, `read_only`, `required` | `spinbutton` |
| `cascader` | `CascaderField` | `options` (each `value`, `label`, `icon`, `disabled`, `children`), `value` (a path), `path_separator`, `change_on_select`, `search`, `clear`, `placeholder` | `combobox` |
| `time` | `TimeField` | `value`, `min`, `max` (24-hour `HH:MM`), `step` (minutes) | `button` |
| `colour` | `ColourField` | `value`, `palette` (series hue names) | `radiogroup` |
| `signature` | `SignatureField` | `file` (the PNG it holds), `typed` (default on; `false` drops "type your name instead") | `group` |

Every type also has `name` (required), `label`, `doc`, `was`, `error`, `open`, `show`, `enabled`, `checks` and
`divider` (in an `inline` form, a line before the field).

A dropdown `picker` with `clear` gets an empty first choice and a ✕ beside it that picks it; it sends `""`. SwiftUI
puts the clear in its dialog, the desktop renderer draws the ✕, the static page draws the empty choice only.
Any other `type` is kept whole and drawn as a one-line text input; the drawn tree records it as `plain`.

A `text` field with `lines: N` is a box of several lines (fixture: `fixtures/fields/text-lines.json`): it opens `N`
lines tall, grows with its text to twice that, then scrolls. Return adds a line and never submits the form; the value
keeps its line breaks, as does a read-only box (`enabled` false). With `max` it takes no more than that many
characters and counts them under the box (`12/500`). `placeholder`, `checks` and `enabled` work as on the one-line field.

```rust
TextField::new("summary").label("Summary").lines(4_u8).max(500_u32)
```

```rust
Form::new(vec![
    TextField::new("email").label("Email").placeholder("you@example.org").into(),
    ToggleField::new("updates").label("Updates").value(FieldValue::Flag(true)).into(),
])
```

## Where a type lives

| Part | File |
|---|---|
| its shape, words, role and sample | `crates/blocks-core/src/kind/field/<type>.rs`, plus one line in `fields!` in its `mod.rs` |
| the static page | `crates/blocks-html/src/site/field/<type>.rs`, plus one line in `VIEWS` in its `mod.rs` |
| the HTML view | `web/src/render/field/<type>.ts`; `web/src/gen/fields.ts` lists it after `just gen` |
| SwiftUI | `swift/Sources/BlocksUI/Field/<Type>Field.swift`, plus one line in `FieldRow.swift`'s switch |

A file whose name starts with `_` holds a part two types share and is not a type. A form never names a type: it
draws each field with its type's view, or the plain text input when the renderer has none.

## Files

An upload never puts bytes in an action. The host passes a file handler: `file` in the HTML shell's `mount`,
`onFile` on React's `BlocksView`, `.onFile { url, about in … }` on a SwiftUI view (cancelling its task is the abort). Each picked file of the right kind and under `mb` goes to it with what it is for, a
progress callback and an abort signal (`Picked`), and the handler answers `{ id, name, src }`. A file of another kind
or over `mb` is refused in the field and never reaches the handler. The action then carries the ids, a list. While a
file is uploading or failed the form's submit is off and says why. With no handler the field is drawn off. The
static page writes the browser's own file input, and the page's form posts it as `multipart/form-data`. The desktop
draws an upload as a text input until its own view lands.

`style: "photo"` draws an upload as one take-photo button for a single photo: a tap opens the camera (the input's
`capture`; a device with no camera picks a photo instead), the photo goes to the file handler as any file does, and the
button gives way to its thumbnail with retake and remove. It takes images only when `accept` is unset and ignores
`many`; progress, `mb` and errors are as above. The HTML and React renderers draw it, the static page writes a camera
input for one image, and the desktop and SwiftUI renderers draw the normal upload field.

`ghost: { src, opacity }` on a photo field lines a new photo up with an earlier one ("after" with its "before"): the
button opens a full-screen camera in the page with `src` over the live picture at `opacity` percent (default 40), a
slider over its lower part to change it, one round shutter at the bottom and a close at the top left. After the shot
the before and the new photo show side by side with retake and use; use sends it as `<label>.jpg`, `image/jpeg`. With
the camera refused or none, the view says so and its button opens the device's own camera or picker instead. It loads
`scan.js`, the scanner's file, so serve it as for a scan field.

## Scan

A scan field makes one A4 PDF from paper pages and sends it the same way: through the file handler, with
`application/pdf` and a name from its label (`delivery-note.pdf`); the action carries a list of its one id. On the web
[scan pages] loads `scan.js`, the scanner, from beside the bundle the first time (`blocks::web::SCAN` for a host with
no Node). It opens the back camera, or the picker when there is none or it is blocked; each page's corners are found
and can be dragged or moved with the arrow keys, then the pages are reviewed, reordered, rotated or retaken. The
image work (corners on a copy 640 px long, the warp to 1240 × 1754, the PDF) runs in the scanner's own worker; the
browser's `toBlob` encodes each JPEG. One page, shutter to corrected image, has a 400 ms budget (`web/test/scan.test.ts`). SwiftUI uses VisionKit's
document camera on an iPhone or iPad that has one, else the photo picker with Vision's rectangle and Core Image's
perspective correction; PDFKit writes the PDF. With JS off the static page writes the browser's own image input. A
held `file` has no pages to edit, only [remove] and [scan again].

## Segmented picker

A `picker` with `"as": "segmented"` and at most four options (its `options`, then its `value` if they lack it) draws
as a segmented control: the options side by side in one rounded track, the picked one filled. It is a `radiogroup`
named by the field's label, each segment a `radio`; the arrow keys move the pick, and it sends its value as the
dropdown does: with the form, or at once in a `config` (and as typed with `live`). With five options or more it draws
the dropdown. HTML, React and the static page draw it; SwiftUI, the desktop renderer and a `lines` column draw their
usual picker.

## Slider

A slider holds a number from `min` to `max` on `step`s. The label over the thumb follows it as it moves: the number
with only the places it needs, then a no-break space and `unit` ("110 %", "7.5 h"); it is also the control's value
text. Nothing is sent while the thumb moves; a live form (`config`, or a SwiftUI `form` with an `action`) sends
`{ name: number }` once, when it is let go. It keeps a draft as text does. The harness step `{ "slide": { "field":
"size", "to": 120 } }` moves it and lets go in `blocks-shot` and `blocks-snap`; `fixtures/slide/text-size.json` is
hub's text-size slider.

## Tick

A tick row is one line of a checking list: a box, the `label` over its `sub`, and an amount input at the end, with the
field's note (`doc`, `was` or `error`, in that note's tone) wrapping under the input; it stays one line at 390 wide.
The amount is off while the row is unticked. The row sends its amount as text while ticked, `false` while not, and
its local state starts as what it sends. A `doc` or `was` note never holds the submit; an `error` holds it while the
row is ticked and its amount is still the one the error is about (`TickField::holds`, `tickHeld` in TS). The static
page draws the box with no name and the amount off for an unticked row.

```rust
TickField::new("ada").label("Ada Lovelace").subtitle("Rigger").on(true)
    .value(FieldValue::Text("7.5".into())).keyboard(Keyboard::Number).error("Unsure: read as 7.5")
```

## Date

A date field picks a calendar day, no time; it holds and sends an ISO day (`2026-12-09`). The web and React renderers
draw the day in the screen's date style, the one `lint/format-mixed` reads (`9 Dec 2026`; with `era: "be"` the year
plus 543, and with `lang: "th"` too the month in Thai), over the browser's own `<input type="date">`, so a tap opens
the phone's wheel or the desktop's calendar; an empty one says "Pick a day". SwiftUI draws a `DatePicker`, in the
device's locale and calendar. The static page draws the bare `<input type="date">`; the desktop renderer a text input.
`min` and `max` bound the picker, and a server's input refuses a day outside them as out of range
(`DateField::fits`). With `today`, a field with no `value` starts on the screen's `locale.today`; a field never asks the
device for the date. `required` is a `filled` check and read-only is `enabled: false`, as on any field.

```rust
DateField::new("visit").label("Inspected on").min("2026-01-01").max("2026-12-31").today(true)
```

With `range` it picks a first and a last day and sends them as one ISO interval (`2026-12-24/2026-12-26`, fixture:
`fixtures/fields/date-range.json`): two of the pickers above with a dash between, the second named "to". The web and
React renderers send it once both days are set; SwiftUI keeps the first day not after the last. An input refuses a
lone day, an interval whose first day is after its last, or a day outside `min` and `max`.

Every renderer but the static page opens a range's calendar from its trigger: at 640 px and wider two months side by
side with `presets` in a rail before them, narrower one month with the presets as chips over it and a Done button. Two
taps pick the first and last day; the footer reads the span (`8 Dec 2026 – 14 Dec 2026 · 7 days`) with a Clear. Weeks
start on Sunday. A preset is a built-in token (`today`, `yesterday`, `last-7-days`, `last-30-days`, `this-month`,
`last-month`, `this-quarter`), counted only from the screen's `locale.today` (with none it is greyed out), or an app's own
`{label, value}` with `value` an ISO interval. Each is held inside `min` and `max`, and one wholly outside them is greyed
out. The static page draws the presets as chips under the two inputs (fixture: `fixtures/fields/date-presets.json`).

```rust
DateField::new("runs").label("Run history").range(true).presets(vec![DatePresetToken::Last7Days.into()])
```

## Number

A number field types or steps a number (fixture: `fixtures/fields/number.json`): − and + buttons joined to a box of
tabular digits, with `prefix` and `suffix` drawn inside it. A press, or ArrowUp and ArrowDown (Shift for ten), moves it by
`step`; each button is greyed at its end of `min` and `max`. What is typed is clamped and rounded to `precision` places
when the box loses focus; a blank box sends `null`. `disabled` greys it (as `enabled: false` does), `read_only` keeps it
shown but unstepped, `required` marks the label. An input refuses a non-number, a fraction when `precision` is 0, or a
number outside `min` and `max`.

```rust
NumberField::new("runs").label("Concurrent runs").value(4).min(1).max(16).suffix("runs")
```

## Cascader

A cascader picks one path down a tree of `options` (fleet → repo → branch, fixture: `fixtures/fields/cascader.json`). Its
trigger shows the picked labels joined by `path_separator` (default ` / `); it opens one column a level side by side at
640 px and wider, and narrower a sheet showing one level under a back button. It always sends the whole path of option
values as a list (`["prod","blocks","staging"]`). Only a leaf can be picked unless `change_on_select`, which adds a
"Select …" for a branch. `search` adds a box that filters every path (on by default at eight or more choices); a
`disabled` choice and all under it cannot be picked. The static page draws a `<select>` of every path, sending it as
JSON text, which an input reads the same. An input refuses a path that is not one of its options.

## Time

A time field picks one time of day, no date; it holds and sends 24-hour `HH:MM` (`08:00`). The web and React renderers
draw the `HH:MM` value over the browser's own `<input type="time">`, so a tap opens the platform's time picker; an empty
one says "Pick a time". SwiftUI draws a `DatePicker` with `.hourAndMinute`. The static page draws the bare
`<input type="time">` (passing `step` in seconds); the desktop renderer draws a text input. `min` and `max` bound the
picker, `step` is in minutes (from `min`, else midnight), and a server's input refuses malformed values as shape misfits
and out-of-range or off-step times as out of range (`TimeField::fits`). `required` is a `filled` check and read-only is
`enabled: false`, as on any field.

```rust
TimeField::new("start").label("Start time").value("08:00").min("06:00").max("22:00").step(15u32)
```

## Colour

A colour field picks one of the theme's twelve series hues (`blue` to `slate`, the ones a timeline bar's `series`
takes), or one of `palette`'s; it holds and sends the hue's name. Every renderer draws a row of round swatches in the
scheme's series colours, a `radiogroup` named by the label with each swatch a `radio` named by its hue; the picked one
is ringed. An input refuses a name outside the swatches as not one of the options. There is no free colour: a raw
colour would bypass the scheme.

```rust
ColourField::new("group").label("Group colour").palette(vec![SeriesHue::Teal, SeriesHue::Rose])
```

## Inline form

A `form` with `inline` draws its fields side by side on one row that wraps, each at its own width with its label
before it: a filter toolbar of dropdowns with `clear`, segmented pickers and toggles, a `divider` between groups
(fixture: `fixtures/blocks/form-filters.json`). SwiftUI lays the row out when it fits and stacks it when not; the
desktop renderer wraps it.

## Signature

A signature field is a pad as wide as the field at 3:1, with a dashed edge, a baseline with a "×" and "sign here"
until the first stroke. Finger, pen or mouse draws a smooth line in the text colour (pointer events, a curve through
the samples' midpoints, 1.5 to 3 px by the pen's pressure or the stroke's speed); [clear] empties it. A field 600 px
wide or more is signed in place, and each stroke's end sends the drawing. A narrower one opens the full-screen pad on
a tap: [cancel] and the label on top, "turn your phone sideways for more room" while upright, the pad, then [clear] and
[done] in a bottom bar; Esc is [cancel]. The value is the drawing as a PNG: black ink on a transparent background,
cropped to the ink plus 16 px, at twice the pad's size and at most 1200 × 400, named from the label
(`received-by.png`) and sent through the file handler as `image/png`, as upload sends a file; the action carries a
list of its one id, so `required` (a `filled` check) refuses an empty pad. A signed field shows the signature small
with [change], which opens an empty pad and keeps the old value until a new one is drawn; read-only
(`enabled: false`) shows only the image, and with no file handler the pad is drawn off. The web and React renderers
share the pad (`web/src/sign/`); SwiftUI draws it with `Canvas` and a drag, in a `fullScreenCover` when the width is
compact. The static page writes the browser's own image input, and the desktop renderer a text input.

Beside the pad, [type your name instead] swaps it for a one-line name input in a script face (the look's CSS for the
web, Snell Roundhand in SwiftUI), and [draw instead] swaps back. Leaving the input (Tab, Enter or a tap away) draws
the name into the same kind of PNG, black on transparent within 1200 × 400, sends it through the file handler the same
way and shows it small with the name as its alt text, so `required` passes on a typed name. It is on by default;
`typed: false` turns it off where the law needs a drawn mark. The fixture's `sign-drawn` field shows it off.

```rust
SignatureField::new("sign").label("Received by")
SignatureField::new("sign").label("Received by").typed(false)
```

## Search

With `filters`, a search hides the rows of that list or table that miss any typed word, in any case (a list row's
title, subtitle and value, a table row's cells), says "3 of 12" or "no match", and sends nothing; a table's own filter
follows it. `check` reports `{ fault: "aim", field, id }` when `filters` names no list or table on the screen.
Without `filters`, in a live form (an `action` and no `submit`), it sends `{ name: text }` 250 ms after the last key,
at once on Enter and on [clear]. One text is in flight at a time and only the newest waits behind it; the field says
"searching" and stays usable meanwhile. blocks never touches the URL: the app answers with a new screen and hands the
text back as the field's `value`. The harness steps `{ wait: { ms } }` (a fake clock) and `type`'s `enter` prove it
(`web/test/kind/search.test.ts`).

## Locale and words

`screen` and `sheet` take `locale: { lang, era, today }`. A field draws its own words (the note's "was", a secret's
"not set") from the table each type lists as `(key, en, th)`; `just gen` writes it to `web/src/gen/words.ts` and
`swift/Sources/Blocks/Gen/Words.swift`. A `lang` other than `th` draws English.

## Local state

`behave::lit(field, held)` (`lit` in TS, `Behaviour.lit` in Swift) is what a field holding a value puts in local
state: a list (an upload's ids, a scan's held `file` as a list of one) puts its length, an empty one null, so `is filled` means "required" for every type.
`fixtures/behave/fields.json` holds its cases, run in all three languages.

## Fixtures

`just gen` writes `fixtures/fields/<type>.json`, a screen whose form has the type empty, filled, with an error, a
`was`, a `doc` and a long label, and `fixtures/fields/trees/<type>.json`, its drawn tree with each form's `fields`.
`fixtures/trees/swift/fields/<type>.json` is the same tree as SwiftUI draws it (a type with no Swift view is
`plain`), and `fixtures/fields/html/<type>.html` is the form as the static page writes it.

## Focus across a patch

When a frame redraws a form, the HTML patcher puts the focus, the typed text and the caret back on the field of the
same form id and name.
