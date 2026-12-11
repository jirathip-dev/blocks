# CI: the gates and the pipelines

The detail behind the README's gates summary: what `./.gatekeeper/run check` runs, and the pipelines that run outside it.

## The gate runner

`./.gatekeeper/run check` (or `just check`) runs every gate. It is the same command as CI's `gates / done` check and
the fleet tool's done check on a lane. The wrapper fetches the pinned gatekeeper (`.gatekeeper/config.toml`), so only
the repo's toolchains are needed: Rust, node 24 and WebKit for the web gates. `./.gatekeeper/run list` names them;
`--gate <id>` reruns one.

- gatekeeper's packs: `core` (pin, arch-check on `.drover/arch.toml`, the rules file, actionlint, the dependency list
  in `.gatekeeper/deps.toml`), `rust` (fmt, clippy pedantic and the banned APIs, the lint floor and its fixtures,
  cargo-deny) and `ts` (tsc strict, oxlint, knip; their old findings in `.gatekeeper/baseline/`, which only shrinks)
- `.gatekeeper/gates/`, blocks' own: `test`, `gen` (in CI; core/arch runs the generator on a lane), `guard`
  (`blocks check`), `perf` and `soak` in release, `no-egui` (the `blocks` crate's tree), `for-apps`, `package` (one
  version, the npm tarball's and the crates' files against `ci/package/`, publint and attw), `web` (`web/lint.mjs`,
  the node tests, the lint fixtures, the token baseline), `react` (the adapter's contract) and, on the macOS `swift`
  leg in CI only, `swift-lint`, `swift-test`, `swift-snap`, `swift-plan` and `swift-stress`
- `just sim 2000`: random op sequences on random screens, then one seeded corpus through Rust, TS and Swift; also run
  nightly (the `sim` pipeline)

## Outside the gate runner

- `just swift`: the Swift package on a macOS host.
- The fleet tool's pipelines in `.drover/pipelines/`: `release` (each merge into main; see `docs/consume.md`) plus
  scheduled nightly ops (`sim`, `guard`). Heavy code verification (`compat`, `bench-build`, `desktop`, `egui-demo`,
  `pages`, `scan-perf`, `perf`, `soak`, `client`, `react`, `swift-*`) lives in `.gatekeeper/gates/` with
  `when = "nightly"`.
- `.gitlab-ci.yml`: the mirror's jobs, `pages` on staging and `release` on a tag (publishing to npm and crates.io).

What each gate costs: [gates-timing.md](gates-timing.md).
