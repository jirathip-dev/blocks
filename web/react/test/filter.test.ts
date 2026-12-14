import { deepStrictEqual, ok, strictEqual } from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { webkit } from "playwright";
import { reactJs } from "../../shot/shot.ts";
import { defaultPair } from "../../src/gen/schemes.ts";
import { css as look } from "../../src/theme.ts";
import { bundle } from "./pair.ts";

const read = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url), "utf8"));
const orders = read("../../../fixtures/blocks/table-facet-bar.json");
const standalone = read("../../../fixtures/blocks/filter.json");
const html = bundle('export { render } from "./src/render/block.ts"; export { behave } from "./src/behave.ts"; export { plain } from "./src/theme.ts";');
const css = readFileSync(new URL("../../dist/blocks.css", import.meta.url), "utf8");
const WIDE = { width: 1440, height: 900 };
const PHONE = { width: 390, height: 844 };

let browser;
before(async () => (browser = await webkit.launch()));
after(() => browser.close());

async function openScreen(r, screen, viewport = WIDE, dark = false) {
  const p = await browser.newPage({ viewport });
  await p.setContent("<base href=https://x.test/><div id=root></div>");
  await p.addScriptTag({ content: r === "html" ? html : reactJs() });
  await p.addStyleTag({ content: css });
  await p.addStyleTag({ content: look(dark ? defaultPair.dark : defaultPair.light) });
  await p.evaluate(
    ([r, s]) => {
      window.sent = [];
      const root = document.getElementById("root");
      if (r === "react") {
        window.R.boot(root, s, { sent: (a) => (window.sent.push(a), true), dropped: () => {} });
      } else {
        root.replaceChildren(
          window.H.render(s, {
            screen: s.id ?? "s",
            act: async (a) => (window.sent.push(a), true),
            tap: (t) => t.action && window.sent.push({ action: t.action, values: t.values ?? {} }),
            open: new Set(),
            theme: window.H.plain,
            store: { get: () => null, put: () => {} },
            held: new Map(),
          }),
        );
        window.H.behave(root, () => s)();
      }
    },
    [r, screen] as const,
  );
  return p;
}

const openBlock = (r, block, viewport = WIDE, dark = false) => openScreen(r, { type: "screen", id: "s", title: "S", blocks: [block] }, viewport, dark);
const rows = (p) => p.$$eval(".tbl tbody tr[data-id]", (rs) => rs.map((r) => r.dataset.id));

for (const r of ["html", "react"] as const) {
  test(`${r}: auto-upgraded Table starts inline with + Add filter, adds/cycles/removes/clears chips, and hides bar on bulk selection`, async () => {
    const clean = { ...orders, filters: undefined };
    const p = await openBlock(r, clean, WIDE);
    strictEqual(await p.locator(".tbl .fb").count(), 0);
    strictEqual(await p.locator(".tbh .fb-add").count(), 1);
    const allCount = (await rows(p)).length;
    strictEqual(allCount, 6);

    await p.locator(".tbh .fb-add").click();
    await p.keyboard.press("ArrowDown");
    await p.keyboard.press("Enter");
    strictEqual(await p.locator(".fbp-title").innerText(), "Status");
    await p.locator(".fbp-opt", { hasText: "overdue" }).click();
    await p.locator(".fbp-primary").click();
    strictEqual(await p.locator(".tbl .fb").count(), 1);
    strictEqual(await p.locator(".tbh .fb-add").count(), 0);
    strictEqual(await p.locator(".fbc").first().getAttribute("role"), "group");
    strictEqual(await p.locator(".fbc").first().getAttribute("aria-label"), "Filter: Status is overdue");
    const overdueRows = await rows(p);
    strictEqual(overdueRows.length, 4);

    await p.locator(".fbc-v").first().click();
    ok((await p.locator(".fbc").first().getAttribute("class"))?.includes("editing"));
    await p.keyboard.press("Escape");
    ok(!(await p.locator(".fbc").first().getAttribute("class"))?.includes("editing"));

    await p.locator(".fbc-op").click();
    strictEqual(await p.locator(".fbc-op").innerText(), "is not");
    const notOverdueRows = await rows(p);
    strictEqual(overdueRows.length + notOverdueRows.length, allCount);

    await p.locator(".fb .fb-add").click();
    await p.locator(".fbp-fld", { hasText: "Amount" }).click();
    await p.locator(".fbp-in").first().fill("30000");
    await p.locator(".fbp-primary").click();
    strictEqual(await p.locator(".fbc").count(), 2);

    await p.locator(".fb .fb-add").click();
    await p.keyboard.press("Escape");
    strictEqual(await p.locator(".fbp").count(), 0);

    await p.locator(".fbc-x").first().click();
    strictEqual(await p.locator(".fbc").count(), 1);

    await p.locator(".fb-clr").click();
    strictEqual(await p.locator(".tbl .fb").count(), 0);
    strictEqual(await p.locator(".tbh .fb-add").count(), 1);
    strictEqual((await rows(p)).length, allCount);

    const bulk = { ...orders, select: { actions: [{ label: "Archive", action: "archive" }] } };
    const pb = await openBlock(r, bulk, WIDE);
    strictEqual(await pb.locator(".tbl .fb").count(), 1);
    await pb.locator('tbody tr[data-id] input[type="checkbox"]').first().check();
    strictEqual(await pb.locator(".tbl .fb").count(), 0);
    strictEqual(await pb.locator(".tbh .fb-add").count(), 0);
    await pb.locator(".tbh button", { hasText: "clear" }).click();
    strictEqual(await pb.locator(".tbl .fb").count(), 1);
    await pb.close();
    await p.close();
  });

  test(`${r}: server-driven Table.filters.action emits structured filters without dropping rows`, async () => {
    const serverTable = {
      ...orders,
      filters: {
        action: "query-orders",
        active: [{ field: "status", op: "is", values: ["overdue"] }],
      },
    };
    const p = await openBlock(r, serverTable, WIDE);
    strictEqual((await rows(p)).length, orders.rows.length);
    await p.locator(".fbc-op").click();
    const sent1 = await p.evaluate(() => window.sent);
    strictEqual(sent1.length, 1);
    strictEqual(sent1[0].action, "query-orders");
    deepStrictEqual(sent1[0].values, { query: "", filters: [{ field: "status", op: "is_not", values: ["overdue"] }] });
    strictEqual((await rows(p)).length, orders.rows.length);

    await p.locator(".fb-clr").click();
    const sent2 = await p.evaluate(() => window.sent);
    strictEqual(sent2.length, 2);
    deepStrictEqual(sent2[1].values, { query: "", filters: [] });
    await p.close();
  });

  test(`${r}: standalone Filter cycles op, removes chip, clears all, and submits search deterministically`, async () => {
    const p = await openBlock(r, standalone, WIDE);
    strictEqual(await p.locator(".fbc").count(), 3);
    ok((await p.locator(".fb-cnt").innerText()).includes("4 of 27"));

    await p.locator(".fbc-op").first().click();
    await p.locator(".fbc-x").nth(1).click();
    await p.locator(".fb-clr").click();
    await p.clock.install();
    await p.locator(".fb-q").fill("timeout");
    await p.locator(".fb-q").press("Enter");

    const sent = await p.evaluate(() => window.sent);
    strictEqual(sent.length, 4);
    strictEqual(sent[0].values.filters[0].op, "is_not");
    strictEqual(sent[1].values.filters.length, 2);
    deepStrictEqual(sent[2].values, { query: "", filters: [] });
    deepStrictEqual(sent[3].values, { query: "timeout", filters: [] });
    await p.close();
  });

  test(`${r}: named Filter above a List drives sibling show expression locally without firing server actions`, async () => {
    const screen = {
      type: "screen",
      id: "ops",
      title: "Ops",
      blocks: [
        {
          type: "filter",
          id: "flt",
          name: "flt",
          fields: [
            {
              id: "sev",
              label: "Severity",
              kind: "pick",
              options: [
                { value: "P1", label: "P1" },
                { value: "P2", label: "P2" },
              ],
            },
          ],
          active: [{ field: "sev", op: "is", values: ["P1"] }],
        },
        {
          type: "list",
          id: "filtered-list",
          show: { lt: [0, { get: "flt" }] },
          rows: [{ type: "row", id: "inc-1", title: "API latency spike" }],
        },
      ],
    };
    const p = await openScreen(r, screen, WIDE);
    strictEqual(await p.locator('[data-id="filtered-list"]').isVisible(), true);
    await p.locator(".fb-clr").click();
    strictEqual(await p.locator('[data-id="filtered-list"]').isVisible(), false);
    deepStrictEqual(await p.evaluate(() => window.sent), []);
    await p.locator(".fb-add").click();
    await p.locator(".fbp-opt", { hasText: "P2" }).click();
    await p.locator(".fbp-primary").click();
    strictEqual(await p.locator('[data-id="filtered-list"]').isVisible(), true);
    deepStrictEqual(await p.evaluate(() => window.sent), []);
    await p.close();
  });
}

async function contrastRatios(p, selectors) {
  return p.evaluate((sels) => {
    const parse = (s) => {
      const m = s.match(/rgba?\(([^)]+)\)/);
      if (!m) return [0, 0, 0, 1];
      const parts = m[1].split(",").map((x) => Number(x.trim()));
      return [parts[0], parts[1], parts[2], parts[3] ?? 1];
    };
    const blend = (fg, bg) => {
      const a = fg[3];
      return [fg[0] * a + bg[0] * (1 - a), fg[1] * a + bg[1] * (1 - a), fg[2] * a + bg[2] * (1 - a)];
    };
    const lum = ([r, g, b]) => {
      const c = [r, g, b].map((v) => {
        const x = v / 255;
        return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
      });
      return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
    };
    const bgOf = (el) => {
      const chain = [];
      for (let cur = el; cur; cur = cur.parentElement) chain.unshift(parse(getComputedStyle(cur).backgroundColor));
      return chain.reduce((acc, c) => blend(c, acc), [14, 15, 18]);
    };
    const out = {};
    for (const sel of sels) {
      const el = document.querySelector(sel);
      const bg = bgOf(el);
      const fg = blend(parse(getComputedStyle(el).color), bg);
      const [l1, l2] = [lum(fg), lum(bg)].sort((a, b) => b - a);
      out[sel] = (l1 + 0.05) / (l2 + 0.05);
    }
    return out;
  }, selectors);
}

for (const r of ["html", "react"] as const) {
  test(`${r}: at 390px tap targets are >= 44px, chip rail stays inside viewport, and dark mode chip & sheet contrast passes WCAG`, async () => {
    const p = await openBlock(r, standalone, PHONE, true);
    const sizes = await p.evaluate(() => {
      const h = (sel) => document.querySelector(sel)?.getBoundingClientRect().height ?? 0;
      return { pageWidth: document.documentElement.scrollWidth, chipH: h(".fbc"), xH: h(".fbc-x"), addH: h(".fb-add"), clrH: h(".fb-clr") };
    });
    ok(sizes.pageWidth <= 390, `page overflowed to ${sizes.pageWidth}px`);
    for (const [k, v] of Object.entries(sizes)) if (k !== "pageWidth") ok(v >= 44, `${k} ${v} < 44`);

    const chipRatios = await contrastRatios(p, [".fbc-f", ".fbc-op", ".fbc-v", ".fbc-x", ".fb-add"]);
    for (const [sel, val] of Object.entries(chipRatios)) ok(val >= 4.5, `dark ${sel} contrast ${val.toFixed(2)} < 4.5`);

    await p.locator(".fb-add").click();
    const sheet = await p.evaluate(() => {
      const panel = document.querySelector(".fbp").getBoundingClientRect();
      return { bottomAnchored: Math.abs(panel.bottom - window.innerHeight) <= 2, itemH: document.querySelector(".fbp-fld").getBoundingClientRect().height };
    });
    ok(sheet.bottomAnchored, "390px picker should anchor to bottom as sheet");
    ok(sheet.itemH >= 44, `sheet item height ${sheet.itemH} < 44`);
    const sheetRatios = await contrastRatios(p, [".fbp-title", ".fbp-fld"]);
    for (const [sel, val] of Object.entries(sheetRatios)) ok(val >= 4.5, `dark ${sel} contrast ${val.toFixed(2)} < 4.5`);
    await p.close();
  });
}
