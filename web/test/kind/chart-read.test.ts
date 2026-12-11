import { deepStrictEqual, ok, strictEqual } from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { webkit } from "playwright";
import { reactJs } from "../../shot/shot.ts";
import { defaultPair } from "../../src/gen/schemes.ts";
import { css } from "../../src/theme.ts";

const BASE = "http://blocks.test/";
const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
const PAGE =
  `<!doctype html><meta charset=utf-8><link rel=stylesheet href=blocks.css><style>${css(defaultPair.light)}</style>` +
  `<body><div id=root></div><script type=module>import * as B from "./blocks.js"; window.B = B;</script><script src=react.js></script>`;

const cash = {
  type: "chart", id: "cash", title: "Monthly cash flow", chart: "combo", tap: { action: "pick" },
  x: ["2026-01", "2026-02", "2026-03", "2026-04", "2026-05", "2026-06"], format: "money", currency: "THB", selected: "2026-04",
  series: [
    { name: "Revenue", values: [820_000, 740_000, 620_000, 680_000, 880_000, 940_000] },
    { name: "Balance", as: "line", tone: "bad", values: [250_000, 80_000, -180_000, -320_000, -140_000, 120_000] },
  ],
};
const one = { type: "chart", id: "one", title: "Sales", chart: "bar", x: ["2026-01", "2026-02"], series: [{ name: "Sales", values: [3, 4] }] };
const donut = { type: "chart", id: "mix", title: "Mix", chart: "donut", tap: { action: "pick" }, x: ["Web", "Shop", "Phone"], selected: "Shop", series: [{ name: "Orders", values: [50, 30, 20] }] };
const SCREEN = { type: "screen", id: "s", title: "Charts", blocks: [cash, one, donut] };

function boot(adapter) {
  const B = window.B;
  window.sent = [];
  const root = document.getElementById("root");
  const screen = { type: "screen", id: "s", title: "Charts", blocks: window.blocks };
  if (adapter === "react") window.R.boot(root, screen, { sent: (a) => (window.sent.push(a), true), dropped: () => {}, file: () => {} });
  else {
    const ctx = { screen: "s", act: async (a) => (window.sent.push(a), true), tap: () => {}, open: new Set(), theme: B.plain, store: { get: () => null, put: () => {} }, held: new Map() };
    root.replaceChildren(B.render(screen, ctx));
  }
}

let browser;
before(async () => (browser = await webkit.launch()));
after(() => browser.close());

async function open(width, adapter) {
  const page = await browser.newPage({ viewport: { width, height: 1400 } });
  await page.route("**/*", (r) => {
    const p = r.request().url().slice(BASE.length);
    if (p === "") return r.fulfill({ body: PAGE, contentType: "text/html" });
    if (p === "react.js") return r.fulfill({ body: reactJs(), contentType: "text/javascript" });
    if (p === "blocks.js" || p === "blocks.css") return r.fulfill({ body: read(`../../dist/${p}`), contentType: p.endsWith(".css") ? "text/css" : "text/javascript" });
    return r.fulfill({ status: 404 });
  });
  await page.goto(BASE);
  await page.waitForFunction(() => window.B && window.R);
  await page.evaluate((b) => (window.blocks = b), SCREEN.blocks);
  await page.evaluate(boot, adapter);
  return page;
}

const mid = (p) => p.$eval('[data-id="mix"] .mid', (e) => Array.from(e.children, (c) => c.textContent));
const box = (p, sel) => p.$eval(sel, (e) => {
  const r = e.getBoundingClientRect();
  return { left: r.left, right: r.right, top: r.top, bottom: r.bottom };
});

for (const adapter of ["html", "react"])
  for (const width of [1440, 390]) {
    test(`${adapter} at ${width}: a donut reads out the slice under the pointer, on its row or its arc, and goes back to the selection after`, async () => {
      const p = await open(width, adapter);
      deepStrictEqual(await mid(p), ["30", "Shop"]);
      await p.hover('[data-id="mix"] .chr >> nth=0');
      deepStrictEqual(await mid(p), ["50", "Web"]);
      await p.mouse.move(0, 0);
      deepStrictEqual(await mid(p), ["30", "Shop"]);
      const ring = await box(p, '[data-id="mix"] .ring');
      await p.mouse.move((ring.left + ring.right) / 2 - 4, ring.top + (ring.bottom - ring.top) * 0.1);
      deepStrictEqual(await mid(p), ["20", "Phone"], "the arc at the top-left is the last slice");
      strictEqual(await p.$$eval('[data-id="mix"] circle.on', (cs) => cs.length), 1, "the hovered arc thickens");
      await p.close();
    });

    test(`${adapter} at ${width}: a many-series chart floats a readout beside the hovered column with every series' value; one series floats none`, async () => {
      const p = await open(width, adapter);
      strictEqual(await p.$$eval(".chtip", (t) => t.length), 0);
      await p.hover('[data-id="cash"] .chc >> nth=1');
      const tip = await p.$eval('[data-id="cash"] .chtip', (t) => t.textContent);
      ok(tip.includes("Feb 2026") && tip.includes("Revenue") && tip.includes("฿740K") && tip.includes("Balance") && tip.includes("฿80K"), tip);
      const [t, col] = [await box(p, '[data-id="cash"] .chtip'), await box(p, '[data-id="cash"] .chc >> nth=1')];
      ok(Math.abs(t.left - col.right) < 12 && t.top >= col.top - 1, `the readout sits right of its column: ${JSON.stringify({ t, col })}`);
      await p.hover('[data-id="cash"] .chc >> nth=5');
      const [u, last] = [await box(p, '[data-id="cash"] .chtip'), await box(p, '[data-id="cash"] .chc >> nth=5')];
      ok(Math.abs(u.right - last.left) < 12, `past the middle it sits left of its column: ${JSON.stringify({ u, last })}`);
      await p.hover('[data-id="one"] .chc >> nth=0');
      strictEqual(await p.$$eval(".chtip", (t) => t.length), 0, "leaving drops it, and a one-series chart floats none");
      await p.close();
    });

    test(`${adapter} at ${width}: a tap on the selected bar or slice clears the selection without sending, and a tap on another sends it`, async () => {
      const p = await open(width, adapter);
      const pressed = () => p.$$eval('[data-id="cash"] .chc', (cs) => cs.map((c) => c.getAttribute("aria-pressed") === "true"));
      deepStrictEqual(await pressed(), [false, false, false, true, false, false]);
      await p.click('[data-id="cash"] .chc >> nth=3');
      deepStrictEqual(await pressed(), [false, false, false, false, false, false]);
      strictEqual(await p.$$eval('[data-id="cash"] .chb, [data-id="cash"] .chd', (e) => e.length), 0, "no band or dot is left");
      await p.click('[data-id="cash"] .chc >> nth=1');
      deepStrictEqual(await pressed(), [false, true, false, false, false, false]);
      await p.click('[data-id="mix"] .chr.sel');
      strictEqual(await p.$$eval('[data-id="mix"] .sel', (e) => e.length), 0);
      await p.mouse.move(0, 0);
      deepStrictEqual(await mid(p), ["100", "Total"]);
      const sent = await p.evaluate(() => window.sent.map((a) => [a.action, a.values?.x]));
      deepStrictEqual(sent, [["pick", "2026-02"]]);
      await p.close();
    });
  }
