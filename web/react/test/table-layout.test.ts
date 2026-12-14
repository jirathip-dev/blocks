import { deepStrictEqual, ok, strictEqual } from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { webkit } from "playwright";
import { drawn } from "./pair.ts";

const budget = JSON.parse(readFileSync(new URL("../../../fixtures/blocks/table-budget.json", import.meta.url), "utf8"));
const matrix = JSON.parse(readFileSync(new URL("../../../fixtures/blocks/table-matrix.json", import.meta.url), "utf8"));
const WIDE = { width: 1440, height: 900 };
const PHONE = { width: 390, height: 844 };
let browser;
before(async () => (browser = await webkit.launch()));
after(() => browser.close());

const rows = (p) => p.$$eval(".tbl tbody tr[data-id]", (rs) => rs.map((r) => r.dataset.id));
const heads = (p) => p.$$eval(".tbl thead tr:last-child th", (ths) => ths.map((t) => t.dataset.l));
const settle = (p) => p.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));

const gridMetrics = (p) =>
  p.evaluate(() => {
    const box = document.querySelector(".tbl"), tbl = box.querySelector("table"), head = box.querySelector("thead");
    const tr = box.querySelector("tbody tr"), sort = box.querySelector(".tbs"), wrap = box.querySelector(".tbw");
    const ths = [...head.querySelectorAll("th")].map((e) => e.getBoundingClientRect());
    const tds = [...tr.querySelectorAll("td")].map((e) => e.getBoundingClientRect());
    const tag = box.querySelector(".tag.warn");
    const ts = getComputedStyle(tag);
    return {
      phone: box.dataset.phone,
      tableDisplay: getComputedStyle(tbl).display,
      headDisplay: getComputedStyle(head).display,
      rowDisplay: getComputedStyle(tr).display,
      sortDisplay: sort ? getComputedStyle(sort).display : "none",
      pageWidth: document.documentElement.scrollWidth,
      over: wrap.scrollWidth - wrap.clientWidth,
      aligned: ths.every((h, i) => Math.abs(h.left - tds[i].left) <= 1 && Math.abs(h.right - tds[i].right) <= 1 && h.bottom <= tds[i].top + 1),
      tagText: tag.textContent,
      tagLook: [ts.color, ts.borderTopColor],
    };
  });

const colOffsets = (p) =>
  p.evaluate(() => {
    const w = document.querySelector(".tbw").getBoundingClientRect();
    const th = (i) => document.querySelector(`.tbl thead th:nth-child(${i})`).getBoundingClientRect().left - w.left;
    const td = (i) => document.querySelector(`.tbl tbody tr td:nth-child(${i})`).getBoundingClientRect().left - w.left;
    return { h1: th(1), c1: td(1), h2: th(2), c2: td(2) };
  });

for (const r of ["html", "react"] as const) {
  test(`${r}: header bands span their columns in a row above the headers`, async () => {
    const p = await drawn(browser, r, budget, WIDE);
    const bands = await p.$$eval(".tbl thead tr.tbbd th", (ths) => ths.map((t) => [t.textContent, t.colSpan]));
    deepStrictEqual(bands, [["", 1], ["", 1], ["", 1], ["Q1", 3], ["Q2", 3], ["Q3", 3], ["Q4", 3], ["", 1]]);
    await p.close();
  });

  test(`${r}: a column's facet filter keeps the rows holding a ticked value, and the search narrows them further`, async () => {
    const p = await drawn(browser, r, budget, WIDE);
    await p.locator(".tbh .fb-add").click();
    await p.locator(".fbp-fld", { hasText: "Department" }).click();
    await p.locator(".fbp-opt", { hasText: "Engineering" }).click();
    await p.locator(".fbp-primary").click();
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

  test(`${r}: phone: grid keeps a 4-column numeric matrix as a sideways-scrolling grid at 390 with the first column fixed and toned labels intact`, async () => {
    const p = await drawn(browser, r, matrix, PHONE);
    await settle(p);
    const check = await gridMetrics(p);
    strictEqual(check.phone, "grid");
    strictEqual(check.tableDisplay, "table");
    strictEqual(check.headDisplay, "table-header-group");
    strictEqual(check.rowDisplay, "table-row");
    strictEqual(check.sortDisplay, "none");
    ok(check.pageWidth <= 390, `page overflowed to ${check.pageWidth}px`);
    ok(check.over > 40, `matrix overflows .tbw by ${check.over}px`);
    ok(check.aligned, "each header cell sits directly above its column");
    strictEqual(check.tagText, "~26.65");
    const was = await colOffsets(p);
    const dx = Math.min(80, check.over);
    await p.$eval(".tbw", (w, x) => (w.scrollLeft = x), dx);
    await settle(p);
    const now = await colOffsets(p);
    strictEqual(Math.round(now.h1), Math.round(was.h1));
    strictEqual(Math.round(now.c1), Math.round(was.c1));
    ok(was.h2 - now.h2 > dx - 5, `second header moved ${was.h2 - now.h2}px`);
    ok(was.c2 - now.c2 > dx - 5, `second column moved ${was.c2 - now.c2}px`);
    await p.close();
    const wide = await drawn(browser, r, matrix, WIDE);
    const wideLook = await wide.$eval(".tbl .tag.warn", (e) => {
      const s = getComputedStyle(e);
      return [s.color, s.borderTopColor];
    });
    deepStrictEqual(check.tagLook, wideLook);
    await wide.close();
    const cards = await drawn(browser, r, { ...matrix, phone: undefined }, PHONE);
    const stacked = await cards.evaluate(() => [
      getComputedStyle(document.querySelector(".tbl thead")).display,
      getComputedStyle(document.querySelector(".tbl tbody tr")).display,
    ]);
    deepStrictEqual(stacked, ["none", "flex"]);
    await cards.close();
  });

  test(`${r}: cell badges draw beside text and editable money values at 1440 and 390 without shrinking inputs below 44px`, async () => {
    const badges = JSON.parse(readFileSync(new URL("../../../fixtures/blocks/table-badges.json", import.meta.url), "utf8"));
    const p = await drawn(browser, r, badges, WIDE);
    await settle(p);
    const cell = (row, col) => p.locator(`tr[data-id="${row}"] > td[data-c="${col}"]`);
    const roleBdg = cell("w2", "role").locator(".tbdg");
    strictEqual(await roleBdg.textContent(), "MANUAL");
    strictEqual(await roleBdg.getAttribute("title"), "Role set manually");
    strictEqual(await roleBdg.getAttribute("aria-description"), "Role set manually");
    ok((await roleBdg.getAttribute("class")).includes("warn"));
    const rateBdg = cell("w1", "rate").locator(".tbdg");
    strictEqual(await rateBdg.textContent(), "AUTO");
    strictEqual(await rateBdg.getAttribute("title"), "Filled from position-rate catalogue");
    strictEqual(await rateBdg.getAttribute("aria-description"), "Filled from position-rate catalogue");
    ok((await rateBdg.getAttribute("class")).includes("info"));
    strictEqual(await cell("w3", "rate").locator(".tbdg").textContent(), "LOCKED");
    strictEqual(await cell("w1", "total").innerText(), "12,000.00");
    await cell("w1", "rate").click();
    const wideInput = cell("w1", "rate").locator("input.tbi");
    const wi = await wideInput.boundingBox();
    const wb = await rateBdg.boundingBox();
    ok(wi && wb, "input and badge are both visible while editing");
    ok(wi.width >= 36 && wi.height >= 36, `wide input too small: ${wi.width}x${wi.height}`);
    ok(wi.x + wi.width <= wb.x + 1, `badge must follow input: input right ${wi.x + wi.width}, badge left ${wb.x}`);
    await wideInput.fill("2600");
    await wideInput.press("Enter");
    await settle(p);
    const wideSent = await p.evaluate(() => window.sent.map((a) => ({ action: a.action, block: a.block, values: a.values })));
    deepStrictEqual(wideSent, [{ action: "set-cell", block: "badges", values: { cell: { row: "w1", column: "rate", value: 2600 } } }]);
    await cell("w3", "rate").click();
    strictEqual(await cell("w3", "rate").locator("input").count(), 0);
    await p.close();
    const phone = await drawn(browser, r, badges, PHONE);
    await settle(phone);
    for (const [row, col, want] of [["w2", "worker", "MANUAL"], ["w2", "role", "MANUAL"], ["w1", "rate", "AUTO"]] as const) {
      const td = phone.locator(`tr[data-id="${row}"] > td[data-c="${col}"]`);
      const tx = await td.locator(".tbtx, .tbf").boundingBox();
      const bg = await td.locator(".tbdg").boundingBox();
      ok(tx && bg, `${row}.${col} value and badge drawn on phone card`);
      strictEqual(await td.locator(".tbdg").textContent(), want);
      ok(tx.x + tx.width <= bg.x + 1, `${row}.${col} badge sits beside value on phone card`);
    }
    await phone.locator('tr[data-id="w1"] .tbo button').click();
    const sheet = phone.locator(".tbsh [role=dialog]");
    const sheetInput = sheet.getByLabel("Daily rate, Somchai P.");
    const sheetBadge = sheet.locator(".tbdg", { hasText: "AUTO" });
    const si = await sheetInput.boundingBox();
    const sb = await sheetBadge.boundingBox();
    ok(si && sb, "sheet input and badge are both visible on phone");
    ok(si.width >= 44 && si.height >= 44, `phone sheet input too small: ${si.width}x${si.height}`);
    ok(si.x + si.width <= sb.x + 1, `phone sheet badge must follow input: ${si.x + si.width} vs ${sb.x}`);
    await sheetInput.fill("2700");
    await sheetInput.press("Enter");
    await settle(phone);
    const phoneSent = await phone.evaluate(() => window.sent.map((a) => ({ action: a.action, block: a.block, values: a.values })));
    deepStrictEqual(phoneSent, [{ action: "set-cell", block: "badges", values: { cell: { row: "w1", column: "rate", value: 2700 } } }]);
    await phone.close();
  });

  test(`${r}: on a phone a 44px row tick wrapper stops row tap propagation, and phone: grid keeps sticky columns clear of the checkbox column`, async () => {
    const selectable = {
      ...budget,
      select: { actions: [{ label: "Export", action: "export" }] },
      rows: budget.rows.map((row) => ({ ...row, tap: { action: "open-row", values: { id: row.id } } })),
    };
    const cards = await drawn(browser, r, selectable, PHONE);
    const box = await cards.locator("tbody .tbc .tbtk").first().boundingBox();
    ok(box && box.width >= 44 && box.height >= 44, `checkbox wrapper ${JSON.stringify(box)}`);
    await cards.mouse.click(box.x + 2, box.y + 2);
    strictEqual(await cards.evaluate(() => window.sent.length), 0);
    ok(await cards.locator("tbody .tbc input").first().isChecked());
    await cards.locator("tbody tr .p-title").first().click();
    strictEqual(await cards.evaluate(() => window.sent.length), 1);
    await cards.close();

    for (const reorder of [undefined, { action: "reorder" }]) {
      const grid = { ...matrix, select: { actions: [{ label: "Export", action: "export" }] }, ...(reorder ? { reorder } : {}) };
      const p = await drawn(browser, r, grid, PHONE);
      await settle(p);
      await p.$eval(".tbw", (w) => (w.scrollLeft = 80));
      await settle(p);
      const rects = await p.evaluate(() => {
        const ths = [...document.querySelectorAll(".tbl thead th")].map((e) => e.getBoundingClientRect());
        const tds = [...document.querySelectorAll(".tbl tbody tr:first-child td")].map((e) => e.getBoundingClientRect());
        return { ths, tds };
      });
      const lead = reorder ? 2 : 1;
      for (let i = 0; i < lead; i++) {
        ok(rects.ths[i + 1].left >= rects.ths[i].right - 1, `header col ${i + 1} (${rects.ths[i + 1].left}) overlaps col ${i} (${rects.ths[i].right})`);
        ok(rects.tds[i + 1].left >= rects.tds[i].right - 1, `body col ${i + 1} (${rects.tds[i + 1].left}) overlaps col ${i} (${rects.tds[i].right})`);
      }
      await p.close();
    }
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

for (const r of ["html", "react"] as const) {
  test(`${r}: density, keyboard resize, reset widths, and scroll-edge pin dividers work identically`, async () => {
    const p = await drawn(browser, r, budget, WIDE);
    await settle(p);
    await p.locator(".tbh button", { hasText: "density" }).click();
    await p.getByRole("radio", { name: "Compact" }).click();
    strictEqual(await p.$eval(".tbl", (e) => e.dataset.density), "compact");

    const handle = p.getByRole("separator", { name: "Resize Line column" });
    const w0 = await p.$eval('thead th[data-l="Line"]', (e) => Math.round(e.getBoundingClientRect().width));
    await handle.focus();
    await p.keyboard.press("Shift+ArrowRight");
    const w1 = await p.$eval('thead th[data-l="Line"]', (e) => Math.round(e.getBoundingClientRect().width));
    ok(w1 > w0 + 30, `${r}: resized width ${w1} > ${w0}`);

    const flush = await p.$eval(".tbw", (w) => [w.dataset.scrollStart ?? null, w.dataset.scrollEnd ?? null]);
    deepStrictEqual(flush, [null, "true"]);
    await p.$eval(".tbw", (w) => (w.scrollLeft = 180));
    await settle(p);
    const mid = await p.$eval(".tbw", (w) => [w.dataset.scrollStart ?? null, w.dataset.scrollEnd ?? null]);
    deepStrictEqual(mid, ["true", "true"]);

    await p.locator(".tbh button", { hasText: "columns" }).click();
    await p.locator(".tbm button", { hasText: "reset widths" }).click();
    const w2 = await p.$eval('thead th[data-l="Line"]', (e) => Math.round(e.getBoundingClientRect().width));
    strictEqual(w2, w0);
    await p.close();
  });
}

