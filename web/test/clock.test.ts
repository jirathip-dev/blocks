import { deepStrictEqual, notDeepStrictEqual } from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { webkit } from "playwright";
import { NOW } from "../shot/clock.ts";
import { shot } from "../shot/shot.ts";

const browser = await webkit.launch();
test.after(() => browser.close());
const working = { type: "composer", id: "say", action: "say", placeholder: "message the team", working: { since: "2026-01-01T08:59:55Z" } };
const screen = (...blocks) => ({ type: "screen", id: "clock", title: "Clock", blocks });
const fixture = (name) => JSON.parse(readFileSync(new URL(`../../fixtures/blocks/${name}.json`, import.meta.url), "utf8"));
const png = async (o) => (await shot({ browser, ...o })).pngs.shot;
const minute = "2026-01-01T09:01:00Z";

test("a fixture with no clock is drawn at the one fixed time, never the wall clock: two runs are byte-identical", async () => {
  const ages = screen(working, { type: "stat", id: "up", label: "Up", value: { since: "2026-01-01T08:58:00Z", label: "up {}" } });
  const [first, second] = [await png({ screen: ages }), await png({ screen: ages })];
  deepStrictEqual(first, second);
  deepStrictEqual(first, await png({ screen: ages, clock: { now: NOW } }));
  notDeepStrictEqual(first, await png({ screen: ages, clock: { now: minute } }));
});

for (const adapter of ["html", "react"])
  test(`${adapter}: a running timer shot at two offsets draws each offset's frame, the later one as drawn fresh at that time`, async () => {
    const s = screen(working);
    const run = await shot({ browser, adapter, screen: s, steps: [{ shot: { name: "start" } }, { clock: { ms: 60000 } }, { shot: { name: "minute" } }] });
    deepStrictEqual(run.pngs.start, await png({ adapter, screen: s }));
    deepStrictEqual(run.pngs.minute, await png({ adapter, screen: s, clock: { now: minute } }));
    deepStrictEqual(run.pngs.minute, await png({ adapter, screen: s, clock: { now: NOW, elapsed: 60000 } }));
    notDeepStrictEqual(run.pngs.start, run.pngs.minute);
  });

test("a toast fixture draws the same frame in 10 runs out of 10", async () => {
  const runs = [];
  for (let i = 0; i < 10; i++) runs.push(await png({ screen: fixture("toast") }));
  for (const r of runs) deepStrictEqual(r, runs[0]);
});
