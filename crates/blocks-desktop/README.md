# blocks-desktop

The desktop renderer of [blocks](https://github.com/jirathip-dev/blocks): draws a blocks screen into an `egui::Ui` with
bidirectional text, Thai word wrapping, and decoded pictures.

```sh
cargo add blocks blocks-desktop
```

How an app pins and upgrades blocks: [docs/consume.md](https://github.com/jirathip-dev/blocks/blob/main/docs/consume.md).

### Desktop dialogs and panes

Opt into desktop spacing per stage with `Kit::default().desktop(Desktop::default())`.
Use a frameless host (`egui::Frame::NONE`) for a root Modal. Blocks draws the surface,
title, inputs and actions. Form submit and beside share one line when space permits.
Use the normal Kit on other stages to retain the existing presentation.

For a wide Screen with start and end side sections, pass
`Desktop::default().panes(80, 220, 360).icon_rail()`. These values are the requested
start width, end width and maximum scroll height in points. Give the host enough
room for the main footer below the scroll area and avoid an additional scrolling wrapper. Pane widths respect minimums.
If the requested layout cannot fit, Blocks uses the standard columns or narrow layout.
Use icon figures on simple tappable start rows. Each keeps its accessible name and
tooltip. Rows without icons keep their titles. Omit the section heading on short rails.
