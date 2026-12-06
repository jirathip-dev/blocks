import { deepStrictEqual, ok, strictEqual } from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { webkit } from "playwright";
import { shot } from "../../shot/shot.ts";

const block = (k) => JSON.parse(readFileSync(new URL(`../../../fixtures/blocks/${k}.json`, import.meta.url), "utf8"));
const screen = (k) => ({ type: "screen", id: "s", title: "Terminal", blocks: [block(k)] });
const SCRIPT = (id) => [
  { clock: { ms: 300 } },
  { type: { id, text: "ls" } },
  { key: { id, key: "enter" } },
  { key: { id, key: "c", ctrl: true } },
  { key: { id, key: "up", shift: true } },
  { paste: { id, text: "echo one\necho two" } },
  { frame: { k: "s", from: 1, rev: 2, ops: [{ op: "paint", id, rows: [{ at: 2, runs: [{ text: "Cargo.toml", fg: 2 }] }], cursor: { row: 3, col: 0 } }] } },
  { type: { id, text: "d" } },
  { key: { id, key: "esc", via: "row" } },
];

let browser;
before(async () => (browser = await webkit.launch()));
after(() => browser.close());

const play = (k, size) => shot({ screen: screen(k), steps: SCRIPT(k === "terminal" ? "term" : "watch"), size, browser });
const resize = (cols, rows) => ({ on: "resize", cols, rows });

for (const [size, wide] of [["390x844", false], ["1440x900", true]])
  test(`at ${size} the terminal sends its fit, what is typed, keys with modifiers and a paste as the ADR's events, each in one type action of its block`, async () => {
    const { report } = await play("terminal", size);
    ok(report.sent.length > 1, JSON.stringify(report.sent));
    for (const a of report.sent) deepStrictEqual([a.screen, a.block, a.action], ["s", "term", "type"]);
    const events = report.sent.flatMap((a) => a.values.events);
    const [first, , fit] = events;
    strictEqual(first?.on, "resize");
    strictEqual(first.rows, 24);
    ok(wide ? first.cols > 60 : first.cols < 60, JSON.stringify(first));
    deepStrictEqual(fit, resize(first.cols, first.rows));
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
    deepStrictEqual(report.dropped, ["key esc"]);
  });

test("a read-only terminal draws no text box and sends nothing typed, pressed, pasted or sized", async () => {
  const { report } = await play("terminal-watch", "390x844");
  deepStrictEqual(report.sent, []);
  deepStrictEqual(report.dropped.sort(), ["key c", "key enter", "key esc", "key up", "paste watch", "type watch", "type watch"]);
});
