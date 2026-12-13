## Summary

Decision: `signature` is a form field, like upload and scan. It is a pad as wide as the field's input, at a fixed 3:1 shape, with a faint dashed edge, a faint baseline with a "×" at its start, and "Sign here" until the first stroke. Finger, pen or mouse draws a smooth line in the text colour, and [Clear] empties it. On a wide screen you sign in place. Below 600 px a tap on the pad opens it full screen, with [Cancel] at the top and [Clear] and [Done] in a bottom bar. In portrait it says "Turn your phone sideways for more room", and in landscape the pad fills the width. The value is a transparent PNG sent through the file handler, as upload sends a file. A signed field shows the signature small with [Change], read-only shows only the image, and `required` refuses an empty pad. HTML, React and SwiftUI draw it in every look.
Screens: the form with an empty pad (1440, 390, dark, Clean), the phone's full-screen pad (portrait and landscape, light and dark), and every state (drawing, signed, required and empty, read-only, off) in all 5 looks.
Open questions: (1) The PNG's ink is always black, so a printed or mailed signature reads on white, while the screen draws the same image in the text colour (white in dark mode). OK? (2) For people who can't draw (keyboard or switch users), should a later issue add "type your name instead"? I recommend yes, as a separate issue.

## Images

| Image | What it shows |
|---|---|
| `form-default-1440.png`, `form-default-dark-1440.png` | A delivery form at 1440. The signature field sits under "Received by" and "Left at the door". Its pad is empty, showing the dashed edge, the baseline, "×" and "Sign here". [Clear] is under it, and the label says it is required. Built, the pad fills the field's input column at 3:1 (about 940 × 313 here). The stand-in is a fixed 900 × 300 image |
| `form-default-390.png`, `form-default-dark-390.png`, `form-clean-390.png` | The same form on a phone. The pad spans the form's width at 3:1. Here a tap does not draw: it opens the full-screen pad below. Clean wears its own corners and fill |
| `full-default-390.png`, `full-default-dark-390.png` | The phone's full-screen pad, upright and signed. It covers the whole screen, inside the safe areas. The top bar holds [Cancel] (keeps the earlier value) and the field's label. Under it: "Turn your phone sideways for more room". The pad fills what is left, with its baseline at 3/4 of its height. The bottom bar holds [Clear] on the left and the primary [Done] on the right, both at least 44 px and within a thumb's reach. **Stand-in:** a card with the screen's own title, so the chrome is not yet full screen |
| `full-default-landscape.png`, `full-default-dark-landscape.png` | The same pad at 844 × 390, phone on its side: the pad fills the width, the portrait hint goes, and the bars stay top and bottom. The view follows the device's turn and never locks it. The dark image shows the ink in the text colour |
| `states-default-1440.png`, `states-default-390.png`, `states-default-dark-390.png`, `states-paper-390.png`, `states-console-390.png`, `states-playful-390.png`, `states-clean-390.png`, `states-clean-dark-390.png` | Every state in each look. **Drawing**: ink on the pad, [Clear] on. **Signed**: the PNG small (at most 240 × 80, keeping its shape), a line "signature.png · 6 KB", and [Change], which opens an empty pad (in place when wide, full screen on a phone) and keeps the old value until [Done]. **Required, left empty**: the form's own field error ("Sign here before you confirm") and the look's bad edge. **Read-only** (`enabled` false): the image only, with no pad and no buttons. **Off** (no file handler): the pad is drawn off, as upload is, and says so |

## What impl builds

- **Wire**: `SignatureField` in `kind/field/signature.rs`. It has the common field keys plus `file` (`FileRef`, the PNG it holds, as scan's `file`). The action carries a list holding one id, as upload and scan do, so `is filled` means "signed" and `required` refuses an empty pad. Its words ("Sign here", "Clear", "Done", "Cancel", "Change", the sideways hint, the off line) go in the field's words table with en and th. The drawn tree's role is `group`, named by the label. The pad is an `img`-role element named "Signature pad", with its state ("empty" or "signed").
- **The PNG**: a transparent background, the ink cropped to its bounds plus a 16 px margin, at 2× the pad's size, at most 1200 × 400. Ink is black (open question 1), and it is drawn on screen as a mask in `--fg`. It is named from the label in kebab case plus `.png`, and goes to the same file handler (`file` / `onFile` / `.onFile`) as `image/png`, with progress, abort and the submit off while uploading, as upload does.
- **The stroke**: pointer events (touch, pen and mouse alike, using `getCoalescedEvents` where there are any). A quadratic curve runs through the midpoints of the samples, and the width goes from 1.5 to 3 px with the pen's pressure, or with speed when there is no pressure. Pointer capture holds the stroke inside the pad, and `touch-action: none` sits on the pad only, so the page still scrolls around it.
- **Where it draws**: the field's own width under 600 px opens the full-screen view on tap. At 600 px or more it draws in place. The full-screen view is a fixed layer over the page with the safe-area insets and its own focus trap; Esc is [Cancel]. In SwiftUI the same split uses the horizontal size class, with `.fullScreenCover`. `Canvas` with a `DragGesture` draws there, and `ImageRenderer` writes the PNG. React draws the HTML view through its adapter. The static page (no JS) writes the browser's own image file input, as upload does. The desktop renderer draws the plain text input until its own view lands, as it does for upload.
- **Look**: the edge, corner, fill and frame come from the look's tokens (`--edge`, `--radius`, the `frames` setting), and the baseline and hint use `--muted`. There is no new token and no look-specific code.
- **Fixtures**: `fixtures/fields/signature.json` holds the states above, plus the stress set: a long label, empty and required. There are shots at 390 and 1440, a gesture fixture that draws one stroke and taps [Done] (and checks one id is sent), and the full-screen view at 390 × 844 and 844 × 390.

## Stand-ins

Each one is marked "⚠ STAND-IN (#826)" in its image.

- **The signature field itself**, in every image: [blocks#826](https://github.com/jirathip-dev/blocks/issues/826), this issue. Blocks has no pad yet, so each field is drawn as a `card` that holds a `media` of a still SVG (`screens/*.svg`) and plain `button`s. The real field sits in the form's own rows, and its Clear, Done and Change are at least 44 px.
- **The full-screen layer** (`full-*`): the same issue. The card sits under the screen's title, where the built view covers the whole screen.

## blocks check

Over `screens/` (from this folder), `blocks check --render` gives `4 screens checked: 0 new errors, 0 known, 25 ignored, 0 warnings. PASS`. Each ignored finding is listed with its link in `.blocks/ignore/*.json`:
- 16 are `render/contrast` on the warn badge that marks each stand-in: 11 px text at 4.48:1 in the default look. That is an existing defect, filed as [blocks#840](https://github.com/jirathip-dev/blocks/issues/840).
- 8 are `render/tap-target` on the stand-in's plain buttons, which are 28 px tall today ([blocks#837](https://github.com/jirathip-dev/blocks/issues/837)). The built field's buttons are 44 px.
- 1 is `render/tap-target` on the form's own [confirm delivery], the same #837.

## Files

`screens.py` writes the four screens (`form`, `full`, `full-wide`, `states`) and their stand-in SVGs into `screens/`. `render.sh` draws every image with Blocks' own shot harness (`web/shot/cli.ts`, what `blocks check --shot` runs), wearing each look of `site/looks.json` through Blocks' own `css()` writer (`looks.ts`). `screens/inline.js` is preview-only: it hands the harness, which serves no files, the stand-in SVGs inline. There is no hand-written CSS. There is no clip: the only motion is a stroke following the finger.

## Renders

`826-signature/` at 85ddb01
