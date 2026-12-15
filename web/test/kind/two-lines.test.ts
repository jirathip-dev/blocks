import { deepStrictEqual, ok } from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { webkit } from "playwright";
import { shot } from "../../shot/shot.ts";

const at = (p) => new URL(p, import.meta.url);
const fx = (n) => JSON.parse(readFileSync(at(`../../../fixtures/blocks/${n}.json`), "utf8"));
const THAI = "สำนักงานใหญ่กรุงเทพมหานคร";
const INVOICE = "ใบแจ้งหนี้ค่าบริการประจำเดือน";
const JOB = "032 Drift eliminator replacement";
const BOTH = ["390x844", "1440x900"];
const screen = (b) => ({ type: "screen", id: "s", title: "Stress", blocks: [b] });
const modal = (title) => ({ ...fx("modal-workers"), title, phone: "sheet" });
const table = (s) => {
  const t = fx("table-deliveries");
  t.rows = t.rows.map((r) => ({ ...r, cells: { ...r.cells, supplier: s } }));
  return t;
};
const side = (i, s) => {
  const t = fx("sidebar");
  t.pinned = true;
  t.groups[0].links[i].label = s;
  return t;
};
const heat = () => {
  const t = fx("chart-heat");
  t.tap = { action: "pick-day" };
  t.grid = t.grid.map((r) => ({ ...r, cells: r.cells.map((c, i) => (c.value == null ? { label: THAI } : { ...c, label: `${i * 10} · 2` })) }));
  return t;
};
const cases = [
  ["modal header", [modal(JOB), modal(THAI)], BOTH],
  ["table phone title", [table(JOB), table(THAI)], ["390x844"]],
  ["sidebar link", [side(0, JOB), side(1, THAI), side(1, INVOICE)], ["1440x900"]],
  ["heat cell", [heat(), { ...heat(), tap: undefined }], BOTH],
];
const cut = (seen) => seen.filter((s) => s.rule === "render/truncated" || s.rule === "render/clipped-text");

let browser;
before(async () => (browser = await webkit.launch()));
after(() => browser.close());

for (const [kind, blocks, sizes] of cases)
  test(`${kind}: a long or Thai label takes two lines or drops, never an ellipsis`, async () => {
    for (const b of blocks)
      for (const size of sizes) {
        const r = await shot({ browser, screen: screen(b), size, probes: true });
        deepStrictEqual(cut(r.seen), [], `${size} ${JSON.stringify(b.title ?? b.label)}`);
      }
  });

test("heat cell drops a label that does not fit, keeps one that does, and names and titles the cell with the full label", async () => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  try {
    await page.setContent(`<!doctype html><meta charset=utf-8><style>${readFileSync(at("../../dist/blocks.css"), "utf8")}</style><div id=root></div>`);
    await page.addScriptTag({ type: "module", content: `import * as B from "data:text/javascript;base64,${readFileSync(at("../../dist/blocks.js")).toString("base64")}"; window.B = B;` });
    await page.waitForFunction(() => window.B);
    const cells = await page.evaluate((s) => {
      const ctx = { screen: s.id, act: async () => true, tap: () => {}, open: new Set(), theme: window.B.plain, store: { get: () => null, put: () => {} }, drop: () => {}, held: new Map() };
      document.getElementById("root").replaceChildren(window.B.render(s, ctx));
      return Array.from(document.querySelectorAll(".heat tbody td"), (td) => {
        const box = td.getBoundingClientRect(), lb = td.querySelector(".lb").getBoundingClientRect();
        const shown = lb.width > 0 && lb.top >= box.top - 1 && lb.bottom <= box.bottom + 1 && lb.left >= box.left - 1 && lb.right <= box.right + 1;
        return { text: td.querySelector(".lb").textContent, shown, title: td.title, name: td.querySelector("button").getAttribute("aria-label") };
      });
    }, screen(heat()));
    const long = cells.filter((c) => c.text === THAI), short = cells.filter((c) => c.text === "10 · 2");
    ok(long.length > 0 && short.length > 0, JSON.stringify(cells));
    for (const c of long) ok(!c.shown && c.title.endsWith(`, ${THAI}`) && c.name === c.title, JSON.stringify(c));
    for (const c of short) ok(c.shown && c.title.endsWith(", 10 · 2"), JSON.stringify(c));
  } finally {
    await page.close();
  }
});
