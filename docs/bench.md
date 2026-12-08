# The 200-row bench

The same 200-row screen built three ways (blocks, React, topcoat), measured in the headless harness's WebKit.
This is owner decision q2111. It is not a CI gate: blocks' perf gates stay its own budgets
(`crates/blocks/tests/perf.rs`). CI only checks that `bench/` builds (the `local/bench` gate). The public site shows
only blocks' own numbers, from `docs/bench-blocks.json`. Nothing from the named comparison goes there.

`just bench` builds everything and runs `bench/run.js`. It writes `bench/results.json` (every target) and
`docs/bench-blocks.json` (blocks only), and prints the tables below.

## Profiles

One run measures every target on both profiles. `PROFILES` in `bench/run.js` holds these values, the run prints them
in its header and `bench/results.json` records them under `profiles`.

- **desktop**: WebKit, no CPU slowdown, loopback with no throttling.
- **phone**: Chromium with a 4× CPU slowdown (`Emulation.setCPUThrottlingRate`; WebKit has no CPU throttle), on a
  Slow 4G network: 150 ms round trip, 1.6 Mbps down, 750 kbps up. A proxy in front of each server delays every chunk
  by half the round trip each way and paces it to the bandwidth, so page loads, event streams and posts are all
  throttled alike. Memory and script size are measured on desktop only.

## What is measured

Each target serves the same screen: a title and 200 rows. Each row has a title, a subtitle and a value. Every page
loads `web/dist/blocks.css` and uses the same row markup, so layout costs the same everywhere.

- **blocks**: `bench/src/bin/blocks.rs`, a std-only server on `Shelf`. Its page is `mount` from `web/dist/blocks.js`
  with a one-screen layout. An update rebuilds the whole screen and calls `Shelf::put`. The diff frame goes out on
  the event stream.
- **react-csr / react-ssr**: React and react-dom 19.3.1, a production esbuild bundle with keyed, memoised rows
  (`bench/react/`). Client-rendered fetches `/rows` after the bundle loads. Server-rendered uses `renderToString`
  and then `hydrateRoot`. An update is a `POST` whose answer is the whole list, the common refetch pattern. A React
  app with its own patch protocol would send less.
- **topcoat**: topcoat 0.11.0 (the version the chat app pins), `bench/src/bin/topcoat.rs`. The rows are a shard, as the
  runtime guide recommends. An update calls a procedure that changes the rows, then increments a revision signal,
  so the shard renders again on the server. This is the pattern of topcoat's own todo template.

Before measuring, the runner checks that all four pages draw the same 200 rows: the same count and the same title,
subtitle and value text. It stops if they differ.

The measures, each the median of 10 runs with min–max in brackets:

- **first paint**: ms from navigation start to the frame after all 200 rows are in the DOM. Cold uses a fresh
  browser context. Warm reloads in a context that has loaded the page once, with scripts cached.
- **update**: ms from the trigger in the page to the DOM showing the change (a MutationObserver sees the
  change's text). Three kinds: one row changed, one row inserted, 20 rows changed. Two warm-up rounds come first.
  Updates are 150 ms apart (see "Where blocks loses").
- **bytes per update**: response and stream bytes the page received for that update, uncompressed, headers left out.
- **script, gzipped**: every script the page loads, gzipped at level 9.
- **memory**: RSS of the page's WebContent process after 1,000 updates (one, insert and twenty in turn, so the
  list ends at 533 rows), in a fresh browser for each run. WebKit has no `performance.memory`. On macOS its
  WebContent processes are XPC services, not children of the browser, so the runner takes the new WebContent
  process that used the most CPU. That skips WebKit's idle prewarmed spare.

All three servers run on the same machine as the browser, over loopback (through the throttling proxy on the
phone profile). WebKit rounds `performance.now()` to
1 ms here, so update differences under 2 ms are noise.

## Machine and versions

- Run 2026-12-07 on an Apple M6, 12 cores, 32 GB, macOS 27.2 (Darwin 27.2.0)
- WebKit 26.6 and Chromium 153.0.8010.12 (Playwright 1.63.0), Node 24.22.2
- React 19.3.1, react-dom 19.3.1 (`bench/package-lock.json`)
- topcoat 0.11.0, topcoat-cli 0.11.0 (`bench/Cargo.lock`)

## Results

Desktop:

| measure | blocks | react-csr | react-ssr | topcoat |
|---|---|---|---|---|
| first paint, cold (ms) | 30.0 (22.0–49.0) | 33.0 (22.0–55.0) | 27.0 (20.0–32.0) | 16.5 (12.0–22.0) |
| first paint, warm (ms) | 16.5 (13.0–30.0) | 17.5 (15.0–30.0) | 27.5 (20.0–43.0) | 9.0 (8.0–16.0) |
| one row changed (ms) | 3.5 (2.0–6.0) | 4.5 (2.0–6.0) | 3.0 (2.0–7.0) | 5.0 (4.0–11.0) |
| one row inserted (ms) | 3.0 (3.0–21.0) | 3.5 (2.0–5.0) | 3.5 (2.0–9.0) | 5.0 (4.0–13.0) |
| 20 rows changed (ms) | 13.5 (6.0–40.0) | 3.5 (2.0–38.0) | 3.0 (2.0–11.0) | 5.0 (5.0–14.0) |
| bytes, one row changed | 93 (89–93) | 13497 (12844–14075) | 13497 (12844–14075) | 44441 (43119–45690) |
| bytes, one row inserted | 171 (167–171) | 13561 (12906–14139) | 13561 (12906–14139) | 44654 (43329–45903) |
| bytes, 20 rows changed | 1140 (1124–1149) | 13624 (12976–14188) | 13624 (12976–14188) | 44717 (43399–45952) |
| script, gzipped (bytes) | 89566 | 69009 | 69009 | 15159 |
| memory after 1,000 updates (MB) | 461 (458–468) | 359 (232–409) | 402 (318–439) | 759 (755–778) |

Phone:

| measure | blocks | react-csr | react-ssr | topcoat |
|---|---|---|---|---|
| first paint, cold (ms) | 2109.5 (2034.5–2317.5) | 1842.7 (1763.5–2022.6) | 1185.1 (1158.8–1263.7) | 1291.5 (1212.9–2014.4) |
| first paint, warm (ms) | 245.8 (209.9–347.6) | 474.9 (430.4–562.8) | 497.5 (478.7–603.5) | 654.0 (402.5–2438.8) |
| one row changed (ms) | 211.9 (193.4–268.9) | 235.2 (231.5–257.2) | 239.2 (231.7–304.0) | 720.3 (582.3–1065.4) |
| one row inserted (ms) | 195.1 (163.4–388.9) | 238.8 (229.8–300.7) | 255.5 (234.4–285.7) | 726.0 (591.2–1436.8) |
| 20 rows changed (ms) | 332.8 (231.2–486.7) | 236.9 (229.8–256.9) | 254.5 (232.9–308.2) | 680.6 (585.8–1181.3) |
| bytes, one row changed | 93 (89–93) | 13497 (12844–14075) | 13497 (12844–14075) | 44441 (43119–45690) |
| bytes, one row inserted | 171 (167–171) | 13561 (12906–14139) | 13561 (12906–14139) | 44654 (43329–45903) |
| bytes, 20 rows changed | 1140 (1124–1149) | 13624 (12976–14188) | 13624 (12976–14188) | 44717 (43399–45952) |

`crates/blocks/tests/perf.rs` prints blocks' cold and warm first paint on both profiles from `docs/bench-blocks.json`
as tracked numbers: they never fail the perf gate.

## BlocksUI launch to first row

`swift/Tests/BlocksTests/LaunchTests.swift` prints these as tracked numbers on every `swift test`: they never fail a
gate. Each run starts a fresh `Replica`, restores from `SavedScreens` and draws the same 200-row screen with
`Snapshot` until row `r0` is in the tree. Cold has no saved screen and waits for `hello` and the sync answer; warm
draws the saved screen before the stream answers. Normal is loopback with no wait. Throttled models the phone
profile: two 150 ms round trips plus the answer's bytes at 1.6 Mbps for cold, and the measured CPU time times 4.
The draw is the headless snapshot (tree and PNG included), so it dominates and runs vary by ±30%.

| launch to first row (median of 3, 2026-12-07) | cold | warm |
|---|---|---|
| normal (ms) | 441.6 | 342.4 |
| throttled (ms) | 1878.6 | 1794.9 |

## Where blocks wins

- **Bytes per update**: 93 bytes for one changed row, against 13.5 KB for React and 44 KB for topcoat. Only the
  changed row travels, as a row op. The other two resend the list: React as JSON, topcoat as the shard's HTML plus
  the procedure call.
- **One-row update time on the phone**: 212 ms against React's 235–239 ms and topcoat's 720 ms; on desktop it is
  level with React within the 1 ms resolution.
- **Warm first paint on the phone**: 246 ms, about half of React's and well under topcoat's 654 ms, since blocks draws
  the copy the shell keeps from the last visit.

## Where blocks loses

- **Cold first paint**: last on the phone (2110 ms against server-rendered React's 1185 ms and topcoat's 1292 ms) and
  behind topcoat and server-rendered React on desktop. Both of those put the rows in the first HTML. blocks opens
  its stream, syncs the key and only then draws, so it pays an extra round trip before the first row.
- **Warm first paint on desktop**: topcoat is faster (9.0 ms against 16.5 ms).
- **20 rows changed**: slower than React on both profiles (13.5 ms against 3.5 ms on desktop).
- **Script size**: 89.6 KB gzipped, more than React's 69.0 KB and topcoat's 15.2 KB.
- **Memory**: 461 MB, above both React builds (359 and 402 MB), well under topcoat (759 MB). The shell also writes
  each screen to localStorage on every update.
- **Bursts**: the patcher queues ops and draws them on the next animation frame (`web/src/patch.ts`), so updates
  that land within one frame draw together. The timed updates here are 150 ms apart, well over a frame, so each
  draws on its own. React and topcoat draw each update as soon as it lands.

## Not measured

- Compressed transfer: no server compresses its answers here.
- Request bytes (the browser's sync, procedure and signal bodies): only bytes received are counted.
- Rune is not in this benchmark and is not adopted.
