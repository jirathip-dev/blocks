import { deepStrictEqual } from "node:assert/strict";
import { test } from "node:test";
import { install } from "./dom.ts";

install();
const g = globalThis;
const assigned = [];
const answers = [];
const sources = [];
class Source {
  on = new Map();
  constructor() {
    sources.push(this);
  }
  addEventListener(t, f) {
    this.on.set(t, f);
  }
  emit(t, data) {
    this.on.get(t)?.({ data: JSON.stringify(data) });
  }
  close() {}
}
g.EventSource = Source;
g.fetch = async () => ({ ok: true, status: 200, json: async () => answers.shift() ?? {} });
g.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
g.location = { pathname: "/home", assign: (u) => assigned.push(u) };
g.requestAnimationFrame = (f) => f();
document.head = document.createElement("head");
document.addEventListener = () => {};
const data = document.createElement("script");
data.textContent = JSON.stringify({ type: "screen", blocks: [] });
data.dataset.stream = "http://app.test/stream";
data.dataset.action = "http://app.test/action";
const main = document.createElement("main");
document.getElementById = (id) => (id === "blocks-screen" ? data : null);
document.querySelector = (s) => (s === "main" ? main : null);

const { adopt } = await import("../src/shell.ts");
const tick = () => new Promise((r) => setImmediate(r));
const all = (e) => [e, ...e.children.flatMap(all)];
const button = (id) => all(main).find((x) => x.dataset.id === id && x.dataset.block);

test("an adopted page opens a tap's or an answer's relative link and never a javascript: one", async () => {
  adopt();
  const btn = (id, more) => ({ type: "button", id, label: id, ...more });
  const screen = { type: "screen", id: "home", blocks: [btn("ok", { tap: { open: "/next" } }), btn("bad", { tap: { open: "javascript:alert(1)" } }), btn("go", { action: "go" })] };
  answers.push({ keys: [{ k: "/home", rev: 1, screen }] });
  sources[0].emit("hello", { v: 2, sid: "s1", epoch: "e1", keys: 16 });
  await tick();
  button("ok").onclick();
  button("bad").onclick();
  answers.push({ open: " javascript:alert(2)" });
  button("go").onclick();
  await tick();
  deepStrictEqual(assigned, ["/next"]);
});

const mk = (tag, cls, attrs = {}) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  return e;
};

test("adopt wires SSR secret Show/Hide and trailing Copy -> Copied confirmation", async () => {
  const copied = [];
  const timers = [];
  const origSetTimeout = globalThis.setTimeout;
  Object.defineProperty(globalThis, "navigator", { configurable: true, value: { clipboard: { writeText: async (t) => void copied.push(t) } } });
  globalThis.setTimeout = (f, ms) => (timers.push([f, ms]), 0);
  try {
    data.textContent = JSON.stringify({ type: "screen", blocks: [] });
    delete data.dataset.stream;
    const box = mk("span", "fed");
    const inp = Object.assign(mk("input", "", { name: "key" }), { type: "password", value: "sk-test-4f9a2c" });
    const eye = mk("button", "fet", { type: "button", "aria-pressed": "false" });
    const eyeLbl = mk("span", "as-button-label");
    eyeLbl.textContent = "Show";
    eye.append(eyeLbl);
    const cpy = mk("button", "fet", { type: "button", "data-copy": "sk-test-4f9a2c" });
    const cpyLbl = mk("span", "as-button-label");
    cpyLbl.textContent = "Copy";
    cpy.append(cpyLbl);
    box.append(inp, eye, cpy);
    main.replaceChildren(box);

    deepStrictEqual(adopt(), true);
    eye.onclick();
    deepStrictEqual([inp.type, eye.getAttribute("aria-pressed"), eyeLbl.textContent], ["text", "true", "Hide"]);
    eye.onclick();
    deepStrictEqual([inp.type, eye.getAttribute("aria-pressed"), eyeLbl.textContent], ["password", "false", "Show"]);

    let stopped = false;
    cpy.onclick({ stopPropagation: () => (stopped = true) });
    await tick();
    deepStrictEqual([stopped, copied, cpyLbl.textContent], [true, ["sk-test-4f9a2c"], "Copied"]);
    deepStrictEqual(timers.map(([, ms]) => ms), [1500]);
    timers[0][0]();
    deepStrictEqual(cpyLbl.textContent, "Copy");
  } finally {
    globalThis.setTimeout = origSetTimeout;
  }
});

test("adopt wires SSR row.buttons ResizeObserver folding", () => {
  const observed = [];
  const origRO = globalThis.ResizeObserver;
  globalThis.ResizeObserver = class {
    constructor(cb) { this.cb = cb; }
    observe(el) { observed.push([el, this.cb]); }
  };
  try {
    data.textContent = JSON.stringify({ type: "screen", blocks: [] });
    delete data.dataset.stream;
    const row = mk("div", "row b b-row", { "data-block": "row", "data-id": "order" });
    const rbs = mk("span", "rbs b-row__buttons");
    const b1 = mk("button", "");
    b1.getBoundingClientRect = () => ({ left: 0, right: 200 });
    rbs.append(b1);
    rbs.clientWidth = 100;
    row.append(rbs);
    row.querySelector = (s) => (s === ":scope>.rbs" ? rbs : null);
    main.replaceChildren(row);

    deepStrictEqual(adopt(), true);
    deepStrictEqual(observed.length, 1);
    deepStrictEqual(observed[0][0], row);
    observed[0][1]();
    deepStrictEqual(row.classList.contains("fold"), true);
    rbs.clientWidth = 300;
    observed[0][1]();
    deepStrictEqual(row.classList.contains("fold"), false);
  } finally {
    globalThis.ResizeObserver = origRO;
  }
});

const codeBox = (head, tail, lang) => {
  const box = mk("div", tail ? "pcode pfolded" : "pcode");
  const hdr = mk("div", "pcode-h");
  const btn = mk("button", "cpy", { type: "button" });
  const lbl = mk("span", "as-button-label");
  lbl.textContent = "Copy";
  btn.append(lbl);
  hdr.append(btn);
  const pre = (t) => {
    const p = mk("pre", ""), c = mk("code", `lang-${lang}`);
    c.textContent = t;
    p.append(c);
    return p;
  };
  box.append(hdr, pre(head));
  if (tail) {
    const det = mk("details", ""), sum = mk("summary", "pfold");
    sum.textContent = "Show all 4 lines";
    det.append(sum, pre(tail));
    box.append(det);
  }
  return { box, btn, lbl };
};

test("adopt wires SSR prose and text code Copy buttons to copy full text and reset after 1.5s", async () => {
  const copied = [], timers = [];
  const origSetTimeout = globalThis.setTimeout;
  Object.defineProperty(globalThis, "navigator", { configurable: true, value: { clipboard: { writeText: async (t) => void copied.push(t) } } });
  globalThis.setTimeout = (f, ms) => (timers.push([f, ms]), timers.length);
  try {
    data.textContent = JSON.stringify({ type: "screen", blocks: [] });
    delete data.dataset.stream;
    const folded = codeBox("a\nb", "c\nd", "rust");
    const fence = codeBox("just gen", null, "sh");
    main.replaceChildren(folded.box, fence.box);
    deepStrictEqual(adopt(), true);
    let stopped = 0;
    folded.btn.onclick({ stopPropagation: () => (stopped += 1) });
    fence.btn.onclick({ stopPropagation: () => (stopped += 1) });
    await tick();
    deepStrictEqual([stopped, copied, folded.lbl.textContent, fence.lbl.textContent], [2, ["a\nb\nc\nd", "just gen"], "Copied", "Copied"]);
    deepStrictEqual(timers.map(([, ms]) => ms), [1500, 1500]);
    for (const [fn] of timers) fn();
    deepStrictEqual([folded.lbl.textContent, fence.lbl.textContent], ["Copy", "Copy"]);
  } finally {
    globalThis.setTimeout = origSetTimeout;
  }
});

test("adopt accepts SSR paired rows whose cells carry data-block and data-id", () => {
  const origQSA = main.querySelectorAll;
  main.querySelectorAll = (sel) => (sel === "[data-block]" ? all(main).filter((e) => e.attrs?.has("data-block")) : origQSA.call(main, sel));
  try {
    const model = {
      type: "screen",
      id: "history",
      blocks: [
        {
          type: "list",
          id: "paired",
          rows: [
            {
              type: "row",
              id: "d-12",
              title: "12 Thu",
              rail: { label: "12", sub: "Thu" },
              cells: [
                { type: "row", id: "d-12-req", title: "Request" },
                { type: "row", id: "d-12-rep", title: "Report", button: { label: "Review", action: "review-rep-12" } },
              ],
            },
          ],
        },
      ],
    };
    data.textContent = JSON.stringify(model);
    delete data.dataset.stream;
    const screen = mk("div", "", { "data-block": "screen", "data-id": "history" });
    const list = mk("div", "list b b-list", { "data-block": "list", "data-id": "paired" });
    const row = mk("div", "row paired b b-row", { "data-block": "row", "data-id": "d-12" });
    const cells = mk("div", "rcs b-row__cells");
    cells.append(
      mk("div", "row b b-row", { "data-block": "row", "data-id": "d-12-req" }),
      mk("div", "row b b-row", { "data-block": "row", "data-id": "d-12-rep" }),
    );
    row.append(cells);
    list.append(row);
    screen.append(list);
    main.replaceChildren(screen);

    deepStrictEqual(adopt(), true);

    cells.append(mk("div", "row b b-row", { "data-block": "row", "data-id": "unexpected-cell" }));
    deepStrictEqual(adopt(), false);
  } finally {
    main.querySelectorAll = origQSA;
  }
});

const crewGroupFixture = () => {
  const screen = {
    type: "screen",
    id: "crew-screen",
    blocks: [
      {
        type: "config",
        id: "crew",
        action: "toggle-crew",
        groups: [
          {
            id: "team-a",
            label: "Team A",
            fold: { open: true },
            fields: [
              { type: "toggle", as: "check", name: "ann", label: "Ann", value: true },
              { type: "toggle", as: "check", name: "bo", label: "Bo", value: false },
            ],
          },
        ],
      },
    ],
  };
  const scr = mk("div", "b b-screen", { "data-block": "screen", "data-id": "crew-screen" });
  const cfg = mk("div", "form cfg as-surface b b-config", { "data-block": "config", "data-id": "crew" });
  const grp = mk("div", "cfg-g", { "data-group": "team-a" });
  const head = mk("div", "cfg-gh");
  const chk = Object.assign(mk("input", "cfg-chk", { type: "checkbox", "aria-checked": "mixed", "data-mixed": "" }), { type: "checkbox" });
  head.append(chk);
  const body = mk("div", "cfg-gb");
  const row1 = mk("label", "fd tg");
  const ann = Object.assign(mk("input", "", { type: "checkbox", name: "ann" }), { type: "checkbox", name: "ann", checked: true });
  row1.append(ann);
  const row2 = mk("label", "fd tg");
  const bo = Object.assign(mk("input", "", { type: "checkbox", name: "bo" }), { type: "checkbox", name: "bo", checked: false });
  row2.append(bo);
  body.append(row1, row2);
  grp.append(head, body);
  cfg.append(grp);
  scr.append(cfg);
  return { screen, scr, cfg, chk, ann, bo };
};

test("adopt wires SSR config group tri-state checkboxes to toggle rows and post the group action", async () => {
  const posted = [];
  const origFetch = globalThis.fetch;
  globalThis.fetch = async (_url, init) => {
    posted.push(JSON.parse(init.body));
    return { ok: true, json: async () => ({}) };
  };
  const origQsa = main.querySelectorAll.bind(main);
  try {
    const { screen, scr, cfg, chk, ann, bo } = crewGroupFixture();
    data.textContent = JSON.stringify(screen);
    data.dataset.action = "/act";
    delete data.dataset.stream;
    main.replaceChildren(scr);
    main.querySelectorAll = (sel) => {
      if (sel === "[data-block]") return [scr, cfg];
      return sel.includes("data-block=") ? [] : origQsa(sel);
    };

    deepStrictEqual(adopt(), true);
    deepStrictEqual(chk.indeterminate, true);

    chk.onchange();
    await tick();
    deepStrictEqual([ann.checked, bo.checked, chk.checked, chk.indeterminate, chk.getAttribute("aria-checked")], [true, true, true, false, "true"]);
    deepStrictEqual(posted.map((p) => [p.action, p.block, p.values]), [["toggle-crew", "crew", { ann: true, bo: true }]]);
  } finally {
    main.querySelectorAll = origQsa;
    globalThis.fetch = origFetch;
  }
});
