import { deepStrictEqual, ok, strictEqual } from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { fixture, open } from "./webkit.ts";

const web = open({ width: 1440, height: 900 });
const field = (name) => JSON.parse(readFileSync(new URL(`../../../fixtures/fields/${name}.json`, import.meta.url), "utf8"));

const draw = (b, size) =>
  web.page.setViewportSize(size).then(() =>
    web.page.evaluate((b) => {
      const B = window.B;
      window.sent = [];
      window.copied = [];
      Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: async (t) => void window.copied.push(t) } });
      const ctx = { screen: "s", act: async (a) => (window.sent.push(a.action), true), tap: (t) => window.sent.push(t), open: new Set(), theme: B.plain, store: { get: () => null, put: () => {} } };
      document.getElementById("root").replaceChildren(B.render(b.type === "screen" ? b : { type: "screen", id: "s", blocks: [b] }, ctx));
    }, b),
  );

const settle = () => web.page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));

const look = () =>
  web.page.evaluate(() => {
    const r = document.querySelector(".b-row");
    const box = (e) => e.getBoundingClientRect();
    const visible = (e) => e.checkVisibility();
    const title = r.querySelector(".b-row__title");
    const meta = [...r.querySelectorAll(".b-row__meta")];
    const buttons = [...r.querySelectorAll(".b-row__buttons > *")];
    const dot = r.querySelector(".b-row__unread");
    const probe = document.createElement("i");
    probe.style.color = "var(--l)";
    r.append(probe);
    const accent = getComputedStyle(probe).color;
    probe.remove();
    return {
      folded: r.classList.contains("fold"),
      meta: meta.map((m) => [m.textContent, visible(m), Math.round(box(m).height) <= Math.round(parseFloat(getComputedStyle(m).lineHeight) || box(m).height)]),
      named: buttons.filter(visible).map((b) => b.getAttribute("aria-label") ?? b.textContent),
      icon: !!r.querySelector(".b-row__buttons [aria-label='Add to my sheet'] svg"),
      beside: buttons.every((b) => box(b).top < box(title).bottom),
      under: buttons.every((b) => box(b).top >= box(meta[meta.length - 1]).bottom),
      tall: buttons.filter(visible).map((b) => Math.round(box(b).height)),
      fold: [...r.querySelectorAll(".rbf")].filter(visible).length,
      menu: [...r.querySelectorAll("[data-menu=fold] + .mnu .mni")].map((m) => m.textContent),
      dot: dot && { name: dot.getAttribute("aria-label"), role: dot.getAttribute("role"), last: dot === r.lastElementChild, paint: getComputedStyle(dot).backgroundColor === accent, text: dot.textContent },
    };
  });

test("at 1440 a row draws its three actions on its end, its subtitle and two meta lines one line each, and one unread dot in the accent at its trailing edge", async () => {
  await draw(fixture("row-order"), { width: 1440, height: 900 });
  await settle();
  const r = await look();
  strictEqual(r.folded, false);
  deepStrictEqual(r.named, ["Copy", "Add to my sheet", "Cancel order"]);
  ok(r.icon, "the act with an icon draws it, its label its name");
  ok(r.beside, "the buttons sit on the title's line at the row's end");
  deepStrictEqual(r.meta, [["Due 14 Dec", true, true], ["Siam Cement, Bang Na yard", true, true]]);
  deepStrictEqual(r.dot, { name: "Unread", role: "img", last: true, paint: true, text: "" });
  await web.page.click(".b-row__buttons [aria-label='Add to my sheet']");
  await web.page.click(".b-row__buttons >> text=Copy");
  deepStrictEqual(await web.page.evaluate(() => window.sent), ["sheet-po", { copy: "PO-2291" }]);
});

test("at 390 the actions go under the meta lines at 44 px, and fold into the ⋯ menu with the row's own when they do not fit", async () => {
  await draw(fixture("row-order"), { width: 390, height: 900 });
  await settle();
  const r = await look();
  strictEqual(r.folded, false);
  ok(r.under, "the buttons sit under the last meta line");
  ok(r.tall.every((h) => h >= 44), String(r.tall));
  strictEqual(r.fold, 0);
  const long = fixture("row-order");
  long.buttons = long.buttons.map((a) => ({ ...a, icon: undefined, label: `${a.label} for the whole team` }));
  long.menu = [{ label: "Rename", action: "rename-po" }];
  await draw(long, { width: 390, height: 900 });
  await settle();
  const f = await look();
  strictEqual(f.folded, true);
  deepStrictEqual(f.named, []);
  strictEqual(f.fold, 1);
  deepStrictEqual(f.menu, ["Copy for the whole team", "Add to my sheet for the whole team", "Cancel order for the whole team", "Rename"]);
  strictEqual(await web.page.locator(".b-row [data-menu=menu]").isVisible(), false);
  await draw(long, { width: 1440, height: 900 });
  await settle();
  strictEqual((await look()).folded, false);
});

test("a locked text field holding a URL copies it from a button inside its trailing edge and says Copied", async () => {
  await draw(field("text-locked"), { width: 390, height: 900 });
  const copy = web.page.locator("input[name=link] + button");
  strictEqual(await copy.textContent(), "Copy");
  await copy.click();
  await web.page.waitForFunction(() => window.copied.length === 1);
  deepStrictEqual(await web.page.evaluate(() => window.copied), ["https://blocks-ui.pages.dev/s/8f2k"]);
  strictEqual(await copy.textContent(), "Copied");
  const inside = await web.page.evaluate(() => {
    const i = document.querySelector("input[name=link]").parentElement.getBoundingClientRect();
    const b = document.querySelector("input[name=link] + button").getBoundingClientRect();
    return b.right <= i.right && b.left >= i.left && b.top >= i.top && b.bottom <= i.bottom;
  });
  ok(inside, "the button is inside the field's box");
  strictEqual(await web.page.locator("input[name=link-empty] + button").count(), 0);
});

test("a set secret field holding its value draws it masked, Show reveals it and Copy copies it", async () => {
  await draw(field("secret"), { width: 390, height: 900 });
  const input = web.page.locator("input[name=key]");
  strictEqual(await input.getAttribute("type"), "password");
  strictEqual(await input.inputValue(), "sk-test-4f9a2c");
  const show = web.page.locator("input[name=key] ~ button >> nth=0");
  strictEqual(await show.textContent(), "Show");
  await show.click();
  strictEqual(await input.getAttribute("type"), "text");
  strictEqual(await show.textContent(), "Hide");
  await web.page.locator("input[name=key] ~ button >> nth=1").click();
  await web.page.waitForFunction(() => window.copied.length === 1);
  deepStrictEqual(await web.page.evaluate(() => window.copied), ["sk-test-4f9a2c"]);
  strictEqual(await web.page.locator("input[name=key-empty] ~ button").count(), 0);
});

const raw = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
const ssr = async (html, json, viewport = { width: 390, height: 900 }) => {
  const page = await web.browser.newPage({ viewport });
  const doc = `<!doctype html><meta charset=utf-8><link rel=stylesheet href=blocks.css><body><main>${html}</main><script id="blocks-screen" type="application/json">${json}</script><script type="module">import "/blocks.js";</script></body>`;
  await page.route("**/*", (r) => {
    const p = r.request().url().slice("http://blocks.test/".length);
    if (p === "") return r.fulfill({ body: doc, contentType: "text/html" });
    if (p === "blocks.js" || p === "blocks.css") return r.fulfill({ body: raw(`../../dist/${p}`), contentType: p.endsWith(".css") ? "text/css" : "text/javascript" });
    return r.fulfill({ status: 404 });
  });
  await page.goto("http://blocks.test/");
  return page;
};

test("an adopted server-rendered page wires secret Show/Hide, trailing Copy -> Copied confirmation, and row.buttons folding", async () => {
  const s = await ssr(raw("../../../fixtures/fields/html/secret.html"), raw("../../../fixtures/fields/secret.json"));
  await s.waitForFunction(() => typeof document.querySelector("input[name=key] ~ button")?.onclick === "function");
  await s.evaluate(() => {
    window.copied = [];
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: async (t) => void window.copied.push(t) } });
  });
  const inp = s.locator("input[name=key]");
  const show = s.locator("input[name=key] ~ button >> nth=0");
  const copy = s.locator("input[name=key] ~ button >> nth=1");
  strictEqual(await inp.getAttribute("type"), "password");
  strictEqual(await show.textContent(), "Show");
  await show.click();
  strictEqual(await inp.getAttribute("type"), "text");
  strictEqual(await show.getAttribute("aria-pressed"), "true");
  strictEqual(await show.textContent(), "Hide");
  await show.click();
  strictEqual(await inp.getAttribute("type"), "password");
  strictEqual(await show.getAttribute("aria-pressed"), "false");
  strictEqual(await show.textContent(), "Show");
  await copy.click();
  await s.waitForFunction(() => window.copied.length === 1);
  deepStrictEqual(await s.evaluate(() => window.copied), ["sk-test-4f9a2c"]);
  strictEqual(await copy.textContent(), "Copied");
  await s.close();

  const l = await ssr(raw("../../../fixtures/fields/html/text-locked.html"), raw("../../../fixtures/fields/text-locked.json"));
  await l.waitForFunction(() => typeof document.querySelector("input[name=link] + button")?.onclick === "function");
  await l.evaluate(() => {
    window.copied = [];
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: async (t) => void window.copied.push(t) } });
  });
  const lockCopy = l.locator("input[name=link] + button");
  await lockCopy.click();
  await l.waitForFunction(() => window.copied.length === 1);
  deepStrictEqual(await l.evaluate(() => window.copied), ["https://blocks-ui.pages.dev/s/8f2k"]);
  strictEqual(await lockCopy.textContent(), "Copied");
  await l.close();

  const r = await ssr(raw("../../../fixtures/html/row-order.html"), raw("../../../fixtures/blocks/row-order.json"), { width: 180, height: 900 });
  await r.waitForFunction(() => document.querySelector(".b-row")?.classList.contains("fold"));
  strictEqual(await r.locator(".b-row .rbf").isVisible(), true);
  strictEqual(await r.locator(".b-row .rbs").isVisible(), false);
  await r.setViewportSize({ width: 1440, height: 900 });
  await r.waitForFunction(() => !document.querySelector(".b-row")?.classList.contains("fold"));
  strictEqual(await r.locator(".b-row .rbs").isVisible(), true);
  await r.close();
});
