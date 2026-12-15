# Filled buttons (#376)

Decision: a look can draw buttons filled. The primary button is a solid block in the link colour with page-coloured text, other buttons are quiet text buttons, and no button is wrapped in `[ ]`. The button label's case `as-is` keeps labels as written. The default look does not change.

For apps: an optional `buttons` key in style.json, `"plain"` (default) or `"filled"`, paired with `"labels": {"button": {"case": "as-is"}}`. Web (HTML and React) and SwiftUI read it.

## Images

| Image | What it shows |
|---|---|
| `html-1440.png`, `html-390.png` | The HTML renderer with filled buttons |
| `react-1440.png`, `react-390.png` | The React renderer with filled buttons |
| `html-390-default-look.png` | The default look at 390, unchanged |

## Renders

`376-filled-buttons/` at 8260a4d on the `design` branch.
