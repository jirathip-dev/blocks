import { deepStrictEqual, ok, strictEqual } from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { webkit } from "playwright";
import { apply } from "../../src/core/apply.ts";
import { css as lookCss } from "../../src/core/look.ts";
import { defaultPair } from "../../src/gen/schemes.ts";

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
  const ctx = { screen: "s", locale: screen.locale, act: async () => true, tap: () => {}, open: new Set(), theme: B.plain, store: { get: () => null, put: () => {} }, held: new Map() };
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

test("text streamed into a coloured code part is coloured in place: the box stays and draws as a fresh one", async () => {
  await page.evaluate(`window.boot = ${boot}`);
  const start = thread([{ type: "prose", id: "p", streaming: true, parts: [{ part: "code", lang: "rust", text: 'fn a() { "op' }] }]);
  const r = await grown(start, [[{ op: "append", id: "p", text: 'en" }' }]]);
  ok(r.same, r.html);
  ok(r.kept, "the code box was drawn again");
  ok(r.html.includes('<span class="sx-s">"open"</span>'), r.html);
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
  deepStrictEqual(got.shut, { text: "sh\nCopy\n1\n2\n3\nShow all 5 lines", controls: ["Show all 5 lines"] });
  deepStrictEqual(got.opened, { text: `sh\nCopy\n${five}`, controls: [] });
  deepStrictEqual(got.repainted, got.opened);
  const short = await grown(thread([{ type: "prose", id: "p", parts: [code("1\n2\n3")] }]), []);
  ok(!short.html.includes("summary") && short.html.replace(/<[^>]+>/g, "").includes("1\n2\n3"), short.html);
  const streamed = await grown(thread([{ type: "prose", id: "p", parts: [code("1\n2\n3")], streaming: true }]), [[{ op: "append", id: "p", text: "\n4" }]]);
  ok(streamed.same && streamed.html.includes("Show all 4 lines"), streamed.html);
});

async function runProseCopy(screen) {
  const copied = [], timers = new Map();
  let seq = 1;
  const origSet = window.setTimeout, origClear = window.clearTimeout;
  Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: async (t) => void copied.push(t) } });
  window.setTimeout = (fn, ms) => (timers.set(seq, { fn, ms }), seq++);
  window.clearTimeout = (id) => void timers.delete(id);
  try {
    window.boot(screen);
    window.ops([{ op: "append", id: "p", text: "\n}" }]);
    const boxes = [...document.querySelectorAll('[data-id="p"] .pcode')];
    const lr = boxes[0].querySelector(".pcode-l").getBoundingClientRect();
    const br = boxes[0].querySelector(".cpy").getBoundingClientRect();
    const labels = () => boxes.map((b) => b.querySelector(".cpy").textContent);
    const before = labels();
    boxes[0].querySelector(".cpy").click();
    await Promise.resolve();
    const afterFirst = labels(), firstMs = Array.from(timers.values(), (t) => t.ms);
    boxes[0].querySelector(".cpy").click();
    await Promise.resolve();
    const pendingAfterDouble = timers.size;
    boxes[1].querySelector(".cpy").click();
    boxes[2].querySelector(".cpy").click();
    await Promise.resolve();
    const foldStillShut = !boxes[1].querySelector("details").open, afterAll = labels();
    for (const t of timers.values()) t.fn();
    return {
      beside: br.left >= lr.right && Math.abs(br.top - lr.top) < br.height,
      langs: boxes.map((b) => b.querySelector(".pcode-l")?.textContent ?? null),
      before, afterFirst, firstMs, pendingAfterDouble, foldStillShut, afterAll, restored: labels(), copied,
    };
  } finally {
    window.setTimeout = origSet;
    window.clearTimeout = origClear;
  }
}

test("each prose code part draws Copy beside its language, copies its full text even while folded or after streaming, and resets after 1.5s", async () => {
  const screen = thread([
    {
      type: "prose",
      id: "p",
      streaming: true,
      parts: [
        { part: "code", lang: "rust", text: "fn main() {}" },
        { part: "code", lang: "sh", text: "1\n2\n3\n4\n5", fold: 3 },
        { part: "code", text: "fn a() {" },
      ],
    },
  ]);
  const r = await page.evaluate(runProseCopy, screen);
  deepStrictEqual(r, {
    beside: true,
    langs: ["rust", "sh", null],
    before: ["Copy", "Copy", "Copy"],
    afterFirst: ["Copied", "Copy", "Copy"],
    firstMs: [1500],
    pendingAfterDouble: 1,
    foldStillShut: true,
    afterAll: ["Copied", "Copied", "Copied"],
    restored: ["Copy", "Copy", "Copy"],
    copied: ["fn main() {}", "fn main() {}", "1\n2\n3\n4\n5", "fn a() {\n}"],
  });
});

async function runFoldZeroAndThai([foldScreen, thScreen]) {
  const copied = [];
  Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: async (t) => void copied.push(t) } });
  window.boot(foldScreen);
  for (const btn of document.querySelectorAll('[data-id="p"] .cpy')) btn.click();
  await Promise.resolve();
  window.boot(thScreen);
  window.ops([{ op: "append", id: "p", parts: [{ part: "code", text: "ok" }] }]);
  const thBtn = document.querySelector('[data-id="p"] .cpy');
  const beforeTh = thBtn?.textContent ?? null;
  thBtn?.click();
  await Promise.resolve();
  return { copied, beforeTh, afterTh: thBtn?.textContent ?? null };
}

test("fold 0 copies without a leading newline, fold 1 keeps a real leading newline, and streaming grow keeps Thai labels", async () => {
  const foldScreen = thread([
    { type: "prose", id: "p", parts: [{ part: "code", text: "a\nb", fold: 0 }, { part: "code", text: "\nb", fold: 1 }] },
  ]);
  const thScreen = { ...thread([{ type: "prose", id: "p", streaming: true, parts: [{ part: "para", spans: [{ text: "เริ่ม" }] }] }]), locale: { lang: "th" } };
  const r = await page.evaluate(runFoldZeroAndThai, [foldScreen, thScreen]);
  deepStrictEqual(r, { copied: ["a\nb", "\nb", "ok"], beforeTh: "คัดลอก", afterTh: "คัดลอกแล้ว" });
});

async function openBlocksPage(opts: { width: number; mode?: "light" | "dark"; headCss?: string }) {
  const p = await browser.newPage({ viewport: { width: opts.width, height: 900 } });
  if (opts.mode) await p.emulateMedia({ colorScheme: opts.mode });
  const styleTag = opts.headCss ? `<style>${opts.headCss}</style>` : "";
  await p.route("**/*", (r) => {
    const u = r.request().url().slice(BASE.length);
    if (u === "")
      return r.fulfill({
        body: `<!doctype html><meta charset=utf-8>${styleTag}<link rel=stylesheet href=blocks.css><body><div id=root></div><script type=module>import * as B from "./blocks.js"; window.B = B;</script>`,
        contentType: "text/html",
      });
    if (u === "blocks.js") return r.fulfill({ body: read("../../dist/blocks.js"), contentType: "text/javascript" });
    if (u === "blocks.css") return r.fulfill({ body: read("../../dist/blocks.css"), contentType: "text/css" });
    return r.fulfill({ status: 404 });
  });
  await p.goto(BASE);
  await p.waitForFunction(() => window.B);
  return p;
}

function measureRhythmScreen([screen, cssText]) {
  const B = window.B;
  const style = document.createElement("style");
  style.textContent = cssText;
  document.head.appendChild(style);
  const root = document.getElementById("root");
  root.replaceChildren(
    B.render(screen, {
      screen: screen.id,
      act: async () => true,
      tap: () => {},
      open: new Set(["chat-tool"]),
      theme: B.plain,
      store: { get: () => null, put: () => {} },
      held: new Map(),
    }),
  );
  const readMetrics = (id) => {
    const el = root.querySelector(`[data-id="${id}"]`);
    const cs = getComputedStyle(el);
    const p0 = el.querySelector("p");
    const h2 = el.querySelector("h2");
    const bottoms = [...el.children].map((c) => parseFloat(getComputedStyle(c).marginBottom));
    return {
      fontSize: parseFloat(cs.fontSize),
      lineHeight: parseFloat(cs.lineHeight),
      maxWidth: cs.maxWidth,
      h2Size: h2 ? parseFloat(getComputedStyle(h2).fontSize) : null,
      pMarginTop: p0 ? parseFloat(getComputedStyle(p0).marginTop) : null,
      maxBottom: Math.max(0, ...bottoms),
      color: cs.color,
    };
  };
  return {
    bg: getComputedStyle(document.body).backgroundColor,
    overflow: document.documentElement.scrollWidth > window.innerWidth,
    doc: readMetrics("doc-standalone"),
    body: readMetrics("card-body"),
    compact: readMetrics("chat-prose"),
    override: readMetrics("knobs-override"),
    foot: readMetrics("foot-md"),
  };
}

function assertRhythmMetrics(m, width: number, mode: string) {
  ok(!m.overflow, `horizontal overflow at ${width} ${mode}`);
  ok(m.doc.fontSize > m.body.fontSize && m.body.fontSize > m.compact.fontSize, `${width} ${mode}: ${JSON.stringify(m)}`);
  ok(m.doc.h2Size > m.body.h2Size && m.body.h2Size > m.compact.h2Size, `${width} ${mode}: heading scale`);
  ok(m.doc.pMarginTop > m.body.pMarginTop && m.body.pMarginTop > m.compact.pMarginTop, `${width} ${mode}: flow gap`);
  strictEqual(m.doc.maxBottom, 0, "top-only margins on doc");
  strictEqual(m.body.maxBottom, 0, "top-only margins on body");
  strictEqual(m.compact.maxBottom, 0, "top-only margins on compact");
  ok(m.doc.maxWidth !== "none" && m.doc.maxWidth !== "100%", `doc caps measure, got ${m.doc.maxWidth}`);
  ok(m.body.maxWidth === "none" || m.body.maxWidth === "100%", `body fills container, got ${m.body.maxWidth}`);
  ok(m.compact.maxWidth === "none" || m.compact.maxWidth === "100%", `compact fills container, got ${m.compact.maxWidth}`);
  ok(m.override.fontSize > m.body.fontSize && m.override.pMarginTop < m.doc.pMarginTop, "partial override scales flow independently");
  ok(m.foot.fontSize < m.body.fontSize, "footnote retains muted meta size");
  ok(m.doc.color !== m.bg, `contrast in ${mode}: ${m.doc.color} on ${m.bg}`);
}

test("3-knob prose rhythm scales by container and explicit overrides across 390 and 1440 in light and dark modes", async () => {
  const fixture = JSON.parse(read("../../../fixtures/screens/prose-rhythm.json"));
  const looks = JSON.parse(read("../../../site/looks.json"));
  const themeCss = lookCss(defaultPair, looks.clean.style);
  for (const width of [390, 1440]) {
    for (const mode of ["light", "dark"] as const) {
      const p = await openBlocksPage({ width, mode });
      const m = await p.evaluate(measureRhythmScreen, [fixture, themeCss]);
      assertRhythmMetrics(m, width, mode);
      await p.close();
    }
  }
});

function floatingGapScreen() {
  return {
    type: "screen",
    id: "s",
    header: { look: "floating", title: "Doc" },
    blocks: [
      {
        type: "prose",
        id: "float-doc",
        parts: [
          { part: "code", lang: "rs", text: "let a = 1;" },
          { part: "heading", level: 1, spans: [{ text: "H1" }] },
          { part: "table", align: ["start"], head: [[{ text: "K" }]], rows: [[[{ text: "V" }]]] },
          { part: "heading", level: 2, spans: [{ text: "H2" }] },
          { part: "code", lang: "rs", text: "let b = 2;" },
          { part: "rule" },
          { part: "heading", level: 3, spans: [{ text: "H3" }] },
          { part: "code", lang: "rs", text: "let c = 3;" },
        ],
      },
      {
        type: "card",
        id: "c",
        blocks: [{ type: "prose", id: "in-card", parts: [{ part: "para", spans: [{ text: "Card body" }] }] }],
      },
    ],
  };
}

function measureFloatingGaps(screen) {
  const root = document.getElementById("root");
  root.replaceChildren(
    window.B.render(screen, {
      screen: "s",
      act: async () => true,
      tap: () => {},
      open: new Set(),
      theme: window.B.plain,
      store: { get: () => null, put: () => {} },
      held: new Map(),
    }),
  );
  const pr = root.querySelector('[data-id="float-doc"]');
  const card = root.querySelector('[data-id="in-card"]');
  const cs = getComputedStyle(pr);
  const cardCs = getComputedStyle(card);
  const f = parseFloat(cs.lineHeight);
  const kids = [...pr.children];
  const mt = (i) => parseFloat(getComputedStyle(kids[i]).marginTop);
  return {
    inMsgs: Boolean(pr.closest(".scr > .msgs")),
    docSize: parseFloat(cs.fontSize),
    cardSize: parseFloat(cardCs.fontSize),
    docMaxWidth: cs.maxWidth,
    f,
    codeToH1: mt(1),
    tableToH2: mt(3),
    codeToHr: mt(5),
    hrToH3: mt(6),
    h3ToCode: mt(7),
  };
}

test("code/table before heading or rule keeps heading/rule gap, floating-screen .msgs prose defaults to doc, and preloaded theme overrides :where(:root)", async () => {
  const looks = JSON.parse(read("../../../site/looks.json"));
  const themeCss = lookCss(defaultPair, {
    ...looks.clean.style,
    prose: { doc: { size: 1.25, leading: 1.7, flow: 1.0 } },
  });
  const p = await openBlocksPage({ width: 1200, headCss: themeCss });
  const out = await p.evaluate(measureFloatingGaps, floatingGapScreen());
  await p.close();
  ok(out.inMsgs, "floating screen wraps top-level prose in .scr > .msgs");
  ok(Math.abs(out.docSize - out.cardSize * 1.25) < 0.2, `preloaded style.prose doc size ${out.docSize} vs 1.25 * ${out.cardSize}`);
  ok(out.docMaxWidth !== "none" && out.docMaxWidth !== "100%", `floating screen doc keeps measure: ${out.docMaxWidth}`);
  ok(Math.abs(out.codeToH1 - 1.35 * out.f) < 0.5, `code+h1 ${out.codeToH1} vs ${1.35 * out.f}`);
  ok(Math.abs(out.tableToH2 - 1.15 * out.f) < 0.5, `table+h2 ${out.tableToH2} vs ${1.15 * out.f}`);
  ok(Math.abs(out.codeToHr - 1.0 * out.f) < 0.5, `code+hr ${out.codeToHr} vs ${1.0 * out.f}`);
  ok(Math.abs(out.hrToH3 - 0.9 * out.f) < 0.5, `hr+h3 ${out.hrToH3} vs ${0.9 * out.f}`);
  ok(Math.abs(out.h3ToCode - 0.38 * out.f) < 0.5, `h3+code ${out.h3ToCode} vs ${0.38 * out.f}`);
});

function streamingShiftCase() {
  const start = thread([{ type: "prose", id: "p", parts: [], streaming: true }]);
  const steps = [
    [{ op: "append", id: "p", parts: [{ part: "heading", level: 2, spans: [{ text: "Plan" }] }] }],
    [{ op: "append", id: "p", parts: [{ part: "para", spans: [{ text: "First settled line" }] }] }],
    [{ op: "append", id: "p", text: " continues cleanly." }],
    [{ op: "append", id: "p", parts: [{ part: "list", ordered: false, items: [[{ text: "Item A" }]] }] }],
    [{ op: "append", id: "p", parts: [{ part: "list", ordered: false, depth: 1, items: [[{ text: "Nested B" }]] }] }],
    [{ op: "append", id: "p", parts: [{ part: "code", lang: "rs", text: "" }] }],
    [{ op: "append", id: "p", text: "let ok = true;" }],
    [{ op: "append", id: "p", parts: [{ part: "rule" }] }],
    [{ op: "merge", id: "p", fields: { streaming: false } }],
  ];
  return [start, steps];
}

function measureStreamingShift([start, steps]) {
  window.boot(start);
  const el = () => document.querySelector('[data-id="p"]');
  const snap = () =>
    [...el().children].map((c) => {
      const b = c.getBoundingClientRect();
      return { tag: c.tagName, top: Math.round(b.top * 100) / 100, height: Math.round(b.height * 100) / 100 };
    });
  const emptyRect = el().getBoundingClientRect();
  const expectedLine = parseFloat(getComputedStyle(el()).lineHeight);
  const deltas = [];
  let prev = snap();
  let emptyCodeHeight = 0;
  let filledCodeHeight = 0;
  let preSettleTops = [];
  for (let s = 0; s < steps.length; s++) {
    if (s === steps.length - 1) preSettleTops = prev.map((x) => x.top);
    window.ops(steps[s]);
    const now = snap();
    if (s === 5) emptyCodeHeight = now[now.length - 1].height;
    if (s === 6) filledCodeHeight = now[now.length - 1].height;
    const checkCount = now.length > prev.length || s === steps.length - 1 ? prev.length : prev.length - 1;
    for (let i = 0; i < checkCount; i++) {
      const dy = Math.abs(now[i].top - prev[i].top);
      const dh = Math.abs(now[i].height - prev[i].height);
      if (dy > 0.01 || dh > 0.01) deltas.push({ step: s, i, before: prev[i], after: now[i] });
    }
    if (prev.length > 0 && checkCount < prev.length) {
      const last = prev.length - 1;
      const dy = Math.abs(now[last].top - prev[last].top);
      if (dy > 0.01) deltas.push({ step: s, i: last, before: prev[last], after: now[last] });
    }
    prev = now;
  }
  const postSettleTops = prev.map((x) => x.top);
  return {
    emptyHeight: Math.round(emptyRect.height * 100) / 100,
    expectedLine: Math.round(expectedLine * 100) / 100,
    emptyCodeHeight,
    filledCodeHeight,
    deltas,
    settleShift: preSettleTops.map((t, i) => Math.abs((postSettleTops[i] ?? t) - t)),
  };
}

test("streaming append causes 0 px vertical shift on every settled part from empty stream through code, nested list, rule, and settle", async () => {
  await page.evaluate(`window.boot = ${boot}`);
  const r = await page.evaluate(measureStreamingShift, streamingShiftCase());
  ok(Math.abs(r.emptyHeight - r.expectedLine) <= 0.5, `empty height ${r.emptyHeight} vs 1lh ${r.expectedLine}`);
  ok(Math.abs(r.emptyCodeHeight - r.filledCodeHeight) <= 0.5, `empty code ${r.emptyCodeHeight} vs filled ${r.filledCodeHeight}`);
  deepStrictEqual(r.deltas, []);
  ok(r.settleShift.every((d) => d <= 0.01), `settle shift: ${JSON.stringify(r.settleShift)}`);
});

async function measureAutoFold(c) {
  const ctx = { screen: "s", act: async () => true, tap: () => {}, open: new Set(), theme: window.B.plain, store: { get: () => null, put: () => {} }, held: new Map() };
  const root = document.getElementById("root");
  root.replaceChildren(window.B.render(c.settled, ctx));
  const box = root.querySelector('[data-id="s"] .pcode');
  const summary = box.querySelector("details > summary")?.textContent ?? null;
  const headLines = box.querySelector(":scope > pre").textContent.split("\n").length;
  const more = box.querySelector("details");
  const toggled = new Promise((res) => more.addEventListener("toggle", res, { once: true }));
  more.querySelector("summary").click();
  await toggled;
  const openAfterClick = more.open;
  const seamHeadPadBottom = getComputedStyle(box.querySelector(":scope > pre")).paddingBottom;
  const seamTailPadTop = getComputedStyle(more.querySelector("pre")).paddingTop;
  root.replaceChildren(window.B.render(c.settled, ctx));
  const openAfterRedraw = root.querySelector('[data-id="s"] details').open;
  window.boot(c.atThirty);
  const thirtyFolded = Boolean(document.querySelector('[data-id="e"] details'));
  window.boot(c.streaming);
  const preBefore = document.querySelector('[data-id="st"] .pcode > pre');
  window.ops([{ op: "append", id: "st", text: "\nline-32\nline-33" }]);
  const preAfter = document.querySelector('[data-id="st"] .pcode > pre');
  const streamingFolded = Boolean(document.querySelector('[data-id="st"] details'));
  window.boot(c.foldZero);
  const zeroFolded = Boolean(document.querySelector('[data-id="z"] details'));
  return {
    summary,
    headLines,
    openAfterClick,
    seamHeadPadBottom,
    seamTailPadTop,
    openAfterRedraw,
    thirtyFolded,
    streamingSamePre: preBefore === preAfter,
    streamingLines: preAfter.textContent.split("\n").length,
    streamingFolded,
    zeroFolded,
  };
}

test("settled code over 30 lines auto-folds to 20 lines with persistent toggle; 30 lines, streaming and fold 0 stay open", async () => {
  const lines = (n) => Array.from({ length: n }, (_, i) => `line-${i + 1}`).join("\n");
  const cases = {
    settled: thread([{ type: "prose", id: "s", parts: [{ part: "code", lang: "ts", text: lines(35) }] }]),
    atThirty: thread([{ type: "prose", id: "e", parts: [{ part: "code", lang: "ts", text: lines(30) }] }]),
    streaming: thread([{ type: "prose", id: "st", streaming: true, parts: [{ part: "code", lang: "ts", text: lines(31) }] }]),
    foldZero: thread([{ type: "prose", id: "z", parts: [{ part: "code", lang: "ts", text: lines(35), fold: 0 }] }]),
  };
  const r = await page.evaluate(measureAutoFold, cases);
  deepStrictEqual(r, {
    summary: "Show all 35 lines",
    headLines: 20,
    openAfterClick: true,
    seamHeadPadBottom: "0px",
    seamTailPadTop: "0px",
    openAfterRedraw: true,
    thirtyFolded: false,
    streamingSamePre: true,
    streamingLines: 33,
    streamingFolded: false,
    zeroFolded: false,
  });
});
