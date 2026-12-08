# The guard: `blocks check`

`blocks check` lints an app's screens from its seeded fixture files and fails only on new errors in the fixtures a
branch changed, against a baseline per fixture that can only shrink. Every finding names its rule, the block by its
ids, what was measured and the fix. The design is `docs/architecture/guard/` (#79); this page is how to use it.

| Area | What it holds |
|---|---|
| [Set it up](guard/setup.md) | the bin, `.blocks/guard.json` and its keys, the screen fixtures |
| [The commands](guard/commands.md) | each `blocks check` flag, the exit codes, what it checks |
| [The ratchet](guard/ratchet.md) | the ignore and baseline files, escape hatches, what fails beside a new error |
| [In CI](guard/ci.md) | the CI step, and how this repo checks itself |
| [Catalogs](guard/catalogs.md) | holding a screen a host did not write to a catalog |
| [The harness](guard/harness.md) | `blocks-shot`, `blocks-snap` and the fixed clock |
| [A raw-UI ban](guard/raw-ui.md) | an `arch.toml` ban that keeps hand-built UI out |
| [Renderer parity](guard/parity.md) | blocks' own test that every renderer reads every field |

Every rule, what it fires on and its fix: [the rule table](../skill/blocks/rules.md).
