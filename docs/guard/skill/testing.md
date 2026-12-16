# Testing a screen in Rust

List `blocks` under `[dev-dependencies]` with `features = ["testing"]`; the feature is off in normal and wasm builds and adds no dependency. `tree(&screen)` reads a screen as web's `tree.ts` does: `has(id)` then `kind`, `value`, `role` and `named`, and `gate(app_kinds)` fails listing every guard finding. `answer(&answer)` holds an app's answer to `ops` and `toast`. Each failure names the block's id and what it found.
