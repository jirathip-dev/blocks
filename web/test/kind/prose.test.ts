import { deepStrictEqual, ok, strictEqual } from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { webkit } from "playwright";
import { apply } from "../../src/core/apply.ts";

const BASE = "http://blocks.test/";
const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
const at = new URL("../../../fixtures/append/", import.meta.url);
const cases = readdirSync(at).filter((f) => !f.startsWith("thread.")).map((f) => [f, JSON.parse(readFileSync(new URL(f, at), "utf8"))]);
const thread = (blocks) => ({ type: "screen", id: "s", blocks: [{ type: "message", id: "t7", role: "agent", name: "Scout", blocks }] });

test("apply grows a prose block by every fixtures/append case, or is undefined when it does not fit", () => {
  ok(cases.length >= 8);
  for (const [name, c] of cases) {
    const got = apply(thread([{ type: "prose", id: "p", parts: c.parts }]), [c.op]);
    deepStrictEqual(got, c.want === null ? undefined : thread([{ type: "prose", id: "p", parts: c.want }]), name);
  }
  strictEqual(apply(thread([]), [{ op: "append", id: "t7", text: "x" }]), undefined);
});

function boot(screen) {
  const B = window.B;
  const root = document.getElementById("root");
  const ctx = { screen: "s", act: async () => true, tap: () => {}, open: new Set(), theme: B.plain, store: { get: () => null, put: () => {} }, held: new Map() };
  window.model = screen;
  window.draw = (b) => B.render(b, ctx);
  const p = B.patcher({ root, draw: window.draw, grow: B.grow, model: () => window.model });
  window.ops = (ops) => ((window.model = B.apply(window.model, ops)), p.queue(ops), p.flush());
  root.replaceChildren(window.draw(screen));
}

let browser, page;
before(async () => {
  browser = await webkit.launch();
  page = await browser.newPage();
  await page.route("**/*", (r) => {
    const p = r.request().url().slice(BASE.length);
    if (p === "") return r.fulfill({ body: '<!doctype html><meta charset=utf-8><link rel=stylesheet href=blocks.css><body><div id=root></div><script type=module>import * as B from "./blocks.js"; window.B = B;</script>', contentType: "text/html" });
    if (p === "blocks.js") return r.fulfill({ body: read("../../dist/blocks.js"), contentType: "text/javascript" });
    if (p === "blocks.css") return r.fulfill({ body: read("../../dist/blocks.css"), contentType: "text/css" });
    return r.fulfill({ status: 404 });
  });
  await page.goto(BASE);
  await page.waitForFunction(() => window.B);
});
after(() => browser.close());

const grown = (screen, batches) =>
  page.evaluate(
    ([screen, batches]) => {
      window.B && boot(screen);
      const el = () => document.querySelector('[data-id="p"]');
      const first = el()?.firstChild;
      for (const ops of batches) window.ops(ops);
      const fresh = window.draw(window.model).querySelector('[data-id="p"]');
      return { same: el().isEqualNode(fresh), kept: el().firstChild === first, html: el().outerHTML, busy: el().getAttribute("aria-busy") };
    },
    [screen, batches],
  );

test("the patcher grows a drawn prose in place: the result is a fresh draw, and the parts before it are the same nodes", async () => {
  await page.evaluate(`window.boot = ${boot}`);
  const para = (text) => ({ part: "para", spans: [{ text }] });
  const start = thread([{ type: "prose", id: "p", parts: [para("one"), para("tw")], streaming: true }]);
  const r = await grown(start, [
    [{ op: "append", id: "p", text: "o" }],
    [{ op: "append", id: "p", keep: 2, parts: [{ part: "code", text: "fn a() {" }] }],
    [{ op: "append", id: "p", text: "\n}" }],
  ]);
  ok(r.same, r.html);
  ok(r.kept, "the first part was drawn again");
  strictEqual(r.busy, "true");
  ok(r.html.includes("<p>two</p>") && r.html.includes("fn a() {\n}"), r.html);
});

test("a streamed table and nested list grow in place: cell text appends to the drawn cell, a new row redraws only the table", async () => {
  const cell = (text) => [{ text }];
  const table = (rows) => ({ part: "table", align: ["start", "end"], head: [cell("Kind"), cell("Web")], rows });
  const list = { part: "list", ordered: true, items: [cell("Read")] };
  const nested = { part: "list", ordered: false, depth: 1, items: [cell("pipes")] };
  const start = thread([{ type: "prose", id: "p", parts: [list, nested, table([[cell("table"), cell("ye")]])], streaming: true }]);
  const r = await grown(start, [
    [{ op: "append", id: "p", text: "s" }],
    [{ op: "append", id: "p", keep: 2, parts: [table([[cell("table"), cell("yes")], [cell("image"), cell("n")]])] }],
    [{ op: "append", id: "p", text: "o" }],
  ]);
  ok(r.same, r.html);
  ok(r.kept, "the list before the table was drawn again");
  ok(r.html.includes('<td data-align="end">no</td>') && r.html.includes('data-depth="1"'), r.html);
});

test("an append after a merge or an insert in one batch is drawn once, not twice", async () => {
  const para = (text) => ({ part: "para", spans: [{ text }] });
  const start = thread([{ type: "prose", id: "p", parts: [para("one")], streaming: true }]);
  const merged = await grown(start, [[{ op: "merge", id: "p", fields: { streaming: null } }, { op: "append", id: "p", text: " two" }]]);
  ok(merged.same && merged.html.includes("<p>one two</p>"), merged.html);
  strictEqual(merged.busy, null);
  const inserted = await grown(thread([]), [[{ op: "insert", into: "t7", block: { type: "prose", id: "p", parts: [para("a")] } }, { op: "append", id: "p", text: "b" }]]);
  ok(inserted.html.includes("><p>ab</p></div>"), inserted.html);
  const odd = await grown(start, [[{ op: "append", id: "p", parts: [{ part: "rule" }] }]]);
  ok(odd.same, odd.html);
});

test("a message draws its time beside the name, omits it unset, and a repeat speaker's head is marked to hide", async () => {
  const said = (id, name, time) => ({ type: "message", id, role: "agent", name, time, blocks: [] });
  const heads = await page.evaluate((screen) => {
    const root = window.B.render(screen, { screen: "s", act: async () => true, tap: () => {}, open: new Set(), theme: window.B.plain, store: { get: () => null, put: () => {} }, held: new Map() });
    return [...root.querySelectorAll("article")].map((a) => [a.classList.contains("cont"), a.querySelector(".mh")?.textContent, a.querySelector(".mh time.mt")?.textContent ?? null]);
  }, { type: "screen", id: "s", blocks: [said("a", "Scout", "14:32"), said("b", "Scout", "14:33"), said("c", "Mira", null)] });
  deepStrictEqual(heads, [
    [false, "Scoutagent14:32", "14:32"],
    [true, "Scoutagent14:33", "14:33"],
    [false, "Miraagent", null],
  ]);
});

test("a code part with fold 3 shows 3 of its 5 lines and one control that opens all 5 in place, kept open on a repaint; 3 lines draw no control", async () => {
  const code = (text) => ({ part: "code", lang: "sh", text, fold: 3 });
  const five = "1\n2\n3\n4\n5";
  const got = await page.evaluate(async (screen) => {
    const ctx = { screen: "s", act: async () => true, tap: () => {}, open: new Set(), theme: window.B.plain, store: { get: () => null, put: () => {} }, held: new Map() };
    const root = document.getElementById("root");
    const look = () => {
      const p = root.querySelector('[data-id="p"]');
      const shown = [...p.querySelectorAll("summary")].filter((e) => e.getClientRects().length > 0);
      return { text: p.innerText.trim(), controls: shown.map((e) => e.textContent) };
    };
    root.replaceChildren(window.B.render(screen, ctx));
    const shut = look();
    const more = root.querySelector('[data-id="p"] details');
    const toggled = new Promise((r) => more.addEventListener("toggle", r, { once: true }));
    more.querySelector("summary").click();
    await toggled;
    const opened = look();
    root.replaceChildren(window.B.render(screen, ctx));
    return { shut, opened, repainted: look() };
  }, thread([{ type: "prose", id: "p", parts: [code(five)] }]));
  deepStrictEqual(got.shut, { text: "1\n2\n3\nShow all 5 lines", controls: ["Show all 5 lines"] });
  deepStrictEqual(got.opened, { text: five, controls: [] });
  deepStrictEqual(got.repainted, got.opened);
  const short = await grown(thread([{ type: "prose", id: "p", parts: [code("1\n2\n3")] }]), []);
  ok(!short.html.includes("summary") && short.html.includes("1\n2\n3"), short.html);
  const streamed = await grown(thread([{ type: "prose", id: "p", parts: [code("1\n2\n3")], streaming: true }]), [[{ op: "append", id: "p", text: "\n4" }]]);
  ok(streamed.same && streamed.html.includes("Show all 4 lines"), streamed.html);
});
