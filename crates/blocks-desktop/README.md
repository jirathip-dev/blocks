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

For a Screen with start and end side sections, pass
`Desktop::default().panes(80, 220, 360).icon_rail()`. These values are the requested
start width, end width and maximum scroll height in points. Give the host enough
room for the full-width footer below the scroll area and avoid an additional scrolling wrapper.
With a footer, all panes reserve the same height even when search narrows the results to a single row.
The pane layout requires at least 480 points after gaps, with at least 180 points for the main pane.
If the requested layout cannot fit, Blocks uses the standard columns or narrow layout.
Use icon figures on simple tappable start rows. Each keeps its accessible name and
tooltip. Rows without icons keep their titles. Omit the section heading on short rails.

### Chat drawers

Use `Kit::new(look).terminal_drawer()` for a dedicated, height-bounded stage. Pass a live
`Terminal` directly or put it last in a screen below the toolbar. Give the stage the panel's
remaining space and let the terminal own scrolling. Supply the complete grid, cursor and history.
The renderer skips unused trailing rows and sends the fitted dimensions through the usual resize
events. The default kit retains its framed 24-row viewport.

For HTML and React, put `data-terminal-drawer` on the height-bounded host container wrapping
`<BlocksView>` or `mount()`. A box composer can use `add.menu` for its plus button. For an
app-owned picker, set `acts.model` and give the chip an empty `all` list. Its action carries the
chip name in `values.open`. A nonempty list keeps the built-in choices.
