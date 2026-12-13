import { deepStrictEqual, ok, strictEqual } from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { buildSync } from "esbuild";
import { webkit } from "playwright";
import { reactJs } from "../../shot/shot.ts";
import { css } from "../../src/core/index.ts";
import { defaultPair } from "../../src/gen/schemes.ts";

const web = fileURLToPath(new URL("../../", import.meta.url));
const html = buildSync({ stdin: { contents: 'export { render } from "./src/render/block.ts"; export { plain } from "./src/theme.ts";', resolveDir: web, loader: "ts" }, bundle: true, format: "iife", globalName: "H", write: false }).outputFiles[0].text;
const sheet = readFileSync(new URL("../../dist/blocks.css", import.meta.url), "utf8");

test("a screen title keeps its case in the markup and the look sets it: lowercase by default, as written with labels.screen as-is", async () => {
  const browser = await webkit.launch();
  const p = await browser.newPage();
  await p.setContent("<style id=sheet></style><style id=look></style><div id=html></div><div id=react></div>");
  await p.addScriptTag({ content: reactJs() });
  await p.addScriptTag({ content: html });
  await p.evaluate(async (s) => {
    document.getElementById("sheet").textContent = s;
    const b = { type: "screen", id: "s", title: "Delivery · Trips", blocks: [] };
    const ctx = { screen: "s", act: async () => true, tap: () => {}, open: new Set(), theme: window.H.plain, store: { get: () => null, put: () => {} }, held: new Map() };
    document.getElementById("html").replaceChildren(window.H.render(b, ctx));
    window.R.boot(document.getElementById("react"), b, { sent: () => true, dropped: () => {} });
    await new Promise((t) => requestAnimationFrame(t));
  }, sheet);
  const titles = (look) =>
    p.evaluate((l) => {
      document.getElementById("look").textContent = l;
      return ["#html", "#react"].map((r) => document.querySelector(`${r} .b-screen__title`).innerText);
    }, look);
  deepStrictEqual(await titles(css(defaultPair)), ["delivery · trips", "delivery · trips"]);
  deepStrictEqual(await titles(css(defaultPair, { labels: { screen: { case: "as-is" } } })), ["Delivery · Trips", "Delivery · Trips"]);
  await browser.close();
});

const fixture = JSON.parse(readFileSync(new URL("../../../fixtures/blocks/screen-bar.json", import.meta.url), "utf8"));
let shared;
before(async () => (shared = await webkit.launch()));
after(() => shared.close());

async function open(width, height) {
  const p = await shared.newPage({ viewport: { width, height } });
  await p.setContent("<style id=sheet></style><div id=html></div><div id=react></div>");
  await p.addScriptTag({ content: reactJs() });
  await p.addScriptTag({ content: html });
  await p.evaluate((s) => {
    document.getElementById("sheet").textContent = s;
    window.sent = [];
  }, sheet + css(defaultPair));
  return p;
}

async function boot(p, b, drawn) {
  await p.evaluate((b) => window.R.boot(document.getElementById("react"), b, { sent: (a) => (window.sent.push(a.action), true), dropped: () => {} }), b);
  await p.locator(`#react [data-id="${drawn}"]`).waitFor();
}

for (const [width, height] of [
  [390, 844],
  [1440, 900],
]) {
  test(`React at ${width} draws back, title and actions as one bar that sends each act and stays at the top while the blocks scroll`, async () => {
    const p = await open(width, height);
    await boot(p, fixture, "stop-1");
    const bar = p.locator("#react .tabh");
    deepStrictEqual(await bar.locator(":scope > *").evaluateAll((es) => es.map((e) => e.textContent)), ["‹ Runs", "Run 14", "Call", "Report"]);
    for (const k of ["back", "call", "report"]) await bar.locator(`[data-act="${k}"]`).click();
    deepStrictEqual(await p.evaluate(() => window.sent), ["back", "call", "report"]);
    await p.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    const at = await p.evaluate(() => ({ y: window.scrollY, bar: document.querySelector("#react .tabh").getBoundingClientRect().top, first: document.querySelector('#react [data-id="stop-1"]').getBoundingClientRect().bottom }));
    ok(at.y > 0, `the page scrolled: ${JSON.stringify(at)}`);
    strictEqual(at.bar, 0);
    ok(at.first < 0, `the first stop scrolled away under the bar: ${JSON.stringify(at)}`);
    await p.close();
  });
}

test("a screen with no title, back or actions draws no bar in React or HTML", async () => {
  const p = await open(390, 844);
  const b = { type: "screen", id: "bare", blocks: [{ type: "text", id: "t", markdown: "hi" }] };
  await boot(p, b, "t");
  await p.evaluate((b) => {
    const ctx = { screen: "bare", act: async () => true, tap: () => {}, open: new Set(), theme: window.H.plain, store: { get: () => null, put: () => {} }, held: new Map() };
    document.getElementById("html").replaceChildren(window.H.render(b, ctx));
  }, b);
  deepStrictEqual(await p.evaluate(() => ["#html", "#react"].map((r) => [document.querySelectorAll(`${r} .tabh`).length, document.querySelectorAll(`${r} [data-id="t"]`).length])), [
    [0, 1],
    [0, 1],
  ]);
  await p.close();
});

for (const [width, height, cap] of [
  [390, 844, false],
  [1440, 900, true],
]) {
  test(`a narrow screen at ${width} draws Back and ${cap ? "keeps its bar and blocks in one centred 640 px column" : "fills the width as before"}, in HTML and React`, async () => {
    const p = await open(width, height);
    await boot(p, fixture, "stop-1");
    await p.evaluate((b) => {
      const ctx = { screen: "bar", act: async () => true, tap: () => {}, open: new Set(), theme: window.H.plain, store: { get: () => null, put: () => {} }, held: new Map() };
      document.getElementById("html").replaceChildren(window.H.render(b, ctx));
    }, fixture);
    const boxes = await p.evaluate(() =>
      ["#html", "#react"].map((r) => {
        const host = document.querySelector(r).getBoundingClientRect();
        const s = document.querySelector(`${r} .scr`).getBoundingClientRect();
        const bar = document.querySelector(`${r} .tabh`).getBoundingClientRect();
        return { width: s.width, left: s.left - host.left, right: host.right - s.right, host: host.width, bar: bar.width <= s.width, back: document.querySelector(`${r} .tabh .b-back`).textContent };
      }),
    );
    for (const b of boxes) {
      strictEqual(b.back, "‹ Runs");
      ok(b.bar, `the bar stays inside the column: ${JSON.stringify(b)}`);
      if (cap) {
        strictEqual(b.width, 640);
        strictEqual(b.left, b.right);
      } else strictEqual(b.width, b.host);
    }
    await p.close();
  });
}

const read = (name) => JSON.parse(readFileSync(new URL(`../../../fixtures/blocks/${name}.json`, import.meta.url), "utf8"));

async function both(p, b, drawn) {
  await boot(p, b, drawn);
  await p.evaluate((b) => {
    const ctx = { screen: b.id, act: async () => true, tap: () => {}, open: new Set(), theme: window.H.plain, store: { get: () => null, put: () => {} }, held: new Map() };
    document.getElementById("html").replaceChildren(window.H.render(b, ctx));
  }, b);
}

for (const [width, height] of [
  [390, 844],
  [1440, 900],
]) {
  test(`a bar: false screen at ${width} draws no title bar, starts with its first block and keeps its title as the screen's name, in HTML and React`, async () => {
    const p = await open(width, height);
    await both(p, read("screen-bare"), "chat-1");
    const got = await p.evaluate(() =>
      ["#html", "#react"].map((r) => {
        const s = document.querySelector(`${r} .scr`);
        return { bars: s.querySelectorAll(".tabh").length, name: s.getAttribute("aria-label"), first: s.firstElementChild.dataset.id };
      }),
    );
    deepStrictEqual(got, [
      { bars: 0, name: "Home", first: "chats" },
      { bars: 0, name: "Home", first: "chats" },
    ]);
    await p.close();
  });

  test(`a medium-width screen at ${width} ${width > 900 ? "centres its blocks in an 880 px column" : "keeps its blocks at full width"} while its bar and side nav keep theirs, in HTML and React`, async () => {
    const measure = async (b) => {
      const p = await open(width, height);
      await both(p, b, "profile");
      const got = await p.evaluate(() =>
        ["#html", "#react"].map((r) => {
          const s = document.querySelector(`${r} .scr`);
          const cs = getComputedStyle(s);
          const box = s.getBoundingClientRect();
          const inner = { left: box.left + parseFloat(cs.paddingLeft), right: box.right - parseFloat(cs.paddingRight) };
          const form = s.querySelector('[data-id="profile"]').getBoundingClientRect();
          const rect = (q) => JSON.stringify(s.querySelector(q).getBoundingClientRect());
          return { inner: inner.right - inner.left, form: form.width, gap: [form.left - inner.left, inner.right - form.right], bar: rect(".tabh"), nav: rect(".sd") };
        }),
      );
      await p.close();
      return got;
    };
    const fixture = read("screen-column");
    const [capped, plain] = [await measure(fixture), await measure({ ...fixture, width: undefined })];
    for (const [i, g] of capped.entries()) {
      deepStrictEqual([g.bar, g.nav], [plain[i].bar, plain[i].nav], "the bar and the side nav are not narrowed");
      if (width > 900) {
        strictEqual(g.form, 880);
        ok(Math.abs(g.gap[0] - g.gap[1]) < 1, `the column is centred: ${JSON.stringify(g)}`);
      } else ok(Math.abs(g.form - g.inner) < 1, `full width below the cap: ${JSON.stringify(g)}`);
    }
  });
}
