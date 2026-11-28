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
}
