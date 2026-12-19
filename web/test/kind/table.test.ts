import { deepStrictEqual, ok, strictEqual } from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { webkit } from "playwright";
import { defaultPair } from "../../src/gen/schemes.ts";
import { css } from "../../src/theme.ts";

const BASE = "http://blocks.test/";
const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
const table = JSON.parse(read("../../../fixtures/blocks/table.json"));
const commission = JSON.parse(read("../../../fixtures/blocks/table-commission.json"));
const request = JSON.parse(read("../../../fixtures/blocks/table-request.json"));
const PAGE = (lang) =>
  `<!doctype html><html lang=${lang}><meta charset=utf-8><link rel=stylesheet href=blocks.css><style>${css(defaultPair.light)}</style>` +
  `<body><div id=root></div><script type=module>import * as B from "./blocks.js"; window.B = B;</script>`;

function boot(screen) {
  const B = window.B;
  const root = document.getElementById("root");
  window.sent = [];
  window.confirms = [];
  window.tapped = [];
  window.model = screen;
  const ctx = {
    screen: "s",
    act: async (a) => (window.sent.push({ action: a.action, block: a.block, values: a.values }), a.confirm && window.confirms.push(a.confirm), window.hold ? new Promise((done) => (window.done = done)) : !window.no),
    tap: (t) => window.tapped.push(t),
    open: new Set(),
    theme: B.plain,
    store: { get: () => null, put: () => {} },
    held: new Map(),
  };
  const p = B.patcher({ root, draw: (b) => B.render(b, ctx), model: () => window.model });
  window.ops = (ops) => ((window.model = B.apply(window.model, ops)), p.queue(ops), p.flush());
  root.replaceChildren(B.render(screen, ctx));
}

let browser;
before(async () => (browser = await webkit.launch()));
after(() => browser.close());

async function open({ width = 1440, height = 900, lang = "en", block = table, flags = {} } = {}) {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.route("**/*", (r) => {
    const p = r.request().url().slice(BASE.length);
    if (p === "") return r.fulfill({ body: PAGE(lang), contentType: "text/html" });
    if (p === "blocks.js" || p === "blocks.css") return r.fulfill({ body: read(`../../dist/${p}`), contentType: p.endsWith(".css") ? "text/css" : "text/javascript" });
    return r.fulfill({ status: 404 });
  });
  await page.goto(BASE);
  await page.waitForFunction(() => window.B);
  await page.evaluate((f) => Object.assign(window, f), flags);
  await page.evaluate(boot, { type: "screen", id: "s", blocks: [block] });
  const ids = () => page.$$eval(".tbl tbody tr", (rs) => rs.map((r) => r.dataset.id));
  const bar = () => page.$eval(".tbh", (e) => e.innerText.replace(/\s+/g, " ").trim());
  const total = () => page.$eval(".tbl tfoot", (e) => e.innerText.replace(/\s+/g, " ").trim());
  return { page, ids, bar, total };
}

test("a header tap sorts up, then down, then back to the order sent, blanks last both ways", async () => {
  const { page, ids } = await open();
  const due = page.locator("thead th").nth(4);
  deepStrictEqual(await ids(), ["INV-0133", "INV-0136", "INV-0138", "INV-0139", "INV-0143"]);
  await due.locator("button").click();
  strictEqual(await due.getAttribute("aria-sort"), "descending");
  deepStrictEqual(await ids(), ["INV-0139", "INV-0138", "INV-0136", "INV-0133", "INV-0143"]);
  await due.locator("button").click();
  strictEqual(await due.getAttribute("aria-sort"), null);
  deepStrictEqual(await ids(), table.rows.map((r) => r.id));
  await page.locator("thead th").nth(6).locator("button").click();
  deepStrictEqual(await ids(), ["INV-0143", "INV-0139", "INV-0138", "INV-0136", "INV-0133"]);
  await page.close();
});

test("the filter keeps rows with every word, counts them, totals only them, and says when none match", async () => {
  const { page, ids, bar, total } = await open();
  await page.fill(".tbq", "orchard 2569");
  deepStrictEqual(await ids(), ["INV-0133"]);
  ok((await bar()).includes("1 of 5 rows"), await bar());
  strictEqual(await total(), "Total 48,750.00");
  strictEqual(await page.evaluate(() => document.activeElement?.className), "tbq");
  await page.fill(".tbq", "nobody");
  strictEqual(await page.$eval("tbody .empty", (e) => e.textContent), "No rows match “nobody”. clear");
  await page.click("tbody .empty button");
  strictEqual((await ids()).length, 5);
  await page.close();
});

test("ticked rows turn the bar into the bulk bar, whose action sends their ids; a filter that hides one unticks it", async () => {
  const { page, bar } = await open();
  await page.check('[aria-label="Select INV-0133"]');
  await page.check('[aria-label="Select INV-0136"]');
  ok((await bar()).startsWith("2 selected send reminder void"), await bar());
  strictEqual(await page.locator(".tbq").count(), 0);
  ok(await page.$eval('thead [aria-label="Select all shown rows"]', (e) => e.indeterminate));
  await page.click("text=send reminder");
  deepStrictEqual(await page.evaluate(() => window.sent), [{ action: "remind", block: "invoices", values: { rows: ["INV-0133", "INV-0136"] } }]);
  strictEqual(await page.evaluate(() => window.tapped.length), 0);
  await page.click(".tbh >> text=clear");
  await page.fill(".tbq", "bluepeak");
  await page.check('thead [aria-label="Select all shown rows"]');
  ok((await bar()).startsWith("1 selected"), await bar());
  await page.click(".tbh >> text=export");
  await page.click(".tbm >> text=CSV");
  deepStrictEqual((await page.evaluate(() => window.sent))[1], {
    action: "export",
    block: "invoices",
    values: { format: "csv", columns: ["inv", "client", "status", "due", "late", "amount"], sort: { by: "due", dir: "asc" }, q: "bluepeak", facets: {}, filters: [], rows: ["INV-0136"] },
  });
  await page.close();
});

test("the columns menu hides a column but never the first, and a row tap taps the row", async () => {
  const { page } = await open();
  await page.click("text=columns");
  ok(await page.isDisabled('[aria-label="Show Invoice"]'));
  await page.uncheck('[aria-label="Show Status"]');
  deepStrictEqual(await page.$$eval("thead th", (t) => t.map((e) => e.textContent).filter(Boolean)), ["Invoice", "Client", "Due↑", "Overduedays", "Amount฿"]);
  ok(await page.isVisible("text=columns · 1 hidden"));
  await page.click("td >> text=Tidewater Bakery");
  deepStrictEqual(await page.evaluate(() => window.tapped), [{ open: "/invoice/INV-0139" }]);
  await page.close();
});

test("row ops change, add and remove rows in place: the sort and filter stay, a changed or new row gets its edge", async () => {
  const { page, ids, total } = await open();
  await page.fill(".tbq", "INV-01");
  const row = (id, amount) => ({ id, cells: { inv: id, client: "New Co", status: { text: "sent", tone: "done" }, due: "2026-10-01", amount } });
  await page.evaluate(
    (ops) => window.ops(ops),
    [
      { op: "merge", id: "INV-0139", fields: { cells: { ...table.rows[3].cells, amount: 1 } } },
      { op: "insert", into: "invoices", block: row("INV-0150", 2) },
      { op: "remove", id: "INV-0136" },
    ],
  );
  deepStrictEqual(await ids(), ["INV-0150", "INV-0133", "INV-0138", "INV-0139", "INV-0143"]);
  deepStrictEqual(await page.$$eval("tr.chg", (rs) => rs.map((r) => r.dataset.id)), ["INV-0150", "INV-0139"]);
  strictEqual(await page.inputValue(".tbq"), "INV-01");
  strictEqual(await total(), "Total 80,253.00");
  await page.close();
});

test("on a phone each row is a title, its tag and value, then a meta line; the head row is hidden", async () => {
  const { page } = await open({ width: 390 });
  strictEqual(await page.$eval(".tbl thead", (e) => getComputedStyle(e).display), "none");
  const first = await page.$eval(".tbl tbody tr", (r) => [...r.children].filter((c) => getComputedStyle(c).display !== "none").map((c) => c.className.split(" ").find((k) => k.startsWith("p-"))));
  deepStrictEqual(first, [undefined, "p-meta", "p-title", "p-tag", "p-meta", "p-meta", "p-value"]);
  ok(await page.isVisible(".tbh .tbk"));
  ok(await page.isVisible(".tbs"));
  const box = await page.locator("tbody .tbc .tbtk").first().boundingBox();
  ok(box && box.width >= 44 && box.height >= 44, `checkbox wrapper ${JSON.stringify(box)}`);
  await page.mouse.click(box.x + 2, box.y + 2);
  strictEqual(await page.evaluate(() => window.tapped.length), 0);
  ok(await page.isChecked('[aria-label="Select INV-0133"]'));
  await page.close();
});

test("a Buddhist-Era date has Thai month names on a Thai page, English ones otherwise", async () => {
  const th = await open({ lang: "th" });
  ok((await th.page.$eval(".tbl tbody", (e) => e.innerText)).includes("18 ต.ค. 2569"));
  await th.page.close();
  const en = await open();
  ok((await en.page.$eval(".tbl tbody", (e) => e.innerText)).includes("18 Oct 2569"));
  await en.page.close();
});

const grid = JSON.parse(read("../../../fixtures/blocks/table-grid.json"));
const opened = { ...grid, rows: grid.rows.map((r) => (r.fold ? { ...r, fold: { open: true } } : r)) };
const at = (page, row, col) => page.locator(`tr[data-id="${row}"] > td[data-c="${col}"]`);
const said = (page, sel) => page.$eval(sel, (e) => e.innerText.replace(/\s+/g, " ").trim());

test("typing into a grid cell works out its row, its group and the totals before anything is sent; Enter sends one cell edit", async () => {
  const { page, total } = await open({ block: grid });
  ok((await total()).includes("68,984.00"), await total());
  await at(page, "p1", "qty").click();
  await at(page, "p1", "qty").locator("input").fill("48");
  strictEqual(await at(page, "p1", "cost").innerText(), "20,664.00");
  strictEqual(await said(page, 'tr[data-id="g-pipe"] > td[data-l="Cost"]'), "23,058.00");
  ok((await total()).includes("72,428.00"), await total());
  deepStrictEqual(await page.evaluate(() => window.sent), []);
  await page.evaluate(() => (window.hold = true));
  await page.keyboard.press("Enter");
  deepStrictEqual(await page.evaluate(() => window.sent), [{ action: "set-cell", block: "grid", values: { cell: { row: "p1", column: "qty", value: 48 } } }]);
  strictEqual(await at(page, "p1", "qty").getAttribute("aria-busy"), "true");
  ok((await at(page, "p1", "final").getAttribute("class")).includes("wait"));
  deepStrictEqual(await page.evaluate(() => [document.activeElement.parentElement.dataset.id, document.activeElement.dataset.c]), ["p2", "qty"]);
  await page.evaluate(() => window.done(false));
  await page.waitForFunction(() => !document.querySelector('tr[data-id="p1"] > td[data-c="final"]').classList.contains("wait"));
  strictEqual(await at(page, "p1", "qty").innerText(), "40");
  await page.close();
});

test("a value the column can't take sends nothing and puts the cell back; a refused edit shows the data's value with a red edge", async () => {
  const { page } = await open({ block: opened });
  await at(page, "v1", "qty").click();
  await at(page, "v1", "qty").locator("input").fill("8x");
  ok((await at(page, "v1", "qty").getAttribute("class")).includes("bad"));
  strictEqual(await at(page, "v1", "qty").locator(".tbx").innerText(), "not a number");
  strictEqual(await at(page, "v1", "cost").innerText(), "18,480.00");
  await page.keyboard.press("Enter");
  strictEqual(await at(page, "v1", "qty").innerText(), "4");
  await page.evaluate(() => (window.no = true));
  await at(page, "v2", "qty").focus();
  await page.keyboard.press("8");
  await page.keyboard.press("Tab");
  await page.waitForFunction(() => document.querySelector('tr[data-id="v2"] > td[data-c="qty"]').classList.contains("no"));
  strictEqual(await at(page, "v2", "qty").innerText(), "6");
  deepStrictEqual(await page.evaluate(() => window.sent.map((a) => a.values.cell)), [{ row: "v2", column: "qty", value: 8 }]);
  await page.close();
});

test("a sorted grid sorts items within their groups, takes the handles away and says why; as sent puts them back", async () => {
  const { page, ids, bar } = await open({ block: opened });
  strictEqual(await page.locator(".tbg .b-hd").count(), 8);
  await page.getByRole("button", { name: "Cost ฿", exact: true }).click();
  deepStrictEqual(await ids(), ["g-pipe", "p2", "p1", "g-valve", "v2", "v1", "g-lab", "l2", "l1"]);
  strictEqual(await page.locator(".tbg").count(), 0);
  ok((await bar()).includes("sorted, so rows stay put"), await bar());
  await page.locator(".tbh button", { hasText: "as sent" }).click();
  deepStrictEqual(await ids(), grid.rows.map((r) => r.id));
  strictEqual(await page.locator(".tbg .b-hd").count(), 8);
  await page.close();
});

test("on a phone a grid row opens its sheet, whose field sends its own cell edit when it is left", async () => {
  const { page } = await open({ block: opened, width: 390 });
  await page.locator('tr[data-id="v2"] .tbo button').click();
  const sheet = page.locator(".tbsh [role=dialog]");
  strictEqual(await sheet.getAttribute("aria-label"), "Edit Ball valve 2in");
  await sheet.getByLabel("Qty, Ball valve 2in").fill("8");
  ok((await sheet.innerText()).includes("14,520.00"), await sheet.innerText());
  await page.keyboard.press("Tab");
  deepStrictEqual(await page.evaluate(() => window.sent), [{ action: "set-cell", block: "grid", values: { cell: { row: "v2", column: "qty", value: 8 } } }]);
  await page.close();
});

test("a folded group draws only its own row, with its count, subtotals and own figures; its named toggle sends fold by click or key", async () => {
  const { page, ids } = await open({ block: grid });
  deepStrictEqual(await ids(), ["g-pipe", "p1", "p2", "g-valve", "g-lab", "l1", "l2"]);
  deepStrictEqual(await page.$$eval(".tbfd", (bs) => bs.map((b) => [b.closest("tr").dataset.id, b.getAttribute("aria-label"), b.getAttribute("aria-expanded"), b.textContent])), [
    ["g-pipe", "Collapse Pipework", "true", "▾"],
    ["g-valve", "Expand Valves", "false", "▸"],
  ]);
  strictEqual(await said(page, 'tr[data-id="g-valve"] > td[data-l="Item"]'), "▸ Valves 2");
  strictEqual(await said(page, 'tr[data-id="g-valve"] > td[data-l="Cost"]'), "29,370.00");
  strictEqual(await said(page, 'tr[data-id="g-valve"] > td[data-l="Final"]'), "36,000.00");
  strictEqual(await said(page, 'tr[data-id="g-valve"] > td[data-l="Margin"]'), "15");
  strictEqual(await said(page, 'tr[data-id="g-lab"] > td[data-l="Final"]'), "24,800.00");
  await page.getByRole("button", { name: "Expand Valves" }).click();
  await page.getByRole("button", { name: "Collapse Pipework" }).focus();
  await page.keyboard.press("Enter");
  deepStrictEqual(await page.evaluate(() => window.sent), [
    { action: "fold", block: "grid", values: { row: "g-valve", open: true } },
    { action: "fold", block: "grid", values: { row: "g-pipe", open: false } },
  ]);
  strictEqual(await page.locator(".tbl .tbi").count(), 0);
  await page.fill(".tbq", "ball");
  deepStrictEqual(await ids(), ["g-valve"]);
  await page.close();
});

test("a group row's own editable cell edits like an item's and sends its cell edit with the group's id", async () => {
  const { page } = await open({ block: grid, flags: { hold: true } });
  strictEqual(await at(page, "g-pipe", "margin").getAttribute("aria-label"), "Margin, Pipework, 20");
  strictEqual(await at(page, "g-pipe", "margin").getAttribute("data-act"), "set-cell");
  await at(page, "g-pipe", "margin").click();
  await at(page, "g-pipe", "margin").locator("input").fill("22");
  await page.keyboard.press("Enter");
  deepStrictEqual(await page.evaluate(() => window.sent), [{ action: "set-cell", block: "grid", values: { cell: { row: "g-pipe", column: "margin", value: 22 } } }]);
  strictEqual(await at(page, "g-pipe", "margin").getAttribute("aria-busy"), "true");
  strictEqual(await at(page, "g-pipe", "margin").innerText(), "22");
  await at(page, "p1", "margin").focus();
  await page.keyboard.press("ArrowUp");
  deepStrictEqual(await page.evaluate(() => [document.activeElement.parentElement.dataset.id, document.activeElement.dataset.c]), ["g-pipe", "margin"]);
  await page.close();
});

const costs = JSON.parse(read("../../../fixtures/blocks/table-costs.json"));

test("a toned row is tinted with an edge bar, an estimated cell is italic in the warn colour, and hide drops the bar's count and columns menu", async () => {
  const { page, bar } = await open({ block: costs });
  const look = (sel) => page.$eval(sel, (e) => { const s = getComputedStyle(e); return { bg: s.backgroundColor, edge: s.boxShadow, italic: s.fontStyle, color: s.color }; });
  ok((await page.getAttribute('tr[data-id="c200"]', "class")).split(" ").includes("tn-warn"));
  const [warm, plain] = [await look('tr[data-id="c200"] > td:first-child'), await look('tr[data-id="c100"] > td:first-child')];
  ok(warm.bg !== plain.bg, `${warm.bg} tints past ${plain.bg}`);
  ok(warm.edge !== plain.edge, warm.edge);
  const [guess, known] = [await look('tr[data-id="c300"] > td[data-l="Actual"]'), await look('tr[data-id="c100"] > td[data-l="Actual"]')];
  ok(guess.italic === "italic" && known.italic === "normal");
  ok(guess.color !== known.color, guess.color);
  strictEqual(await page.locator('tr[data-id="c300"] > td.est').count(), 1);
  ok(!(await bar()).includes("rows"), await bar());
  strictEqual(await page.locator(".tbh .tbn").count(), 0);
  strictEqual(await page.getByRole("button", { name: "columns" }).count(), 0);
  const shown = await open({ block: { ...costs, hide: null } });
  ok((await shown.bar()).includes("4 rows"), await shown.bar());
  strictEqual(await shown.page.getByRole("button", { name: "columns" }).count(), 1);
  await shown.page.close();
  await page.close();
});

const paging = { ...table, sort: null, more: { action: "more-invoices", cursor: "c1" } };
const next = (id, amount) => ({ id, cells: { inv: id, client: "Late Co", status: { text: "sent", tone: "done" }, due: "2026-12-01", amount } });
const busy = (page) => page.$eval(".tbl table", (t) => t.getAttribute("aria-busy"));
const tbn = (page) => page.$eval(".tbh .tbn", (e) => e.textContent);

test("a table with more asks for the next page once while its loading row is in view; the app's rows and new cursor load the next, no more ends it", async () => {
  const { page, ids } = await open({ block: paging, flags: { hold: true } });
  await page.waitForFunction(() => window.sent.length === 1);
  deepStrictEqual(await page.evaluate(() => window.sent), [{ action: "more-invoices", block: "invoices", values: { cursor: "c1" } }]);
  strictEqual(await said(page, ".tbl tr.tbmo"), "Loading more");
  strictEqual(await busy(page), "true");
  strictEqual(await tbn(page), "5 loaded, more below");
  strictEqual(await page.$eval(".tbl tfoot .tbml", (e) => e.textContent), "of 5 loaded");
  await page.fill(".tbq", "INV-0133");
  strictEqual(await tbn(page), "1 of 5 loaded");
  strictEqual(await page.$eval(".tbl tfoot .tbml", (e) => e.textContent), "of 1 shown");
  await page.fill(".tbq", "");
  await page.click('th[data-l="Amount"] button');
  strictEqual(await tbn(page), "5 loaded, more below · sorted among these");
  await page.click('th[data-l="Amount"] button');
  await page.click('th[data-l="Amount"] button');
  strictEqual(await page.evaluate(() => window.sent.length), 1);
  await page.evaluate(
    (ops) => (window.ops(ops), window.done(true)),
    [
      { op: "insert", into: "invoices", block: next("INV-0150", 9_000) },
      { op: "merge", id: "invoices", fields: { more: { action: "more-invoices", cursor: "c2" } } },
    ],
  );
  await page.waitForFunction(() => window.sent.length === 2);
  deepStrictEqual(await page.evaluate(() => window.sent[1].values), { cursor: "c2" });
  strictEqual(await page.$eval(".b-sr[aria-live=polite]", (e) => e.textContent), "1 more row loaded, 6 in all");
  ok((await ids()).includes("INV-0150"));
  await page.evaluate((ops) => (window.ops(ops), window.done(true)), [{ op: "merge", id: "invoices", fields: { more: null } }]);
  strictEqual(await page.$$eval(".tbl tr.tbmo", (rs) => rs.length), 0);
  strictEqual(await busy(page), null);
  strictEqual(await tbn(page), "6 rows");
  strictEqual(await page.$$eval(".tbl tfoot .tbml", (es) => es.length), 0);
  strictEqual(await page.evaluate(() => window.sent.length), 2);
  await page.close();
});

test("a refused page turns the loading row into a retry that a redraw keeps; only its load more sends the same cursor again", async () => {
  const { page } = await open({ block: { ...paging, id: "refused" }, flags: { no: true } });
  await page.waitForSelector(".tbl tr.tbmo.no");
  strictEqual(await said(page, ".tbl tr.tbmo"), "Couldn’t load more. load more");
  strictEqual(await busy(page), "false");
  await page.fill(".tbq", "INV");
  await page.fill(".tbq", "");
  strictEqual(await said(page, ".tbl tr.tbmo"), "Couldn’t load more. load more");
  strictEqual(await page.evaluate(() => window.sent.length), 1);
  await page.evaluate(() => ((window.no = false), (window.hold = true)));
  await page.click(".tbl tr.tbmo button");
  deepStrictEqual(await page.evaluate(() => window.sent.map((a) => a.values)), [{ cursor: "c1" }, { cursor: "c1" }]);
  strictEqual(await said(page, ".tbl tr.tbmo"), "Loading more");
  strictEqual(await busy(page), "true");
  await page.close();
});

test("out of view nothing loads; a tick box on the last row reached by keyboard loads, and focus stays on that row after the page lands", async () => {
  const rows = Array.from({ length: 30 }, (_, i) => next(`OT-${100 + i}`, i));
  const { page } = await open({ block: { ...paging, id: "ot", rows }, flags: { hold: true } });
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  strictEqual(await page.evaluate(() => window.sent.length), 0);
  await page.focus('tr[data-id="OT-129"] input');
  await page.waitForFunction(() => window.sent.length === 1);
  await page.evaluate(
    (ops) => (window.ops(ops), window.done(true)),
    [
      { op: "insert", into: "ot", block: next("OT-130", 1) },
      { op: "merge", id: "ot", fields: { more: null } },
    ],
  );
  await page.waitForFunction(() => document.activeElement?.closest("tr")?.dataset.id === "OT-129");
  strictEqual(await page.$$eval(".tbl tbody tr", (rs) => rs.length), 31);
  await page.close();
});

test("a list with more shows a quiet loading row under its last row, asks once, and takes the app's new rows", async () => {
  const list = { type: "list", id: "notes", more: { action: "more-notes", cursor: "n3" }, rows: ["a", "b", "c"].map((id) => ({ type: "row", id, title: id.toUpperCase() })) };
  const { page } = await open({ block: list, flags: { hold: true } });
  await page.waitForFunction(() => window.sent.length === 1);
  deepStrictEqual(await page.evaluate(() => window.sent), [{ action: "more-notes", block: "notes", values: { cursor: "n3" } }]);
  deepStrictEqual(await page.$$eval(".list > *", (es) => es.map((e) => e.dataset.id ?? e.className)), ["a", "b", "c", "lsm"]);
  strictEqual(await page.$eval(".list", (e) => e.getAttribute("aria-busy")), "true");
  await page.evaluate(
    (ops) => (window.ops(ops), window.done(true)),
    [
      { op: "insert", into: "notes", block: { type: "row", id: "d", title: "D" } },
      { op: "merge", id: "notes", fields: { more: null } },
    ],
  );
  deepStrictEqual(await page.$$eval(".list > *", (es) => es.map((e) => e.dataset.id ?? e.className)), ["a", "b", "c", "d"]);
  strictEqual(await page.$eval(".b-sr[aria-live=polite]", (e) => e.textContent), "1 more row loaded, 4 in all");
  await page.close();
});

test("while a cell editor is open, scrolling the loading row into view holds the load and says so; nothing is sent", async () => {
  const { page } = await open({ block: { ...opened, rows: opened.rows.slice(0, -1), more: { action: "more-grid", cursor: "g1" } }, height: 300, flags: { hold: true } });
  const frames = () => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  await frames();
  strictEqual(await page.evaluate(() => window.sent.length), 0);
  await at(page, "p1", "qty").click();
  await at(page, "p1", "qty").locator("input").waitFor();
  await page.$eval(".tbw", (w) => (w.scrollTop = w.scrollHeight));
  await page.waitForFunction(() => document.querySelector(".tbl tr.tbmo")?.textContent !== "Loading more");
  strictEqual(await said(page, ".tbl tr.tbmo"), "more below · loads once the row is placed");
  strictEqual(await page.$eval(".tbl table", (t) => t.getAttribute("aria-busy")), "false");
  deepStrictEqual(await page.evaluate(() => window.sent), []);
  await page.close();
});

const trend = JSON.parse(read("../../../fixtures/blocks/table-trend.json"));

test("a spark cell is a named line in the column's tone, rising where its numbers rise; a row with none is blank", async () => {
  const { page } = await open({ block: trend });
  const sparks = await page.$$eval(".tbl td.k-spark", (ts) => ts.map((t) => [t.querySelector("svg")?.getAttribute("role") ?? null, t.querySelector("svg")?.getAttribute("aria-label") ?? null]));
  deepStrictEqual(sparks, [["img", "280, 310, 295, 350, 390, 412"], ["img", "160, 150, 171, 140, 131, 127"], ["img", "88, 88, 88, 88, 88, 88"], [null, null]]);
  const [first, last] = await page.$eval("tr[data-id=cash] polyline", (p) => {
    const box = p.ownerSVGElement.getBoundingClientRect(), pts = [...p.points];
    const at = (q) => [q.x / 100, q.y / 24];
    return [at(pts[0]), at(pts[pts.length - 1])].map(([x, y]) => [Math.round(box.left + x * box.width), Math.round(box.top + y * box.height)]);
  });
  ok(last[0] > first[0] && last[1] < first[1]);
  const look = await page.$eval("tr[data-id=cash] svg", (s) => {
    const probe = Object.assign(document.createElement("i"), { style: "color:var(--g)" });
    s.closest(".tbl").append(probe);
    return [s.getBoundingClientRect().width > 40, getComputedStyle(s.querySelector("polyline")).stroke === getComputedStyle(probe).color];
  });
  deepStrictEqual(look, [true, true]);
  await page.close();
});

test("on a phone a spark sits under the row's value with no label, or is hidden", async () => {
  const { page } = await open({ width: 390, block: trend });
  const place = await page.$eval("tr[data-id=cash]", (r) => {
    const v = r.querySelector(".p-value").getBoundingClientRect(), s = r.querySelector(".k-spark").getBoundingClientRect();
    return [s.top >= v.bottom, Math.abs(s.right - v.right) < 2, getComputedStyle(r.querySelector(".k-spark"), "::before").content];
  });
  deepStrictEqual(place, [true, true, "none"]);
  const hidden = { ...trend, columns: trend.columns.map((c) => (c.kind === "spark" ? { ...c, phone: "hide" } : c)) };
  await page.evaluate(boot, { type: "screen", id: "s", blocks: [hidden] });
  strictEqual(await page.$eval("tr[data-id=cash] .k-spark", (t) => getComputedStyle(t).display), "none");
  await page.close();
});

const needs = JSON.parse(read("../../../fixtures/blocks/table-requirements.json"));

test("a check cell is a named tick box: a click sends its cell edit, shown ticked while out; a refused one goes back with a red edge", async () => {
  const { page } = await open({ block: needs });
  const box = (row, col) => at(page, row, col).locator("input[type=checkbox]");
  strictEqual(await box("med", "welder").getAttribute("aria-label"), "Welder ×2, Medical check");
  deepStrictEqual([await box("med", "welder").isChecked(), await box("med", "rigger").isChecked()], [false, true]);
  strictEqual(await box("height", "lead").isChecked(), false);
  await page.evaluate(() => (window.hold = true));
  await at(page, "med", "welder").click();
  deepStrictEqual(await page.evaluate(() => window.sent), [{ action: "set-need", block: "requirements", values: { cell: { row: "med", column: "welder", value: true } } }]);
  strictEqual(await at(page, "med", "welder").getAttribute("aria-busy"), "true");
  strictEqual(await box("med", "welder").isChecked(), true);
  await page.evaluate(() => window.done(false));
  await page.waitForFunction(() => document.querySelector('tr[data-id="med"] > td[data-c="welder"]').classList.contains("no"));
  strictEqual(await box("med", "welder").isChecked(), false);
  await page.close();
});

test("Space on a check cell sends the opposite tick; a blank one sends a tick; typing a letter sends nothing", async () => {
  const { page } = await open({ block: needs });
  await at(page, "id", "rigger").focus();
  await page.keyboard.press("x");
  await page.keyboard.press("Space");
  await at(page, "height", "lead").focus();
  await page.keyboard.press("Enter");
  deepStrictEqual(await page.evaluate(() => window.sent.map((a) => a.values.cell)), [
    { row: "id", column: "rigger", value: false },
    { row: "height", column: "lead", value: true },
  ]);
  await page.close();
});

test("check cells keep the row as short as a text row", async () => {
  const { page } = await open({ block: needs });
  const tall = () => page.$eval('tr[data-id="med"]', (r) => r.getBoundingClientRect().height);
  const ticks = await tall();
  const plain = { ...needs, columns: needs.columns.filter((c) => c.kind !== "check") };
  await page.evaluate(boot, { type: "screen", id: "s", blocks: [plain] });
  strictEqual(ticks, await tall());
  await page.close();
});

test("on a phone a check cell's sheet field is a tick box that sends its own cell edit", async () => {
  const { page } = await open({ block: needs, width: 390 });
  await page.locator('tr[data-id="weld"] .tbo button').click();
  const sheet = page.locator(".tbsh [role=dialog]");
  await sheet.getByLabel("Welder ×2, Welding licence").click();
  deepStrictEqual(await page.evaluate(() => window.sent.map((a) => a.values.cell)), [{ row: "weld", column: "welder", value: false }]);
  await page.close();
});

const lines = JSON.parse(read("../../../fixtures/blocks/table-lines.json"));

test("a pick cell draws its option's label; Enter opens its options, ArrowDown and Enter send one cell edit with the new value", async () => {
  const { page } = await open({ block: lines });
  deepStrictEqual([await at(page, "valve", "unit").innerText(), await at(page, "valve", "ccy").innerText()], ["piece", "US dollar"]);
  await at(page, "pipe", "unit").focus();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  const menu = page.getByRole("menu", { name: "Unit, Gate valve 3in" });
  strictEqual(await menu.getByRole("menuitemradio", { checked: true }).innerText(), "piece");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  deepStrictEqual(await page.evaluate(() => window.sent), [{ action: "set-line", block: "lines", values: { cell: { row: "valve", column: "unit", value: "m" } } }]);
  strictEqual(await menu.count(), 0);
  await page.close();
});

test("Esc closes a pick cell's options and sends nothing; a typed value outside the options sends nothing and shows the cell's error", async () => {
  const { page } = await open({ block: lines });
  await at(page, "crane", "ccy").click();
  await page.keyboard.press("Escape");
  strictEqual(await page.getByRole("menu").count(), 0);
  await at(page, "crane", "ccy").focus();
  await page.keyboard.press("G");
  await at(page, "crane", "ccy").locator("input").fill("GBP");
  ok((await at(page, "crane", "ccy").getAttribute("class")).includes("bad"));
  strictEqual(await at(page, "crane", "ccy").locator(".tbx").innerText(), "not an option");
  await page.keyboard.press("Enter");
  strictEqual(await at(page, "crane", "ccy").innerText(), "Euro");
  deepStrictEqual(await page.evaluate(() => window.sent), []);
  await page.close();
});

test("a calc reads a pick cell's value and works it out again when a pick changes it", async () => {
  const code = { id: "code", label: "Code", kind: "text" };
  const block = { ...lines, columns: [...lines.columns, code], calc: { code: { cat: [{ get: "qty" }, " ", { get: "unit" }] } } };
  const { page } = await open({ block, flags: { hold: true } });
  strictEqual(await at(page, "fitter", "code").innerText(), "6 day");
  await at(page, "fitter", "unit").click();
  await page.getByRole("menuitemradio", { name: "metre" }).click();
  strictEqual(await at(page, "fitter", "code").innerText(), "6 m");
  await page.close();
});

test("on a phone a pick cell is the row's tag, and its sheet field opens the same options", async () => {
  const { page } = await open({ block: lines, width: 390 });
  ok((await at(page, "pipe", "unit").getAttribute("class")).includes("p-tag"));
  await page.locator('tr[data-id="crane"] .tbo button').click();
  const sheet = page.locator(".tbsh [role=dialog]");
  await sheet.locator("button", { hasText: "Euro" }).click();
  await page.getByRole("menuitemradio", { name: "Thai baht" }).click();
  deepStrictEqual(await page.evaluate(() => window.sent.map((a) => a.values.cell)), [{ row: "crane", column: "ccy", value: "THB" }]);
  await page.close();
});

const budget = JSON.parse(read("../../../fixtures/blocks/table-budget.json"));
const matrix = JSON.parse(read("../../../fixtures/blocks/table-matrix.json"));

test("density switcher toggles compact, default and comfortable row heights, respects hide: density, and keeps 44px phone tap targets", async () => {
  const { page } = await open();
  const rowH = () => page.$eval(".tbl tbody tr", (r) => r.getBoundingClientRect().height);
  strictEqual(await page.$eval(".tbl", (e) => e.dataset.density), undefined);
  const defH = await rowH();
  await page.locator(".tbh button", { hasText: "density" }).click();
  await page.getByRole("radio", { name: "Compact" }).click();
  strictEqual(await page.$eval(".tbl", (e) => e.dataset.density), "compact");
  ok(await page.locator(".tbh button", { hasText: "density · compact" }).isVisible());
  const compactH = await rowH();
  ok(compactH < defH, `compact ${compactH} < default ${defH}`);
  await page.locator(".tbh button", { hasText: "density · compact" }).click();
  await page.getByRole("radio", { name: "Comfortable" }).click();
  strictEqual(await page.$eval(".tbl", (e) => e.dataset.density), "comfortable");
  const comfyH = await rowH();
  ok(comfyH > defH, `comfortable ${comfyH} > default ${defH}`);
  await page.locator(".tbh button", { hasText: "density · comfortable" }).click();
  await page.getByRole("radio", { name: "Comfortable" }).focus();
  await page.keyboard.press("Escape");
  strictEqual(await page.evaluate(() => document.activeElement?.textContent?.trim()), "density · comfortable");
  await page.close();

  const hidden = await open({ block: { ...table, hide: ["density"] } });
  strictEqual(await hidden.page.locator(".tbh button", { hasText: "density" }).count(), 0);
  await hidden.page.close();

  const phone = await open({ width: 390, block: { ...table, density: "compact" } });
  await phone.page.locator(".tbh button", { hasText: "density · compact" }).click();
  const metrics = await phone.page.evaluate(() => ({
    row: document.querySelector(".tbl tbody tr").getBoundingClientRect().height,
    sort: document.querySelector(".tbs").getBoundingClientRect().height,
    density: document.querySelector(".tbmd").getBoundingClientRect().height,
  }));
  ok(metrics.row >= 44, `phone compact row ${metrics.row}px >= 44px`);
  ok(metrics.sort >= 44, `phone sort ${metrics.sort}px >= 44px`);
  ok(metrics.density >= 44, `phone density ${metrics.density}px >= 44px`);
  await phone.page.close();
});

test("column resize handles drag, cancel on Escape, double-click auto-fit/reset, keyboard resize, sync totals/pins, and reset widths", async () => {
  const { page } = await open({ block: budget });
  const handle = page.getByRole("separator", { name: "Resize Line column" });
  const widths = () =>
    page.evaluate(() => ({
      th: Math.round(document.querySelector('thead th[data-l="Line"]').getBoundingClientRect().width),
      td: Math.round(document.querySelector('tbody td[data-l="Line"]').getBoundingClientRect().width),
      tf: Math.round(document.querySelector('tfoot th[scope="row"]').getBoundingClientRect().width),
    }));
  const before = await widths();
  const box = await handle.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 80, box.y + box.height / 2);
  await page.mouse.up();
  const dragged = await widths();
  ok(dragged.th > before.th + 40, `dragged width ${dragged.th} > ${before.th}`);
  ok(Math.abs(dragged.th - dragged.td) <= 1 && Math.abs(dragged.th - dragged.tf) <= 1, JSON.stringify(dragged));

  const box2 = await handle.boundingBox();
  await page.mouse.move(box2.x + box2.width / 2, box2.y + box2.height / 2);
  await page.mouse.down();
  await page.mouse.move(box2.x + box2.width / 2 + 60, box2.y + box2.height / 2);
  await page.keyboard.press("Escape");
  await page.mouse.up();
  strictEqual((await widths()).th, dragged.th);

  await handle.focus();
  await page.keyboard.press("ArrowRight");
  strictEqual((await widths()).th, dragged.th + 16);
  await page.keyboard.press("Shift+ArrowRight");
  strictEqual((await widths()).th, dragged.th + 64);
  await page.keyboard.press("Home");
  strictEqual((await widths()).th, before.th);

  await handle.dblclick();
  const fitted = await widths();
  ok(fitted.th >= 72 && fitted.th <= 640, `auto-fit ${fitted.th}`);
  await handle.dblclick();
  strictEqual((await widths()).th, before.th);

  await handle.focus();
  await page.keyboard.press("Shift+ArrowRight");
  await page.locator(".tbh button", { hasText: "columns" }).click();
  await page.locator(".tbm button", { hasText: "reset widths" }).click();
  strictEqual((await widths()).th, before.th);
  await page.close();

  const phone = await open({ block: matrix, width: 390 });
  strictEqual(await phone.page.$eval(".tbrs", (e) => getComputedStyle(e).display), "none");
  await phone.page.close();
});

test("pinned columns draw dividers and scrim only while scrolled, support dark mode, and enforce 50% narrow pin budget", async () => {
  const { page } = await open({ block: budget });
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  const state = () =>
    page.evaluate(() => {
      const w = document.querySelector(".tbw");
      const s = document.querySelector("thead th.pin-s-edge");
      const e = document.querySelector("thead th.pin-e-edge");
      return {
        start: w.dataset.scrollStart ?? null,
        end: w.dataset.scrollEnd ?? null,
        sOp: s ? Number.parseFloat(getComputedStyle(s, "::before").opacity) : -1,
        eOp: e ? Number.parseFloat(getComputedStyle(e, "::before").opacity) : -1,
        max: w.scrollWidth - w.clientWidth,
      };
    });
  const atStart = await state();
  strictEqual(atStart.start, null);
  strictEqual(atStart.end, "true");
  strictEqual(atStart.sOp, 0);
  strictEqual(atStart.eOp, 1);

  await page.$eval(".tbw", (w) => (w.scrollLeft = 180));
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  const mid = await state();
  strictEqual(mid.start, "true");
  strictEqual(mid.end, "true");
  strictEqual(mid.sOp, 1);
  strictEqual(mid.eOp, 1);

  await page.$eval(".tbw", (w) => (w.scrollLeft = w.scrollWidth));
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  const atEnd = await state();
  strictEqual(atEnd.start, "true");
  strictEqual(atEnd.end, null);
  strictEqual(atEnd.sOp, 1);
  strictEqual(atEnd.eOp, 0);

  await page.addStyleTag({ content: css(defaultPair.dark) });
  await page.$eval(".tbw", (w) => (w.scrollLeft = 180));
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  const darkMid = await state();
  strictEqual(darkMid.sOp, 1);
  strictEqual(darkMid.eOp, 1);
  await page.close();

  const narrowCols = budget.columns.map((c, i) => (i === 1 ? { ...c, pin: "start" } : c));
  const narrow = await open({ block: { ...budget, columns: narrowCols, phone: "grid" }, width: 390 });
  await narrow.page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  const pins = await narrow.page.evaluate(() => ({
    lineOff: document.querySelector('thead th[data-l="Line"]').classList.contains("pin-off"),
    deptOff: document.querySelector('thead th[data-l="Department"]').classList.contains("pin-off"),
    startEdges: [...document.querySelectorAll("thead tr:last-child th.pin-s-edge")].map((e) => e.dataset.l),
  }));
  strictEqual(pins.lineOff, false);
  strictEqual(pins.deptOff, true);
  deepStrictEqual(pins.startEdges, ["Line"]);
  await narrow.page.close();

  const fits = await open({ block: { ...budget, columns: budget.columns.slice(0, 2) }, width: 1440 });
  await fits.page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  const noOver = await fits.page.$eval(".tbw", (w) => [w.dataset.scrollStart ?? null, w.dataset.scrollEnd ?? null]);
  deepStrictEqual(noOver, [null, null]);
  await fits.page.close();
});

const rates = JSON.parse(read("../../../fixtures/blocks/table-rates.json"));

test("editable columns default to fill within their group, fill: false opts out, and dragging previews, clamps, cancels on Escape, and sends one edit per filled row", async () => {
  const { page } = await open({ block: rates });
  strictEqual(await at(page, "w1", "worker").locator(".tbfh").count(), 0);
  strictEqual(await at(page, "w1", "worker").getAttribute("data-fill"), null);
  strictEqual(await at(page, "w1", "rate").getAttribute("data-fill"), "group");
  strictEqual(await at(page, "w1", "fuel").getAttribute("data-fill"), "all");
  strictEqual(await at(page, "w1", "rate").locator(".tbfh").count(), 1);
  strictEqual(await at(page, "w3", "rate").locator(".tbfh").count(), 0);
  const start = await at(page, "w1", "rate").locator(".tbfh").boundingBox();
  const w3 = await at(page, "w3", "rate").boundingBox();
  const w4 = await at(page, "w4", "rate").boundingBox();
  await page.mouse.move(start.x + start.width / 2, start.y + start.height / 2);
  await page.mouse.down();
  await page.mouse.move(w4.x + w4.width / 2, w4.y + w4.height / 2, { steps: 6 });
  strictEqual(await page.locator(".tbfs").innerText(), "1,000 → 2 rows · release to fill · Escape cancels");
  strictEqual(await at(page, "w2", "rate").innerText(), "1,000");
  strictEqual(await at(page, "w3", "rate").innerText(), "1,000");
  strictEqual(await at(page, "w4", "rate").innerText(), "650");
  ok((await at(page, "w2", "rate").getAttribute("class")).includes("fill"));
  ok(!(await at(page, "w4", "rate").getAttribute("class")).includes("fill"));
  await page.keyboard.press("Escape");
  await page.mouse.up();
  strictEqual(await page.locator(".tbfs").count(), 0);
  strictEqual(await at(page, "w2", "rate").innerText(), "850");
  deepStrictEqual(await page.evaluate(() => window.sent), []);
  await page.mouse.move(start.x + start.width / 2, start.y + start.height / 2);
  await page.mouse.down();
  await page.mouse.move(w3.x + w3.width / 2, w3.y + w3.height / 2, { steps: 5 });
  await page.mouse.up();
  await page.waitForFunction(() => window.sent.length === 2);
  deepStrictEqual(await page.evaluate(() => window.sent), [
    { action: "set-rate", block: "rates", values: { cell: { row: "w2", column: "rate", value: 1000 } } },
    { action: "set-rate", block: "rates", values: { cell: { row: "w3", column: "rate", value: 1000 } } },
  ]);
  await page.close();
});

test("Ctrl+D and Alt+ArrowDown fill down within the group, cross groups for fill: all, skip fixed rows, and ignore fill: false", async () => {
  const { page } = await open({ block: rates });
  await at(page, "w1", "worker").focus();
  await page.keyboard.press("Control+d");
  await page.keyboard.press("Alt+ArrowDown");
  deepStrictEqual(await page.evaluate(() => window.sent), []);
  await at(page, "w1", "rate").focus();
  await page.keyboard.press("Control+d");
  await page.waitForFunction(() => window.sent.length === 2);
  deepStrictEqual(await page.evaluate(() => window.sent.map((a) => a.values.cell)), [
    { row: "w2", column: "rate", value: 1000 },
    { row: "w3", column: "rate", value: 1000 },
  ]);
  await page.evaluate(() => (window.sent = []));
  await at(page, "w1", "fuel").focus();
  await page.keyboard.press("Alt+ArrowDown");
  await page.waitForFunction(() => window.sent.length === 4);
  deepStrictEqual(await page.evaluate(() => window.sent.map((a) => a.values.cell)), [
    { row: "w2", column: "fuel", value: 180 },
    { row: "w3", column: "fuel", value: 180 },
    { row: "w4", column: "fuel", value: 180 },
    { row: "w5", column: "fuel", value: 180 },
  ]);
  await page.evaluate(() => (window.sent = []));
  await at(page, "w1", "rate").click();
  await at(page, "w1", "rate").locator(".tbi").fill("1200");
  await page.keyboard.press("Control+d");
  await page.waitForFunction(() => window.sent.length === 3);
  deepStrictEqual(await page.evaluate(() => window.sent.map((a) => a.values.cell)), [
    { row: "w1", column: "rate", value: 1200 },
    { row: "w2", column: "rate", value: 1200 },
    { row: "w3", column: "rate", value: 1200 },
  ]);
  await page.close();
  const flat = { ...rates, rows: rates.rows.filter((r) => !r.group) };
  const ungrouped = await open({ block: flat });
  await at(ungrouped.page, "w1", "rate").focus();
  await ungrouped.page.keyboard.press("Meta+d");
  await ungrouped.page.waitForFunction(() => window.sent.length === 4);
  deepStrictEqual(await ungrouped.page.evaluate(() => window.sent.map((a) => a.values.cell)), [
    { row: "w2", column: "rate", value: 1000 },
    { row: "w3", column: "rate", value: 1000 },
    { row: "w4", column: "rate", value: 1000 },
    { row: "w5", column: "rate", value: 1000 },
  ]);
  await ungrouped.page.close();
});

test("on a phone a fillable column gets a Fill down action in the row sheet, omitted for fill: false", async () => {
  const { page } = await open({ block: rates, width: 390 });
  await page.locator('tr[data-id="w1"] .tbo button').click();
  const sheet = page.locator(".tbsh [role=dialog]");
  strictEqual(await sheet.getByRole("button", { name: "Fill down Worker" }).count(), 0);
  await sheet.getByRole("textbox", { name: "Daily rate, Somchai P." }).fill("1200");
  await sheet.getByRole("button", { name: "Fill down Daily rate" }).click();
  await page.waitForFunction(() => window.sent.length === 3);
  deepStrictEqual(await page.evaluate(() => window.sent.map((a) => a.values.cell)), [
    { row: "w1", column: "rate", value: 1200 },
    { row: "w2", column: "rate", value: 1200 },
    { row: "w3", column: "rate", value: 1200 },
  ]);
  await page.close();
});

const deliveries = JSON.parse(read("../../../fixtures/blocks/table-deliveries.json"));
const nextCell = (page, row) => page.locator(`tr[data-id="${row}"] > td[data-l="Next"]`);

test("an act column draws a per-row button whose tap sends its action without firing the row tap, and a blank cell draws no button", async () => {
  const { page } = await open({ block: deliveries });
  const btn4102 = nextCell(page, "PO-4102").locator("button.tba");
  strictEqual(await btn4102.innerText(), "Add invoice");
  ok((await btn4102.getAttribute("class")).split(" ").includes("ok"));
  strictEqual(await btn4102.getAttribute("data-action"), "add-invoice");
  ok((await nextCell(page, "PO-4105").locator("button.tba").getAttribute("class")).split(" ").includes("warn"));
  ok((await nextCell(page, "PO-4114").locator("button.tba").getAttribute("class")).split(" ").includes("bad"));
  strictEqual(await nextCell(page, "PO-4118").locator("button").count(), 0);
  ok((await nextCell(page, "PO-4118").getAttribute("class")).split(" ").includes("nil"));
  await btn4102.click();
  deepStrictEqual(await page.evaluate(() => window.sent), [{ action: "add-invoice", block: "deliveries", values: { po: "PO-4102" } }]);
  deepStrictEqual(await page.evaluate(() => window.tapped), []);
  await nextCell(page, "PO-4109").locator("button.tba").click();
  deepStrictEqual(await page.evaluate(() => window.sent[1]), { action: "dispatch", block: "deliveries", values: { po: "PO-4109" } });
  deepStrictEqual(await page.evaluate(() => window.confirms), [{ title: "Dispatch PO-4109 to site?", message: "Marks all 12 items as dispatched.", ok: "Dispatch" }]);
  deepStrictEqual(await page.evaluate(() => window.tapped), []);
  await page.click('tr[data-id="PO-4102"] td >> text=Siam Steel Co.');
  deepStrictEqual(await page.evaluate(() => window.tapped), [{ open: "/po/PO-4102" }]);
  strictEqual(await page.evaluate(() => window.sent.length), 2);
  await page.click('tr[data-id="PO-4118"] td >> text=Pacific Timber');
  deepStrictEqual(await page.evaluate(() => window.tapped[1]), { open: "/po/PO-4118" });
  await page.close();
});

test("on a phone an act column sits as the card's trailing 44px button, hides when blank, and does not fire the row tap", async () => {
  const { page } = await open({ block: deliveries, width: 390 });
  const cell4105 = nextCell(page, "PO-4105");
  ok((await cell4105.getAttribute("class")).split(" ").includes("p-value"));
  const btn = cell4105.locator("button.tba");
  const box = await btn.boundingBox();
  ok(box && box.height >= 44, `phone act button box ${JSON.stringify(box)}`);
  strictEqual(await nextCell(page, "PO-4118").evaluate((e) => getComputedStyle(e).display), "none");
  await btn.click();
  deepStrictEqual(await page.evaluate(() => window.sent), [{ action: "reschedule", block: "deliveries", values: { po: "PO-4105" } }]);
  deepStrictEqual(await page.evaluate(() => window.tapped), []);
  await page.click('tr[data-id="PO-4105"] td >> text=BKK Fasteners');
  deepStrictEqual(await page.evaluate(() => window.tapped), [{ open: "/po/PO-4105" }]);
  strictEqual(await page.evaluate(() => window.sent.length), 1);
  await page.close();
});


test("a money column draws its digits in cells and totals, two when unset", async () => {
  const { number, total } = await import("../../src/core/table.ts");
  const baht = (digits) => ({ id: "m", label: "Sold", kind: "money", currency: "THB", digits, total: "sum" });
  strictEqual(number(baht(0), 1560000), "1,560,000");
  strictEqual(number(baht(1), 1), "1.0");
  strictEqual(number(baht(), 1560000), "1,560,000.00");
  deepStrictEqual(total(baht(0), [{ id: "a", cells: { m: 1560000 } }, { id: "b", cells: { m: 40000 } }]), ["", "1,600,000"]);
});

const outer = "[data-id=commission] > .tb-frame > .tbw > table";
const bg = (page, sel) => page.$eval(sel, (e) => getComputedStyle(e).backgroundColor);

test("a highlighted column tints its header, cells and total, and its cells on a phone", async () => {
  const { page } = await open({ block: commission });
  const hl = await page.$$eval(`${outer} > * > tr > .hl`, (es) => es.map((e) => e.closest("thead, tbody, tfoot").tagName));
  deepStrictEqual(hl, ["THEAD", "TBODY", "TBODY", "TBODY", "TFOOT"]);
  const row = `${outer} > tbody > tr[data-id=somchai]`;
  ok((await bg(page, `${row} > .k-money.hl`)) !== (await bg(page, `${row} > .k-money:not(.hl)`)));
  ok((await bg(page, `${outer} > tfoot .hl`)) !== (await bg(page, `${outer} > tfoot .k-money:not(.hl)`)));
  await page.close();
  const phone = (await open({ width: 390, block: commission })).page;
  const cell = `${outer} > tbody > tr[data-id=somchai] > td.hl`;
  ok(await phone.$eval(cell, (e) => getComputedStyle(e).display !== "none"));
  ok((await bg(phone, cell)) !== (await bg(phone, `${outer} > tbody > tr[data-id=somchai] > td.k-money:not(.hl)`)));
  await phone.close();
});

test("a figure opens its rows in place under its row: folded ones send fold with the other state, an open one draws its blocks", async () => {
  for (const width of [1440, 390]) {
    const { page } = await open({ width, block: commission });
    deepStrictEqual(await page.$$eval(`${outer} > tbody > tr`, (rs) => rs.map((r) => r.dataset.id)), ["somchai", "somchai/invoiced", "nattaya", "arthit"]);
    const detail = `${outer} > tbody > tr.tbdt`;
    strictEqual(await page.$eval(detail, (e) => e.querySelector(".b-table")?.dataset.id), "somchai-invoiced");
    ok(await page.$eval(detail, (e) => e.getBoundingClientRect().height > 0));
    const sold = page.locator(`${outer} > tbody > tr[data-id=somchai] .tbxp`).first();
    strictEqual(await sold.getAttribute("aria-label"), "Open Sold of Somchai P.");
    strictEqual(await sold.getAttribute("aria-expanded"), "false");
    await sold.click();
    const row = page.locator(`${outer} > tbody > tr[data-id=arthit] .tbfd`);
    strictEqual(await row.getAttribute("aria-label"), "Open Arthit W.");
    await row.click();
    await page.locator(`${outer} > tbody > tr[data-id=somchai] .tbxp[aria-expanded=true]`).click();
    deepStrictEqual(await page.evaluate(() => window.sent), [
      { action: "fold", block: "commission", values: { row: "somchai", column: "sold", open: true } },
      { action: "fold", block: "commission", values: { row: "arthit", open: true } },
      { action: "fold", block: "commission", values: { row: "somchai", column: "invoiced", open: false } },
    ]);
    await page.close();
  }
});

test("a group head spans every column with its muted meta, and a sub line sits under its cell's value in smaller muted type, on a phone card too", async () => {
  for (const width of [1440, 390]) {
    const { page, ids } = await open({ width, block: request });
    deepStrictEqual(await ids(), ["g1", "l1", "l2", "g2", "l3"]);
    const head = page.locator('tr[data-id="g2"] > td');
    strictEqual(await head.count(), 1);
    strictEqual(await head.getAttribute("colspan"), "3");
    const said = await head.evaluate((td) => ({ label: td.querySelector(".tbgl")?.textContent, meta: td.querySelector(".tbgm")?.textContent, shown: td.getBoundingClientRect().width > 0, mutedMeta: getComputedStyle(td.querySelector(".tbgm")).color !== getComputedStyle(td.querySelector(".tbgl")).color }));
    deepStrictEqual(said, { label: "2. Gas detector", meta: "L100306", shown: true, mutedMeta: true });
    const under = (col) => page.$eval(`tr[data-id="l1"] td[data-l="${col}"]`, (td) => {
      const s = td.querySelector(".tbsub"), main = document.createRange();
      main.selectNodeContents(td.firstChild);
      const a = getComputedStyle(td), b = getComputedStyle(s);
      return { text: s.textContent, below: s.getBoundingClientRect().top >= main.getBoundingClientRect().bottom - 1, smaller: parseFloat(b.fontSize) < parseFloat(a.fontSize), muted: b.color !== a.color };
    });
    deepStrictEqual(await under("Line"), { text: "Site B, night shift", below: true, smaller: true, muted: true }, `${width}`);
    deepStrictEqual((await under("Costed")).below, true, `${width}`);
    strictEqual(await page.locator('tr[data-id="l2"] td[data-l="Line"] .tbsub').count(), 0);
    await page.close();
  }
});
