import { deepStrictEqual, ok, strictEqual } from "node:assert/strict";
import { after, before, test } from "node:test";
import { webkit } from "playwright";
import { served } from "./served.ts";

const N = 5000;
const MAX = 60;

const LOG = {
  type: "list",
  id: "log",
  rows: Array.from({ length: N }, (_, i) => ({ type: "row", id: `e${i}`, title: `Event ${i}`, subtitle: i % 7 ? "ok" : "a longer line that wraps on a phone and makes this row taller than the rest", tap: { action: "open", values: { id: `e${i}` } } })),
};

const LEDGER = {
  type: "table",
  id: "ledger",
  title: "Ledger",
  columns: [
    { id: "ref", label: "Ref", kind: "text", pin: "start" },
    { id: "who", label: "Account", kind: "text", width: 18 },
    { id: "memo", label: "Memo", kind: "text", width: 30 },
    { id: "amt", label: "Amount", kind: "number", digits: 0, total: "sum", edit: true },
    { id: "state", label: "State", kind: "text", pin: "end" },
  ],
  edit: { action: "set-cell", name: "cell" },
  select: { actions: [{ action: "post", label: "post" }] },
  rows: Array.from({ length: N }, (_, i) => ({ id: `t${i}`, cells: { ref: `T-${i}`, who: `Account ${i % 40}`, memo: `Memo ${i}`, amt: i + 1, state: i % 2 ? "open" : "held" } })),
};

let browser;
before(async () => (browser = await webkit.launch()));
after(() => browser.close());

async function page(how, b, size = { width: 1440, height: 900 }) {
  const p = await served(browser, { viewport: size });
  if (how === "html")
    await p.evaluate(async (b) => {
      const url = "/blocks.js";
      const B = await import(url);
      const ctx = { screen: "s", act: async () => true, tap: () => {}, open: new Set(), theme: B.plain, store: { get: () => null, put: () => {} } };
      document.getElementById("root").append(B.render(b, ctx));
    }, b);
  else {
    await p.addScriptTag({ url: "/react.js" });
    await p.evaluate((b) => window.R.boot(document.getElementById("root"), b, { sent: () => true, dropped: () => {} }), b);
  }
  await p.waitForSelector("[data-virtual=true]");
  return p;
}

const settle = (p) => p.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));

const scrollTo = async (p, sel, where) => {
  await p.evaluate(
    ([sel, where]) => {
      const s = document.querySelector(sel);
      s.scrollTop = { end: s.scrollHeight, mid: s.scrollHeight / 2 }[where] ?? 0;
    },
    [sel, where],
  );
  await settle(p);
};

const listRows = (p) =>
  p.evaluate(() => {
    const l = document.querySelector(".list[data-virtual=true]");
    const rows = [...l.querySelectorAll(":scope > [data-vi]")];
    return { n: rows.length, ids: rows.map((r) => r.dataset.id), nodes: l.querySelectorAll("*").length, size: rows[0]?.getAttribute("aria-setsize") };
  });

for (const how of ["html", "react"]) {
  test(`${how}: a 5,000-row list keeps at most ${MAX} rows mounted at the top, the middle and the bottom`, async () => {
    const p = await page(how, LOG);
    for (const where of ["top", "mid", "end"]) {
      await scrollTo(p, ".list[data-virtual=true]", where);
      const r = await listRows(p);
      ok(r.n > 5 && r.n <= MAX, `${where}: ${r.n} rows mounted`);
      ok(r.nodes < MAX * 20, `${where}: ${r.nodes} nodes`);
      strictEqual(r.size, String(N));
      if (where === "top") strictEqual(r.ids[0], "e0");
      if (where === "mid") ok(r.ids.some((id) => Math.abs(Number(id.slice(1)) - N / 2) < 200), `${where}: ${r.ids[0]}…`);
      if (where === "end") strictEqual(r.ids.at(-1), `e${N - 1}`);
    }
    await p.close();
  });

  test(`${how}: End, Home and the arrows move the focus along a windowed list's rows`, async () => {
    const p = await page(how, LOG);
    const focused = () => p.evaluate(() => document.activeElement?.closest("[data-vi]")?.dataset.id ?? document.activeElement?.tagName);
    await p.focus(".list[data-virtual=true] > [data-vi] button, .list[data-virtual=true] > [data-vi][tabindex], .list[data-virtual=true] > button[data-vi]");
    strictEqual(await focused(), "e0");
    await p.keyboard.press("End");
    await settle(p);
    strictEqual(await focused(), `e${N - 1}`);
    ok((await listRows(p)).n <= MAX);
    await p.keyboard.press("ArrowUp");
    strictEqual(await focused(), `e${N - 2}`);
    await p.keyboard.press("Home");
    await settle(p);
    strictEqual(await focused(), "e0");
    await p.keyboard.press("ArrowDown");
    strictEqual(await focused(), "e1");
    await p.close();
  });

  test(`${how}: a 5,000-row table keeps at most ${MAX} rows mounted with its header, pins, totals and select-all over every row`, async () => {
    const p = await page(how, LEDGER);
    for (const where of ["top", "mid", "end"]) {
      await scrollTo(p, ".tbl[data-virtual=true] .tbw", where);
      const t = await p.evaluate(() => {
        const w = document.querySelector(".tbl[data-virtual=true] .tbw");
        const rows = [...w.querySelectorAll("tbody > tr[data-id]")];
        const th = w.querySelector("thead th:last-child").getBoundingClientRect().top - w.getBoundingClientRect().top;
        const pin = rows[0]?.querySelector(".pin-s");
        return {
          n: rows.length,
          ids: rows.map((r) => r.dataset.id),
          head: Math.round(th),
          pinned: pin ? getComputedStyle(pin).position : null,
          index: rows[0]?.getAttribute("aria-rowindex"),
          count: w.querySelector("table").getAttribute("aria-rowcount"),
          total: w.querySelector("tfoot")?.textContent ?? "",
        };
      });
      ok(t.n > 5 && t.n <= MAX, `${where}: ${t.n} rows mounted`);
      ok(Math.abs(t.head) <= 1, `${where}: the header sits at the top (${t.head})`);
      strictEqual(t.pinned, "sticky");
      strictEqual(t.count, String(N + 1));
      strictEqual(t.index, String(Number(t.ids[0].slice(1)) + 2));
      ok(t.total.replace(/\D/g, "").includes(String((N * (N + 1)) / 2)), t.total);
      if (where === "end") strictEqual(t.ids.at(-1), `t${N - 1}`);
    }
    await p.click("thead .tbc input");
    const picked = await p.evaluate(() => document.querySelector(".tbl .tbh .tbt")?.textContent ?? "");
    ok(picked.replace(/\D/g, "") === String(N), picked);
    await p.close();
  });

  test(`${how}: Home, End and the arrows move a windowed table's cell cursor, mounting the row they reach`, async () => {
    const p = await page(how, LEDGER);
    const cur = () => p.evaluate(() => document.activeElement?.closest("tr")?.dataset.id ?? document.activeElement?.tagName);
    await p.focus("tbody td[data-c]");
    strictEqual(await cur(), "t0");
    await p.keyboard.press("End");
    await settle(p);
    strictEqual(await cur(), `t${N - 1}`);
    await p.keyboard.press("ArrowUp");
    strictEqual(await cur(), `t${N - 2}`);
    await p.keyboard.press("Home");
    await settle(p);
    strictEqual(await cur(), "t0");
    const n = await p.evaluate(() => document.querySelectorAll(".tbw tbody > tr[data-id]").length);
    ok(n <= MAX, `${n} rows mounted`);
    await p.close();
  });
}

test("a list or table under the threshold draws every row, and virtualize forces either way", async () => {
  const p = await page("html", { ...LOG, rows: LOG.rows.slice(0, 50), virtualize: true });
  ok((await listRows(p)).n <= 50);
  await p.evaluate(async (b) => {
    const url = "/blocks.js";
    const B = await import(url);
    const ctx = { screen: "s", act: async () => true, tap: () => {}, open: new Set(), theme: B.plain, store: { get: () => null, put: () => {} } };
    const root = document.getElementById("root");
    root.replaceChildren(B.render({ ...b, rows: b.rows.slice(0, 200) }, ctx), B.render({ ...b, id: "off", rows: b.rows.slice(0, 300), virtualize: false }, ctx));
  }, LOG);
  deepStrictEqual(await p.evaluate(() => [...document.querySelectorAll(".list")].map((l) => [l.dataset.virtual ?? "", l.querySelectorAll(":scope > .row, :scope > .rw").length])), [
    ["", 200],
    ["", 300],
  ]);
  await p.close();
});
