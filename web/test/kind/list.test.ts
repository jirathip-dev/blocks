import { deepStrictEqual, strictEqual } from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { webkit } from "playwright";
import { defaultPair } from "../../src/gen/schemes.ts";
import { css } from "../../src/theme.ts";

const BASE = "http://blocks.test/";
const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
const PAGE = `<!doctype html><html lang=en><meta charset=utf-8><link rel=stylesheet href=blocks.css><style>${css(defaultPair.light)}</style><body><div id=root></div><script type=module>import * as B from "./blocks.js"; window.B = B;</script>`;
const LONG = "No threads yet. Your first message starts the thread and its orchestrator, and titles it with its first line. Nothing is logged until you send.";

const screen = {
  type: "screen",
  id: "s",
  blocks: [
    { type: "section", id: "sm", header: "sendmeter", blocks: [{ type: "list", id: "threads", rows: [], empty: LONG }] },
    { type: "list", id: "bare", rows: [] },
    { type: "list", id: "full", rows: [{ type: "row", id: "a", title: "Search worker split" }], empty: "never drawn" },
    { type: "lines", id: "order", name: "items", columns: [{ type: "text", name: "sku" }], items: [], empty: "No lines yet." },
    { type: "table", id: "findings", columns: [{ id: "f", label: "Finding" }], rows: [], empty: "No rows yet." },
    { type: "card", id: "c", title: "archived", blocks: [{ type: "list", id: "inner", rows: [], empty: "No archived threads." }] },
    { type: "list", id: "rich-list", rows: [], empty: { icon: "inbox", tone: "info", title: "All caught up", detail: "New alerts will appear here.", action: { label: "Create alert", action: "new-alert", style: "primary" } } },
    { type: "table", id: "rich-table", columns: [{ id: "f", label: "Finding" }], rows: [], empty: { icon: "folder", tone: "ok", title: "No findings", detail: "Last scan passed.", action: { label: "Run scan", action: "rescan" } } },
  ],
};

let browser;
before(async () => (browser = await webkit.launch()));
after(() => browser.close());

async function open(width) {
  const page = await browser.newPage({ viewport: { width, height: 900 } });
  await page.route("**/*", (r) => {
    const p = r.request().url().slice(BASE.length);
    if (p === "") return r.fulfill({ body: PAGE, contentType: "text/html" });
    if (p === "blocks.js" || p === "blocks.css") return r.fulfill({ body: read(`../../dist/${p}`), contentType: p.endsWith(".css") ? "text/css" : "text/javascript" });
    return r.fulfill({ status: 404 });
  });
  await page.goto(BASE);
  await page.waitForFunction(() => window.B);
  await page.evaluate((s) => {
    const B = window.B;
    window.sent = [];
    const ctx = { screen: "s", act: async (a) => (window.sent.push(a), true), tap: () => {}, open: new Set(), theme: B.plain, store: { get: () => null, put: () => {} }, held: new Map() };
    document.getElementById("root").replaceChildren(B.render(s, ctx));
  }, screen);
  return page;
}

const looks = (page) =>
  page.$$eval(".empty", (es) =>
    es.map((e) => {
      const s = getComputedStyle(e);
      const b = e.closest("[data-block]:not(section)");
      return {
        in: b.dataset.id,
        text: e.textContent,
        tag: e.tagName,
        rich: e.classList.contains("empty-rich"),
        align: s.textAlign,
        bg: s.backgroundColor,
        border: s.borderTopWidth,
        edge: s.borderTopColor,
        radius: s.borderTopLeftRadius,
        color: s.color,
        h: e.getBoundingClientRect().height,
        ellipsis: s.textOverflow,
      };
    }),
  );

const emptyVars = (page) =>
  page.evaluate(() => {
    const probe = document.body.appendChild(document.createElement("i"));
    const v = (n) => ((probe.style.color = `var(${n})`), getComputedStyle(probe).color);
    probe.style.backgroundColor = "light-dark(color-mix(in oklab, var(--fg) var(--em-bg-l), var(--bg)), color-mix(in oklab, var(--card) var(--em-bg-d), var(--bg)))";
    probe.style.borderRadius = "var(--radius)";
    const s = getComputedStyle(probe);
    const out = { bg: s.backgroundColor, line: v("--line"), mute: v("--mute"), radius: s.borderTopLeftRadius };
    probe.remove();
    return out;
  });

for (const width of [1440, 390]) {
  test(`at ${width}, plain and rich empty states render centered framing; table and card empty states omit duplicate outer borders; rich CTA dispatches action`, async () => {
    const page = await open(width);
    const got = await looks(page);
    deepStrictEqual(
      got.map((g) => [g.in, g.tag, g.rich]),
      [
        ["threads", "P", false],
        ["order", "P", false],
        ["findings", "P", false],
        ["inner", "P", false],
        ["rich-list", "DIV", true],
        ["rich-table", "DIV", true],
      ],
    );
    deepStrictEqual(
      got.filter((g) => !g.rich).map((g) => [g.in, g.text]),
      [
        ["threads", LONG],
        ["order", "No lines yet."],
        ["findings", "No rows yet."],
        ["inner", "No archived threads."],
      ],
    );
    const vars = await emptyVars(page);
    for (const g of got.filter((g) => ["threads", "order", "rich-list"].includes(g.in))) {
      deepStrictEqual([g.bg, g.border, g.edge, g.radius, g.align], [vars.bg, "1px", vars.line, vars.radius, "center"], g.in);
      strictEqual(g.h >= 44, true, `${g.in} is ${g.h}px, under one row`);
      if (!g.rich) strictEqual(g.color, vars.mute, g.in);
      strictEqual(g.ellipsis, "clip", g.in);
    }
    for (const g of got.filter((g) => ["findings", "inner", "rich-table"].includes(g.in))) {
      deepStrictEqual([g.bg, g.border, g.align], ["rgba(0, 0, 0, 0)", "0px", "center"], g.in);
    }
    strictEqual(await page.$eval('[data-id="bare"]', (e) => e.getBoundingClientRect().height), 0);
    strictEqual(await page.$$eval('[data-id="full"] p', (ps) => ps.length), 0);
    strictEqual(await page.$$eval('[data-id="findings"] .tbh', (xs) => xs.length), 0);
    strictEqual(await page.$$eval('[data-id="rich-list"] .itile.em-it.it-info', (xs) => xs.length), 1);
    strictEqual(await page.$eval('[data-id="rich-list"] .empty-t', (e) => e.textContent), "All caught up");
    strictEqual(await page.$eval('[data-id="rich-list"] .empty-d', (e) => e.textContent), "New alerts will appear here.");
    await page.click('[data-id="rich-list"] .empty-a button');
    await page.click('[data-id="rich-table"] .empty-a button');
    deepStrictEqual(
      await page.evaluate(() => window.sent.map((a) => [a.block, a.action])),
      [
        ["rich-list", "new-alert"],
        ["rich-table", "rescan"],
      ],
    );
    const tall = got.find((g) => g.in === "threads");
    if (width === 390) strictEqual(tall.h > 60, true, `the long text wraps and the tile grows: ${tall.h}px`);
    await page.close();
  });
}
