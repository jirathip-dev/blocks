# The guard: the harness

`blocks-shot --plan <file>` draws every run of a `Plan` in one WebKit launch, writes `<out>/<run>/<shot>.png`,
`.tree.json` and `report.json`, and every `Seen` in `<out>/seen.json`; it exits 0 when it drew every run, 2 when it
could not. `report.json`'s `sent` is held to the actions the walk declared, so both harnesses are checked the same way;
`render/console` is a console error or an uncaught exception in the page. A probe is one file in `web/shot/probe/`, named for its rule, found by reading the folder; each has a bad
fixture in `fixtures/guard/bad/render/` (a screen and its CSS) or `fixtures/guard/bad/css/`. `--check` draws one
screen and prints the `Seen`s of the rules it has always held (`render/tree` against `--expect`, `no-size`,
`overflow`, `overlap`, `no-name`) as lines.

`blocks-snap --plan <file>` takes the same plan in SwiftUI and reports the seven rules it can measure (`no-name`,
`no-size`, `overflow`, `overlap`, `render/truncated`, `render/clipped-text` and `render/tap-target`); a plan's `css`
and `scripts` are web only. An app with its own kinds, styles or look calls `Snapshot.plan(plan) { run, screen, size
in … }` from `BlocksSnapshot` in its own bin and lists that bin in `harness`. Run it nightly first and move it onto
UI-path PRs once its real time is known.

## The clock

Every run is drawn at a fixed time, never the wall clock. A plan run's `clock` names it: `now` (an ISO 8601 time)
and an optional `elapsed` in ms that runs on the clock after the first paint; with no `clock` a harness draws at
the one default, `2026-01-01T09:00:00Z`, which `blocks check` writes into every run. A `{"clock": {"ms": 60000}}`
step moves the clock on: due timers fire and the drawn time moves with it, with no sleep. `--explore` moves it
1000 ms before each step's shot. In WebKit `Date` is fixed at `now`; a run with an `elapsed` or a `clock` step
also freezes timers and animation frames from the first paint, so they move only on the clock. Each shot finishes
the CSS transitions and animations under way and holds a looping one at its start. In SwiftUI,
`Snapshot(screen).clocked(PlanClock(now: …, elapsed: …))` draws at that time (`Snapshot.plan` reads the run's
`clock`); `Look(still:)` still turns motion off. The renderers read the time only through the clock
(`web/src/core/clock.ts`, the `fixedNow` environment value in SwiftUI): `web/lint.mjs` refuses `Date.now()`,
`new Date()` and `Date()` anywhere else in `web/src`, `web/react/src` and `swift/Sources/BlocksUI`.

### Fixture images

For web shots, set `"media": ["fixtures/media"]` in `.blocks/guard.json` and use
`/media/a.png` in a screen. The harness checks directories in order and serves
only image files inside their real paths. Without this setting, relative pictures
continue to resolve beside the screen. Include fixture directories in `inputs`
when image changes should redraw screens.
