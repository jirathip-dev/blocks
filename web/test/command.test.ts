import { deepStrictEqual, ok, strictEqual } from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { webkit } from "playwright";
import { defaultPair } from "../src/gen/schemes.ts";
import { css } from "../src/theme.ts";

const BASE = "http://blocks.test/";
const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
const PAGE =
  `<!doctype html><meta charset=utf-8><link rel=stylesheet href=blocks.css><style>${css(defaultPair.light)}</style><style>*{animation:none!important;transition:none!important}</style>` +
  `<body><input id=elsewhere aria-label=elsewhere><div id=root></div><script type=module>import * as B from "./blocks.js"; window.B = B;</script>`;

const at = (place) => ({ compact: place, wide: place });
const layout = {
  format: 1,
  root: {
    type: "nav",
    id: "root",
    place: at("inline"),
    transition: "push",
    slots: {
      main: [{ type: "screen", id: "backlog", source: "core", path: "/screens/backlog", label: "Backlog", place: at("strip"), transition: "push" }],
      menu: [
        { type: "screen", id: "commands", source: "core", path: "/screens/commands", label: "Go to or run", place: at("menu"), transition: "push", config: { key: "mod+k" } },
        { type: "screen", id: "about", source: "core", path: "/screens/about", label: "About", place: at("menu"), transition: "push" },
      ],
    },
  },
};

function app(l) {
  const w = window;
  const all = [
    { type: "row", id: "c1", title: "#49 Checkout address form", tap: { sheet: "/screens/issues/49" } },
    { type: "row", id: "c2", title: "#40 Checkout v2", tap: { sheet: "/screens/issues/40" } },
    { type: "row", id: "c3", title: "Run check on acme-web", tap: { action: "rerun", values: { fleet: "acme-web" } } },
  ];
  const bar = (q) => ({
    type: "modal",
    id: "commands",
    title: "Go to or run",
    variant: "dialog",
    blocks: [
      { type: "form", id: "find", action: "search", fields: [{ type: "search", name: "q", label: "Search", placeholder: "A screen, an item or an action", value: q }] },
      { type: "list", id: "found", empty: "Nothing matches.", rows: all.filter((r) => r.title.toLowerCase().includes(q.toLowerCase())) },
    ],
  });
  const screen = (path) => {
    const u = new URL(path, "http://x");
    if (u.pathname === "/screens/commands") return bar(u.searchParams.get("q") ?? "");
    return { type: "screen", id: u.pathname.split("/").pop(), title: u.pathname === "/screens/backlog" ? "Backlog" : `Issue ${u.pathname}`, blocks: [{ type: "text", id: "t", markdown: path }] };
  };
  const on = new Map();
  Object.assign(w, { reads: [], acted: [], held: false });
  w.reply = (path) => on.get(path)?.(screen(path));
  const core = {
    open(path, f) {
      w.reads.push(path);
      on.set(path, f);
      if (!(w.held && path.includes("?"))) f(screen(path));
    },
    close: (path) => on.delete(path),
    act: async (_, a) => (w.acted.push(a), {}),
  };
  w.shell = w.B.mount({ root: document.getElementById("root"), layout: l, sources: { core }, store: { get: () => null, put: () => {} } });
}

let browser;
before(async () => (browser = await webkit.launch()));
after(() => browser.close());

async function open(width, height) {
  const ctx = await browser.newContext({ viewport: { width, height } });
  const page = await ctx.newPage();
  await page.route("**/*", (r) => {
    const p = r.request().url().slice(BASE.length);
    if (p === "") return r.fulfill({ body: PAGE, contentType: "text/html" });
    if (p === "blocks.js" || p === "blocks.css") return r.fulfill({ body: read(`../dist/${p}`), contentType: p.endsWith(".css") ? "text/css" : "text/javascript" });
    return r.fulfill({ status: 404 });
  });
  await page.goto(BASE);
  await page.waitForFunction(() => window.B);
  await page.evaluate(app, layout);
  const mod = (await page.evaluate(() => /Mac|iPhone|iPad/.test(navigator.platform))) ? "Meta" : "Control";
  const state = () =>
    page.evaluate(() => {
      const d = document.querySelector("dialog.b-cmd");
      const f = d.querySelector('input[type="search"]');
      const on = d.querySelector('[aria-selected="true"]');
      return {
        open: d.open,
        focused: document.activeElement === f,
        value: f?.value,
        caret: f?.selectionStart,
        rows: [...d.querySelectorAll(".row.tap")].map((r) => r.dataset.id),
        on: on?.dataset.id,
        active: f?.getAttribute("aria-activedescendant") === on?.id,
      };
    });
  return { page, mod, state, close: () => ctx.close() };
}

test("the keyed node is no tab or menu row; its key opens the bar from inside a text field with the search focused, and the top bar names the key", async () => {
  const { page, mod, state, close } = await open(1440, 900);
  deepStrictEqual(await page.evaluate(() => [...document.querySelectorAll(".b-tab")].map((t) => t.textContent)), ["Backlog", "menu"]);
  await page.click(".b-menu");
  deepStrictEqual(await page.evaluate(() => [...document.querySelectorAll(".b-sheet .rt")].map((t) => t.textContent)), ["About", "look"]);
  await page.keyboard.press("Escape");
  await page.evaluate(() => document.querySelector(".b-sheet .mdx")?.click());
  const trigger = await page.evaluate(() => {
    const b = document.querySelector(".tabh .b-cmd__open");
    return [b.getAttribute("aria-label"), b.querySelector("span").textContent, getComputedStyle(b.querySelector("span")).display !== "none"];
  });
  deepStrictEqual(trigger, ["Search", `Search ${mod === "Meta" ? "⌘K" : "Ctrl K"}`, true]);
  await page.focus("#elsewhere");
  await page.keyboard.press(`${mod}+k`);
  const s = await state();
  deepStrictEqual([s.open, s.focused, s.rows, s.on, s.active], [true, true, ["c1", "c2", "c3"], "c1", true]);
  deepStrictEqual(await page.evaluate(() => window.reads.filter((r) => r.startsWith("/screens/commands"))), ["/screens/commands"]);
  const box = await page.evaluate(() => {
    const r = document.querySelector("dialog.b-cmd").getBoundingClientRect();
    const f = document.querySelector("dialog.b-cmd .sb").getBoundingClientRect();
    const t = getComputedStyle(document.querySelector('dialog.b-cmd [aria-selected="true"] .rt'));
    const on = getComputedStyle(document.querySelector('dialog.b-cmd [aria-selected="true"]'));
    return { w: r.width, top: r.top, left: r.left, field: f.width, inner: document.querySelector("dialog.b-cmd .fd").getBoundingClientRect().width, weight: t.fontWeight, edge: on.boxShadow, keys: getComputedStyle(document.querySelector(".b-cmd__keys")).display };
  });
  deepStrictEqual([box.w, Math.round(box.top), Math.round(box.left), box.weight, box.keys], [560, 180, 440, "600", "block"]);
  strictEqual(box.field, box.inner, "the field spans its row: no side label");
  ok(box.edge.includes("inset"), box.edge);
  await page.keyboard.press(`${mod}+k`);
  deepStrictEqual([(await state()).open, await page.evaluate(() => document.activeElement.id)], [false, "elsewhere"]);
  await close();
});

test("arrows move the highlight and stop at the ends; typing reads the screen again with ?q= once per pause, only the latest reply draws, and the field keeps its text and caret", async () => {
  const { page, mod, state, close } = await open(1440, 900);
  await page.keyboard.press(`${mod}+k`);
  await page.keyboard.press("ArrowUp");
  strictEqual((await state()).on, "c1");
  for (const k of ["ArrowDown", "ArrowDown", "ArrowDown", "ArrowDown"]) await page.keyboard.press(k);
  deepStrictEqual([(await state()).on, (await state()).active], ["c3", true]);
  await page.keyboard.press("ArrowUp");
  strictEqual((await state()).on, "c2");
  await page.evaluate(() => (window.held = true));
  await page.keyboard.type("ch");
  await page.waitForTimeout(250);
  await page.keyboard.type("eck");
  await page.waitForTimeout(250);
  const reads = await page.evaluate(() => window.reads.filter((r) => r.startsWith("/screens/commands")));
  deepStrictEqual(reads, ["/screens/commands", "/screens/commands?q=ch", "/screens/commands?q=check"]);
  await page.evaluate(() => window.reply("/screens/commands?q=ch"));
  deepStrictEqual((await state()).rows, ["c1", "c2", "c3"]);
  await page.evaluate(() => window.reply("/screens/commands?q=check"));
  const s = await state();
  deepStrictEqual([s.rows, s.on, s.value, s.focused, s.caret], [["c1", "c2", "c3"], "c1", "check", true, 5]);
  await page.evaluate(() => (window.held = false));
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.type("x");
  await page.waitForTimeout(250);
  const t = await state();
  deepStrictEqual([t.value, t.caret, t.rows, t.focused], ["chexck", 4, [], true]);
  await page.keyboard.press(`${mod}+a`);
  await page.keyboard.press("Backspace");
  await page.waitForTimeout(250);
  strictEqual(await page.evaluate(() => window.reads.at(-1)), "/screens/commands");
  await page.keyboard.type("run");
  await page.waitForTimeout(250);
  deepStrictEqual((await state()).rows, ["c3"]);
  await page.click("dialog.b-cmd .sbx");
  const c = await state();
  deepStrictEqual([c.value, c.rows, c.focused, await page.evaluate(() => window.reads.at(-1))], ["", ["c1", "c2", "c3"], true, "/screens/commands"]);
  deepStrictEqual(await page.evaluate(() => window.acted), []);
  await close();
});

test("Enter runs the highlighted row's tap once the bar has closed; Esc closes it and gives focus back", async () => {
  const { page, mod, state, close } = await open(1440, 900);
  await page.focus("#elsewhere");
  await page.keyboard.press(`${mod}+k`);
  await page.keyboard.press("Escape");
  deepStrictEqual([(await state()).open, await page.evaluate(() => document.activeElement.id)], [false, "elsewhere"]);
  await page.keyboard.press(`${mod}+k`);
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  strictEqual((await state()).open, false);
  deepStrictEqual(await page.evaluate(() => [window.reads.at(-1), document.querySelector(".b-sheet").hidden]), ["/screens/issues/40", false]);
  await page.evaluate(() => document.querySelector(".b-sheet .mdx")?.click());
  await page.keyboard.press(`${mod}+k`);
  for (const k of ["ArrowDown", "ArrowDown", "Enter"]) await page.keyboard.press(k);
  deepStrictEqual(await page.evaluate(() => window.acted.map((a) => [a.action, a.values])), [["rerun", { fleet: "acme-web" }]]);
  await close();
});

test("on a phone the top bar shows only the search icon, which opens the bar as a full-screen sheet with the keys line hidden; a tap runs a row", async () => {
  const { page, state, close } = await open(390, 844);
  const icon = await page.evaluate(() => {
    const b = document.querySelector(".tabh .b-cmd__open");
    return [b.getAttribute("aria-label"), getComputedStyle(b.querySelector("span")).display, getComputedStyle(b.querySelector(".b-cmd__icon")).display !== "none"];
  });
  deepStrictEqual(icon, ["Search", "none", true]);
  await page.click(".tabh .b-cmd__open");
  const s = await state();
  deepStrictEqual([s.open, s.focused], [true, true]);
  const box = await page.evaluate(() => {
    const r = document.querySelector("dialog.b-cmd").getBoundingClientRect();
    return [r.left, r.top, r.width, r.height, getComputedStyle(document.querySelector(".b-cmd__keys")).display];
  });
  deepStrictEqual(box, [0, 0, 390, 844, "none"]);
  await page.click('dialog.b-cmd [data-id="c1"]');
  deepStrictEqual([(await state()).open, await page.evaluate(() => window.reads.at(-1))], [false, "/screens/issues/49"]);
  await close();
});
