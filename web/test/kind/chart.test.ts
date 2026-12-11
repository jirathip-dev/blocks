import { deepStrictEqual, ok } from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { webkit } from "playwright";

const BASE = "http://blocks.test/";
const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
const fixture = (name) => JSON.parse(read(`../../../fixtures/blocks/${name}.json`));
const page = `<!doctype html><meta charset=utf-8><link rel=stylesheet href=blocks.css><body><div id=root></div><script type=module>import * as B from "./blocks.js"; window.B = B;</script>`;

function boot(blocks) {
  const B = window.B;
  const ctx = { screen: "s", act: async () => true, tap: () => {}, open: new Set(), theme: B.plain, store: { get: () => null, put: () => {} }, held: new Map(), view: new Map() };
  document.getElementById("root").replaceChildren(B.render({ type: "screen", id: "s", blocks }, ctx));
}

let browser;
before(async () => (browser = await webkit.launch()));
after(() => browser.close());

async function open(blocks, width) {
  const p = await browser.newPage({ viewport: { width, height: 900 } });
  await p.route("**/*", (r) => {
    const at = r.request().url().slice(BASE.length);
    if (at === "") return r.fulfill({ body: page, contentType: "text/html" });
    if (at === "blocks.js" || at === "blocks.css") return r.fulfill({ body: read(`../../dist/${at}`), contentType: at.endsWith(".css") ? "text/css" : "text/javascript" });
    return r.fulfill({ status: 404 });
  });
  await p.goto(BASE);
  await p.waitForFunction(() => window.B);
  await p.evaluate(boot, blocks);
  return p;
}

const sales = (currency) => ({
  type: "chart", id: currency, title: "Sales", chart: "bar", x: ["2024-01", "2024-02"], format: "money", currency, selected: "2024-01",
  series: [{ name: "Sales", values: [1_250_000, 845_000] }],
});

const cash = () => ({
  type: "chart", id: "cash", title: "Monthly cash flow", chart: "combo",
  x: ["2026-01", "2026-02", "2026-03", "2026-04", "2026-05", "2026-06"],
  format: "money", currency: "THB", selected: "2026-04",
  series: [
    { name: "Revenue", values: [820_000, 740_000, 620_000, 680_000, 880_000, 940_000] },
    { name: "Balance", as: "line", tone: "bad", values: [250_000, 80_000, -180_000, -320_000, -140_000, 120_000] },
  ],
});

for (const width of [1440, 390]) {
  test(`a money chart writes its currency's sign, else its code, scaled to K and M, at ${width}`, async () => {
    const p = await open([sales("USD"), sales("JPY"), fixture("chart-targets")], width);
    const legend = (id) => p.$eval(`[data-id="${id}"] .chl b`, (b) => b.textContent);
    deepStrictEqual([await legend("USD"), await legend("JPY")], ["$1.3M", "JPY 1.3M"]);
    const points = await p.$$eval('[data-id="targets"] .chq', (qs) => qs.map((q) => q.getAttribute("aria-label")));
    ok(points.includes("Target, Jun 2026: $1.25M"), points.join(" | "));
    ok(!(await p.textContent("#root")).includes("฿"), "no baht on a USD or JPY chart");
    await p.close();
  });

  test(`a combo chart with negative line values extends its y axis below zero with a zero line and keeps every mark inside the plot at ${width}`, async () => {
    const p = await open([cash(), { type: "text", id: "after", text: "Next block" }], width);
    const got = await p.evaluate(() => {
      const box = (sel) => {
        const r = document.querySelector(sel)?.getBoundingClientRect();
        return r ? { top: r.top, bottom: r.bottom, left: r.left, right: r.right } : null;
      };
      const ticks = Array.from(document.querySelectorAll('[data-id="cash"] .chy span')).map((s) => s.textContent ?? "");
      const bars = Array.from(document.querySelectorAll('[data-id="cash"] .chp rect.s')).map((e) => {
        const r = e.getBoundingClientRect();
        return { top: r.top, bottom: r.bottom };
      });
      return {
        ticks,
        bars,
        plot: box('[data-id="cash"] .chp'),
        path: box('[data-id="cash"] .chp path.s'),
        zero: box('[data-id="cash"] .chp line.base'),
        dot: box('[data-id="cash"] .chp .chd'),
        after: box('[data-id="after"]'),
      };
    });
    ok(got.ticks.some((t) => t.startsWith("-")), `expected a negative y tick, got ${JSON.stringify(got.ticks)}`);
    ok(got.ticks.includes("฿0"), `expected a zero y tick, got ${JSON.stringify(got.ticks)}`);
    ok(got.plot && got.path && got.zero && got.dot && got.after, `missing chart elements: ${JSON.stringify({ plot: !!got.plot, path: !!got.path, zero: !!got.zero, dot: !!got.dot, after: !!got.after })}`);
    ok(got.zero.top > got.plot.top + 1 && got.zero.top < got.plot.bottom - 1, `zero line ${JSON.stringify(got.zero)} must sit inside plot ${JSON.stringify(got.plot)}`);
    ok(got.path.top >= got.plot.top - 2 && got.path.bottom <= got.plot.bottom + 2, `line path ${JSON.stringify(got.path)} must stay inside plot ${JSON.stringify(got.plot)}`);
    ok(got.dot.top >= got.plot.top - 5 && got.dot.bottom <= got.plot.bottom + 5, `selected dot ${JSON.stringify(got.dot)} must stay inside plot ${JSON.stringify(got.plot)}`);
    ok(got.path.bottom < got.after.top, `line path ${got.path.bottom} must not draw over next block ${got.after.top}`);
    ok(got.bars.length === 6, `expected 6 bars, got ${got.bars.length}`);
    for (const bar of got.bars) {
      ok(bar.top >= got.plot.top - 1 && bar.bottom <= got.zero.top + 2, `bar ${JSON.stringify(bar)} must sit inside plot above zero ${JSON.stringify(got.zero)}`);
    }
    await p.close();
  });
}
