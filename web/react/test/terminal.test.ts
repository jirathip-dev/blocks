import { deepStrictEqual, ok, strictEqual } from "node:assert/strict";
import { after, before, test } from "node:test";
import { webkit } from "playwright";
import { shot } from "../../shot/shot.ts";

import { SCRIPT, screen } from "../../test/kind/terminal.ts";

let browser;
before(async () => (browser = await webkit.launch()));
after(() => browser.close());

const SIZES = [
  ["390x844", false],
  ["1440x900", true],
];

for (const k of ["terminal", "terminal-watch"])
  for (const [size] of SIZES)
    test(`React draws the ${k} fixture at ${size} as the HTML renderer does, pixel for pixel, with no faults`, async () => {
      const [html, react] = await Promise.all(["html", "react"].map((adapter) => shot({ screen: screen(k), steps: [{ shot: { name: "s" } }], size, adapter, check: true, browser })));
      deepStrictEqual(react.faults, []);
      ok(react.pngs.s.equals(html.pngs.s), `${k} at ${size}: the React shot differs from the HTML one`);
    });

const play = (k, size) => shot({ screen: screen(k), steps: SCRIPT(k === "terminal" ? "term" : "watch"), size, adapter: "react", browser });

for (const [size, wide] of SIZES)
  test(`at ${size} the React terminal sends its fit, what is typed, keys with modifiers and a paste as the ADR's events, each in one type action of its block`, async () => {
    const { report } = await play("terminal", size);
    ok(report.sent.length > 1, JSON.stringify(report.sent));
    for (const a of report.sent) deepStrictEqual([a.screen, a.block, a.action], ["s", "term", "type"]);
    const events = report.sent.flatMap((a) => a.values.events);
    const [first, , fit] = events;
    strictEqual(first?.on, "resize");
    strictEqual(first.rows, 24);
    ok(wide ? first.cols > 60 : first.cols < 60, JSON.stringify(first));
    deepStrictEqual(fit, { on: "resize", cols: first.cols, rows: first.rows });
    deepStrictEqual(events, [
      first,
      { on: "focus" },
      fit,
      { on: "text", text: "ls" },
      { on: "key", key: "enter" },
      { on: "key", key: "c", ctrl: true },
      { on: "key", key: "up", shift: true },
      { on: "paste", text: "echo one\necho two" },
      { on: "text", text: "d" },
    ]);
  });

test("a read-only React terminal draws as the HTML one does, with no text box, and sends nothing typed, pressed, pasted or sized", async () => {
  const steps = [{ shot: { name: "start" } }, ...SCRIPT("watch")];
  const [html, react] = await Promise.all(["html", "react"].map((adapter) => shot({ screen: screen("terminal-watch"), steps, size: "390x844", adapter, browser })));
  ok(react.pngs.start.equals(html.pngs.start), "the React read-only terminal differs from the HTML one");
  deepStrictEqual(react.report.sent, []);
  deepStrictEqual(react.report.dropped.sort(), ["key c", "key enter", "key up", "paste watch", "type watch", "type watch"]);
});
