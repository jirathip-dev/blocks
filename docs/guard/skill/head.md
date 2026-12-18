---
name: blocks
description: Build a blocks screen as data: the kinds and their fields, the guard's rules, and example screens that pass them. Use it when writing or changing a screen.
---

# blocks

A screen is data: a `screen` or `modal` block of typed blocks, checked, then drawn by a renderer. Start a new screen from a page in `examples/` (each has no guard finding), build it from the kinds below, keep it clear of the rules in `rules.md`, check static fixtures with `blocks check`, verify zero-loss refactors with `blocks inventory <source>` + `blocks check --contract <before.inventory.json>`, or crawl a live mounted app shell in WebKit (`1440×900` and `390×844`) with `blocks check --app <url> [--max-routes <n>] [--skip <pattern>] [--shots <dir>] [--json] [--no-schema]`. Setting up and reading the guard: `docs/guard.md` and `docs/guard/commands.md` in the blocks repo.

For navigation changes, read the Navigation section of `rules/delivery-gate.md`. Use the pinned layout contract and the app's theme. Keep hover, pinning, keyboard access and safe areas in Blocks. Record desktop and phone evidence with the handoff.
