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
- `.gatekeeper/gates/`, blocks' own: fast PR checks (`test`, `gen`, `guard`, `no-egui`, `for-apps`, `package`,
  `targets`, `web` pure-JS + `fast-check`, `react` `fast-check` + 1-screen WebKit smoke, `law-*` Kani proofs, and on
  the macOS `apple` leg `swift-lint`, `swift-test`, `swift-plan`) plus `when = "nightly"` gates (`perf`, `soak`,
  `web-browser`, `react-browser`, `client`, `compat`, `bench-build`, `desktop`, `egui-demo`, `guard-sweep`, `pages`,
  `scan-perf`, `sim`, and `swift-{glance,ios,snap,stress,watch}`)
- `just sim 2000`: random op sequences on random screens, then one seeded corpus through Rust, TS and Swift; also run
  nightly (`.gatekeeper/gates/sim.toml`)

## Outside the gate runner

- `just swift`: the Swift package on a macOS host.
- The fleet tool's pipelines in `.drover/pipelines/`: release & ops only (`release.toml` on merge into `main`; see
  `docs/consume.md`). All code checks, tests, sweeps and benchmarks live in `.gatekeeper/gates/`.
- `.gitlab-ci.yml`: the mirror's jobs — `release-npm` on a tag (publishing to npm on a GitLab-hosted runner),
  `release-crates` on a tag (publishing to crates.io) and `deploy-site` on `staging` (both on the `mini` shell runner,
  `tags: [mini]`, using the host's `node`/`npm` and `rustup`), plus scheduled `nightly-local` / `nightly-web` jobs
  running `./.gatekeeper/run check --nightly --all` on `staging`.

What each gate costs: [gates-timing.md](gates-timing.md).
