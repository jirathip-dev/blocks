# The docs

Start with the repo's [README](../README.md). The files here, then the folders.

## Files

- [schema.md](schema.md): the wire schema, its generated outputs and the versioning rule; `schema/` holds its parts
  (blocks, behaviours, gestures, the stream, generated files, versioning).
- [consume.md](consume.md): how an app installs, pins and upgrades blocks; an index over [consume/](consume/):
  install, npm, Swift, releases, registry setup and compatibility.
- [client-built.md](client-built.md): building screens in the app's own Rust, with no server.
- [guard.md](guard.md): `blocks check`; an index over [guard/](guard/): setup, commands, the ratchet, CI, catalogs, the
  harness, a raw-UI ban and renderer parity. The rules and their fixes are in `skill/blocks/rules.md`.
- [theme.md](theme.md): the colour tokens, the gate and the built-in default.
- [extending.md](extending.md): what an app does when blocks lacks a look.
- [fields.md](fields.md): form fields and their types.
- [glance.md](glance.md): the `glance` block (a Live Activity, a widget, a notch window).
- [model.md](model.md): screens written by a model: catalogs, the reader, the prompt and the evals.
- [headless.md](headless.md): the headless harness's frame timing, batching and motion.
- [desktop.md](desktop.md): the desktop renderer and its harness.
- [bench.md](bench.md): the 200-row bench against React and topcoat.
- [ci.md](ci.md): the gates and the pipelines; [gates-timing.md](gates-timing.md): what each gate costs.
- [deps.md](deps.md): the direct dependency allow-list and the bench dev tools.
- [release-history-rewrite.md](release-history-rewrite.md): rewriting history before the public mirror.

## Folders

- [schema/](schema/): the parts of the wire schema `schema.md` links.
- [architecture/](architecture/): one folder per decision record (ADR), with its data shapes and boundaries;
  [architecture/blocks/](architecture/blocks/README.md) is the founding one.
- [design/](design/): one folder per approved UI design: a README mapping each decision to its renders.
