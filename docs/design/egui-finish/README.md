# egui: theme radius and card finish (#488)

The same screen (`screen.json`: a card holding chips, an input and a button) in the repo's pinned `"default"` theme, light, at 1440:

- `web-1440.png`: the web renderer (`node --no-warnings web/shot/cli.ts --screen screen.json --size 1440x900 --out <dir>`).
- `egui-1440.png`: the egui renderer (`cargo run -p blocks-desk -- --screen screen.json --size 1440x900 --out <dir>`).

Both draw the card in the theme's card fill with a 1px edge border, and the input in the card fill with the edge border. The default theme's radius is 0, so corners are square in both; a pinned theme's radius (1 is 12px) rounds cards, buttons, chips, inputs and popovers in egui, which `crates/blocks-desk/tests/look.rs` checks at radius 0, 1 and 2.

## Renders

`488-egui-finish/` at 8260a4d on the `design` branch.
