# Gate timing (#509)

What the blocking check costs today, per gate, and what could move out of it. Nothing here changes a gate.

## How it was measured

- Command: `./.gatekeeper/run check --base "$(git merge-base HEAD staging)"`, the step of the CI pipeline's built-in `check`
  pipeline, at every PR head (gatekeeper 1.10.1, `host lane`, result cache off).
- Host: the fleet's main host (an Apple Silicon Mac), the only host that runs `check`. Gates run one after another.
- Source: the gatekeeper logs of the 63 `check` runs between 2026-12-04 15:49 and 2026-12-05 07:35 (the CI
  pipeline's `checks/blocks-<sha>-gates.log`), with each run's start and finish from the pipeline's run list.
  These were real PR heads, so nothing was run again just to measure, and the shared host took no extra load.
- Warm: a run on a cargo and npm cache dir that the CI pipeline had already used (33 green runs). Cold: the first run on a
  fresh cache dir (12 runs). The seconds are the medians that gatekeeper reports for each gate. Wall is the
  pipeline run's finish minus its start, so it also counts the clone, setup and waiting for a heavy slot.
- Runs skip a gate when no changed file matches its `paths`, so a PR's total depends on what it touches.

## Today's total

| case | gate seconds (median) | wall seconds (median) | runs |
|---|---|---|---|
| every gate in play (only perf and soak skipped), warm | **768** (12.8 min) | **803** (13.4 min) | 5 |
| sum of each gate's warm median | 784 (13.1 min) | | 33 |
| a Rust-only PR (web and react skipped), warm | 342 (5.7 min) | | 18 |
| any run, cold | 593 | 1459 | 12 |

Four gates take nearly 90% of the time (699 of 784 s): local/web, local/test, local/react and core/arch.

## Per gate

Warm and cold columns are median seconds; "-" means the gate never ran here. "No-op here" means the gate's script
exits at once unless `GATEKEEPER_HOST=ci`, and the CI pipeline's `check` runs as `host lane`. So these gates take 0 s and
catch nothing in the blocking check today. Their real cost would only show on a host with the Apple SDKs and
wasm32 target, and none has run them, so it was not cheap to get.

| gate | warm s | cold s | what it catches | proposal |
|---|---|---|---|---|
| local/web | 293.1 | 290.6 | web lint, node tests, blocks-shot --check of every fixture in WebKit at 390 and 1440, lint fixtures, the token baseline only shrinking | keep blocking; take in local/react (one `npm ci`, one WebKit start) |
| local/test | 187.1 | 163.8 | `cargo test --workspace --all-features`: unit, fixtures, the sim's fixed seeds, the guard rule table | keep blocking |
| local/react | 142.9 | 151.4 | the React adapter against fixtures/trees/react at 390 and 1440, then the frame in WebKit | merge into local/web; option B moves it to the merge pipeline, which would stop catching a React adapter break before merge |
| core/arch | 76.2 | 85.5 | layers, size limits, frozen files, the comment policy, and generated files matching `scripts/gen.sh` (run through `scripts/arch-gen.sh`) | keep blocking |
| local/bench | 26.3 | 61.5 | bench/ still builds (two servers, React bundle, runner) | move to nightly; would stop catching a blocks API change that breaks bench/ before merge (bench is never a gate on numbers) |
| rust/clippy | 25.4 | 31.2 | clippy, pedantic, the deny lints | keep blocking |
| rust/complexity | 11.0 | 11.6 | Rust function complexity | keep blocking |
| local/package | 6.7 | 6.2 | one version, tarball and crate file lists, publint, attw, the publish and release script tests | keep blocking (cheap) |
| local/guard | 3.8 | 3.5 | `blocks check` lint and ratchet on changed fixtures | keep blocking |
| rust/dead-code | 2.5 | 2.3 | unused pub items | keep blocking |
| rust/doctest | 2.2 | 1.7 | doc tests | keep blocking |
| ts/tsc | 2.1 | 2.1 | `tsc --strict` on web | keep blocking |
| rust/deny | 1.6 | 1.6 | licences, advisories, duplicate versions, sources | keep blocking |
| ts/knip | 0.7 | 0.6 | unused TS files and exports | keep blocking |
| core/hygiene | 0.6 | 0.6 | private names, home paths | keep blocking |
| rust/fmt | 0.4 | 0.3 | `cargo fmt --check` | keep blocking |
| local/for-apps | 0.3 | 0.2 | a For apps line on a PR touching ci/for-apps.paths | keep blocking |
| rust/bans | 0.3 | 0.3 | unwrap, `as`, unsafe and the other banned forms | keep blocking |
| ts/oxlint, ts/complexity | 0.2 each | 0.2 each | TS lint, TS complexity | keep blocking |
| local/no-egui | 0.1 | 0.0 | the blocks crate links no egui | keep blocking |
| core/duplication | 0.1 | 0.1 | copied code | keep blocking |
| core/actionlint, deps, docs, pin, pr-body, ratchet, rules, surface, test-health, test-sleeps; rust/build-shape, test-runner | 0.0 each | 0.0 each | workflows, the dependency allow-list, doc growth, the gatekeeper pin, PR body, ratchets, rules.md enforcers, public surface, test health and sleeps, crate shape, the test runner | keep blocking |
| local/gen | 0.0 (no-op here) | 0.0 | in CI, generated files match `scripts/gen.sh`; elsewhere core/arch already runs it | merge into core/arch; stops catching nothing on this host |
| local/client | 0.0 (no-op here) | - | demo/client tests, the wasm size ceiling, the page in WebKit | move to CI-only on a host with wasm32 (or the merge pipeline); today nothing catches it before merge |
| local/targets | 0.0 (no-op here) | - | the blocks crate builds for wasm32 and aarch64-apple-ios | merge with local/client (both need wasm32); today nothing catches it before merge |
| local/swift-test | 0.0 (no-op here) | - | the Swift package's tests, warnings as errors | move to CI-only on a macOS host with the Apple SDKs |
| local/swift-lint | 0.0 (no-op here) | - | the Swift token lint and its fixtures | merge into local/swift-test |
| local/swift-snap, swift-stress, swift-plan, swift-glance | 0.0 (no-op here) | - | blocks-snap: fixture trees at 390 and 1440, stress variants, the plan run, glance forms | merge into one blocks-snap gate (one `swift build --product blocks-snap`), CI-only beside swift-test |
| local/swift-ios, swift-watch | 0.0 (no-op here) | - | the library targets build for the iOS and watchOS simulators | move to nightly; would stop catching an OS-only API break before merge (nothing catches it today) |
| local/perf | - (needs a quiet host) | - | the hard perf budgets in release | move to nightly (it already never runs in the blocking check) |
| local/soak | - (needs a quiet host) | - | a stream's memory stays flat | move to nightly (it already never runs in the blocking check) |

## Target options for the blocking check

Totals are the sums of each gate's warm median when a PR has every gate in play. A PR that skips gates through
path filters costs less.

| option | target | gate set | warm total | stops catching before merge |
|---|---|---|---|---|
| A: today | about 13 min | every gate above | 784 s (13.1 min) | nothing new |
| B | 10 min | A without local/react (to the merge pipeline) and local/bench (to nightly); local/gen merged into core/arch | 615 s (10.2 min) | a React adapter break, a bench/ build break |
| C | 5 to 6 min | B without local/web's WebKit shots (to the merge pipeline); ts/tsc, ts/oxlint and the web lint stay | 322 s (5.4 min) plus the web lint | the above, and a web render or layout regression in any fixture |

Recommended: B. It keeps every check of the code that ships and the core renderer, and saves about 3 min a PR.
C halves the time again, but a web render regression would only show after merge into staging.

Under every option the Swift, client and targets gates stay what they are today: no-ops in the blocking check.
Making them run somewhere (a CI-only macOS leg, or nightly) is its own issue.
