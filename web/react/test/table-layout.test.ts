import { deepStrictEqual, ok, strictEqual } from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { webkit } from "playwright";
import { drawn } from "./pair.ts";

const budget = JSON.parse(readFileSync(new URL("../../../fixtures/blocks/table-budget.json", import.meta.url), "utf8"));
const WIDE = { width: 1440, height: 900 };
let browser;
before(async () => (browser = await webkit.launch()));
after(() => browser.close());

const rows = (p) => p.$$eval(".tbl tbody tr[data-id]", (rs) => rs.map((r) => r.dataset.id));
const heads = (p) => p.$$eval(".tbl thead tr:last-child th", (ths) => ths.map((t) => t.dataset.l));
const settle = (p) => p.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));

for (const r of ["html", "react"] as const) {
  test(`${r}: header bands span their columns in a row above the headers`, async () => {
    const p = await drawn(browser, r, budget, WIDE);
    const bands = await p.$$eval(".tbl thead tr.tbbd th", (ths) => ths.map((t) => [t.textContent, t.colSpan]));
    deepStrictEqual(bands, [["", 1], ["", 1], ["", 1], ["Q1", 3], ["Q2", 3], ["Q3", 3], ["Q4", 3], ["", 1]]);
    await p.close();
  });

  test(`${r}: a column's facet filter keeps the rows holding a ticked value, and the search narrows them further`, async () => {
    const p = await drawn(browser, r, budget, WIDE);
    await p.locator(".tbh button", { hasText: "department" }).click();
    await p.getByLabel("Department Engineering").check();
    deepStrictEqual(await rows(p), ["cloud", "laptops"]);
    ok((await p.locator(".tbh").innerText()).includes("2 of 6 rows"));
    await p.locator(".tbq").fill("cloud");
    deepStrictEqual(await rows(p), ["cloud"]);
    await p.locator(".tbq").fill("payroll");
    deepStrictEqual(await rows(p), []);
    await p.close();
  });

  test(`${r}: at 1440 a pinned column stays put while the table scrolls sideways, an end pin stays at the right edge`, async () => {
    const p = await drawn(browser, r, budget, WIDE);
    await settle(p);
    const at = () =>
      p.evaluate(() => {
        const w = document.querySelector(".tbw").getBoundingClientRect();
        const row = document.querySelector('.tbl tbody tr[data-id="rent"]');
        const x = (s) => row.querySelector(s).getBoundingClientRect();
        return { start: x("td.pin-s").left - w.left, jan: x('td[data-l="Jan"]').left - w.left, end: w.right - x("td.pin-e").right };
      });
    const wide = await p.$eval(".tbw", (w) => w.scrollWidth - w.clientWidth);
    ok(wide > 200, `the table overflows by ${wide}px`);
    const was = await at();
    await p.$eval(".tbw", (w) => (w.scrollLeft = 200));
    await settle(p);
    const now = await at();
    strictEqual(Math.round(now.start), Math.round(was.start));
    strictEqual(Math.round(now.end), Math.round(was.end));
    ok(Math.abs(now.end) <= 1, `end pin ${now.end}px from the edge`);
    ok(was.jan - now.jan > 150, `Jan moved ${was.jan - now.jan}px`);
    await p.close();
  });
}

test("html: the column layout goes through the store, and a fresh render from that store draws it again", async () => {
  const first = await drawn(browser, "html", budget, WIDE);
  const ctx = (p, kept) =>
    p.evaluate(
      ([b, kept]) => {
        window.kept = kept;
        const store = { get: (k) => window.kept[k] ?? null, put: (k, v) => (v === null ? delete window.kept[k] : (window.kept[k] = v)) };
        const screen = { type: "screen", id: "s", title: "S", blocks: [b] };
        document.getElementById("root").replaceChildren(window.H.render(screen, { screen: "s", act: async () => true, tap: () => {}, open: new Set(), theme: window.H.plain, store, held: new Map() }));
      },
      [budget, kept],
    );
  await ctx(first, {});
  await first.locator(".tbh button", { hasText: "columns" }).click();
  await first.getByLabel("Show Department").uncheck();
  await first.getByLabel("Move Status earlier").click();
  const kept = await first.evaluate(() => window.kept);
  deepStrictEqual(Object.keys(kept), ["b:table:s:budget"]);
  await first.close();
  const again = await drawn(browser, "html", { ...budget, id: "other" }, WIDE);
  await ctx(again, kept);
  deepStrictEqual((await heads(again)).slice(0, 3), ["Line", "Status", "Jan"]);
  ok(!(await heads(again)).includes("Department"));
  await again.close();
});

test("react: the column layout set before a remount comes back after it", async () => {
  const p = await drawn(browser, "react", budget, WIDE);
  await p.locator(".tbh button", { hasText: "columns" }).click();
  await p.getByLabel("Show Department").uncheck();
  await p.getByLabel("Move Status earlier").click();
  deepStrictEqual((await heads(p)).slice(0, 3), ["Line", "Status", "Jan"]);
  await p.evaluate((b) => {
    const old = document.getElementById("root");
    const root = document.createElement("div");
    old.replaceWith(root);
    root.id = "root";
    window.R.boot(root, { type: "screen", id: "s", title: "S", blocks: [b] }, { sent: () => true, dropped: () => {} });
  }, budget);
  deepStrictEqual((await heads(p)).slice(0, 3), ["Line", "Status", "Jan"]);
  ok(!(await heads(p)).includes("Department"));
  await p.close();
});
