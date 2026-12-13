import { deepStrictEqual, ok, strictEqual } from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { buildSync } from "esbuild";
import { webkit } from "playwright";
import { defaultPair, defaultStyle } from "../../src/gen/schemes.ts";
import { css } from "../../src/theme.ts";

const web = fileURLToPath(new URL("../../", import.meta.url));
const js = buildSync({ stdin: { contents: 'export { tokens } from "./src/render/kind/tokens.ts"; export { render } from "./src/render/block.ts"; export { plain } from "./src/theme.ts";', resolveDir: web, loader: "ts" }, bundle: true, format: "iife", globalName: "T", write: false }).outputFiles[0].text;
const sheet = readFileSync(new URL("../../dist/blocks.css", import.meta.url), "utf8");
const fixture = JSON.parse(readFileSync(new URL("../../../fixtures/blocks/tokens.json", import.meta.url), "utf8"));

let browser;
let page;
before(async () => {
  browser = await webkit.launch();
  page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.setContent(`<!doctype html><meta charset=utf-8><style>${sheet}</style><style>${css(defaultPair.light)}</style><body><div id=root></div>`);
  await page.addScriptTag({ content: js });
});
after(() => browser.close());

const draw = (b, size = { width: 1440, height: 900 }) =>
  page.setViewportSize(size).then(() =>
    page.evaluate(
      ([b, style]) => {
        for (const [k, v] of Object.entries(style)) document.documentElement.style.setProperty(k, v);
        window.sent = [];
        const ctx = { screen: "s", act: async (a) => (window.sent.push(a), true), tap: (t) => window.sent.push({ tap: t }), open: new Set(), theme: window.T.plain, store: { get: () => null, put: () => {} } };
        const e = window.T.tokens(b, ctx);
        e.classList.add("b", "b-tokens");
        document.getElementById("root").replaceChildren(e);
      },
      [b, defaultStyle],
    ),
  );

const state = () =>
  page.evaluate(() => {
    const i = document.querySelector(".tki");
    const shown = [...document.querySelectorAll(".tko")].filter((o) => !o.hidden && o.checkVisibility());
    const key = (o) => getComputedStyle(o, "::after");
    return {
      pills: [...document.querySelectorAll(".tok")].map((t) => [t.querySelector(".tkn").textContent, t.querySelector(".tkx").getAttribute("aria-label")]),
      expanded: i.getAttribute("aria-expanded"),
      active: document.getElementById(i.getAttribute("aria-activedescendant") ?? "")?.getAttribute("aria-label") ?? null,
      rows: shown.map((o) => [o.getAttribute("aria-label"), o.getAttribute("role"), key(o).display === "none" ? "" : key(o).content]),
      empty: document.querySelector(".tpe").checkVisibility() ? document.querySelector(".tpe").textContent : null,
      focus: document.activeElement === i,
      value: i.value,
    };
  });
const sent = () => page.evaluate(() => window.sent);

test("the To: bar draws its pills with a Remove <name> ×, a combobox over a listbox of the rows matching its text, ⌘ keycaps on the first nine", async () => {
  await draw(fixture);
  strictEqual((await state()).expanded, "false");
  await page.focus(".tki");
  const s = await state();
  deepStrictEqual(s.pills, [["Mira", "Remove Mira"], ["Scout", "Remove Scout"]]);
  deepStrictEqual([s.expanded, s.active, s.value], ["true", "Kit", "ki"]);
  deepStrictEqual(s.rows.map((r) => r.slice(0, 2)), [["Kit", "option"], ["Kira", "option"], ["Kiko", "option"]]);
  ok(s.rows.every((r, n) => r[2].includes(String(n + 1))), JSON.stringify(s.rows));
  deepStrictEqual(await page.$eval(".tki", (i) => [i.getAttribute("role"), i.getAttribute("aria-controls") === document.querySelector("[role=listbox]").id]), ["combobox", true]);
  await draw(fixture, { width: 390, height: 844 });
  await page.focus(".tki");
  deepStrictEqual((await state()).rows.map((r) => r[2]), ["", "", ""]);
});

test("typing filters by title and subtitle, sends filter debounced 120 ms, and no match shows empty", async () => {
  await page.clock.install({ time: 0 });
  await page.clock.pauseAt(1000);
  await draw({ ...fixture, query: "", filter: "find", empty: "Nobody" });
  await page.focus(".tki");
  await page.keyboard.type("design");
  deepStrictEqual((await state()).rows.map((r) => r[0]), ["Kira"]);
  await page.clock.runFor(119);
  deepStrictEqual(await sent(), []);
  await page.clock.runFor(1);
  deepStrictEqual(await sent(), [{ action: "find", block: "to", values: { query: "design" } }]);
  await page.keyboard.type("zz");
  const s = await state();
  deepStrictEqual([s.rows, s.empty], [[], "Nobody"]);
  await page.clock.runFor(120);
  deepStrictEqual((await sent()).map((a) => a.values.query), ["design", "designzz"]);
});

test("↓ and Enter add the active row as a token, clear the text, keep focus and send action with the tokens and picked; a tap and the shortcut do too", async () => {
  await draw(fixture);
  await page.focus(".tki");
  await page.keyboard.press("ArrowDown");
  strictEqual((await state()).active, "Kira");
  await page.keyboard.press("Enter");
  let s = await state();
  deepStrictEqual([s.pills.map((p) => p[0]), s.value, s.focus], [["Mira", "Scout", "Kira"], "", true]);
  deepStrictEqual(await sent(), [{ action: "to", block: "to", values: { tokens: ["mira", "scout", "kira"], picked: "kira" } }]);
  deepStrictEqual(s.rows.map((r) => r[0]), ["Kit", "Kiko"]);
  await page.click('.tko[aria-label="Kiko"]');
  await page.keyboard.press(process.platform === "darwin" ? "Meta+1" : "Control+1");
  s = await state();
  deepStrictEqual(s.pills.map((p) => p[0]), ["Mira", "Scout", "Kira", "Kiko", "Kit"]);
  deepStrictEqual((await sent()).slice(1), [
    { action: "to", block: "to", values: { tokens: ["mira", "scout", "kira", "kiko"], picked: "kiko" } },
    { action: "to", block: "to", values: { tokens: ["mira", "scout", "kira", "kiko", "kit"], picked: "kit" } },
  ]);
});

test("Backspace in an empty field removes the last token and announces it; × removes its own; Esc closes the list and keeps the tokens", async () => {
  await draw({ ...fixture, query: "" });
  await page.focus(".tki");
  await page.keyboard.press("Backspace");
  deepStrictEqual((await state()).pills.map((p) => p[0]), ["Mira"]);
  deepStrictEqual(await sent(), [{ action: "to", block: "to", values: { tokens: ["mira"], removed: "scout" } }]);
  strictEqual(await page.evaluate(() => [...document.querySelectorAll("[aria-live=polite]")].map((e) => e.textContent).join()), "Removed Scout");
  await page.click('[aria-label="Remove Mira"]');
  deepStrictEqual([(await state()).pills, (await sent())[1].values], [[], { tokens: [], removed: "mira" }]);
  await page.focus(".tki");
  strictEqual((await state()).expanded, "true");
  await page.keyboard.press("Escape");
  strictEqual((await state()).expanded, "false");
});

test("on a chat screen the To: bar's list floats over the composer: its first row is what a tap at its centre hits, at 390 and 1440", async () => {
  for (const size of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
    await page.setViewportSize(size);
    const hit = await page.evaluate((b) => {
      const ctx = { screen: "chat-new", act: async () => true, tap: () => {}, open: new Set(), theme: window.T.plain, store: { get: () => null, put: () => {} } };
      const screen = { type: "screen", id: "chat-new", title: "New chat", narrow: true, focus: true, blocks: [b, { type: "composer", id: "say", action: "send", placeholder: "Message" }] };
      document.getElementById("root").replaceChildren(window.T.render(screen, ctx));
      document.querySelector(".tki").focus();
      const o = document.querySelector(".tko");
      const r = o.getBoundingClientRect();
      return o.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2));
    }, fixture);
    ok(hit, JSON.stringify(size));
  }
});

test("on a chat screen the header sits above the To: bar and its back button takes a tap while the list is open, at 390 and 1440", async () => {
  for (const size of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
    await page.setViewportSize(size);
    const got = await page.evaluate((b) => {
      window.sent = [];
      const ctx = { screen: "chat-new", act: async (a) => (window.sent.push(a), true), tap: () => {}, open: new Set(), theme: window.T.plain, store: { get: () => null, put: () => {} } };
      const screen = { type: "screen", id: "chat-new", title: "New chat", back: "Chats", narrow: true, focus: true, blocks: [b, { type: "composer", id: "say", action: "send", placeholder: "Message" }] };
      document.getElementById("root").replaceChildren(window.T.render(screen, ctx));
      document.querySelector(".tki").focus();
      const back = document.querySelector(".b-back");
      const r = back.getBoundingClientRect();
      const listOpen = !document.querySelector(".tpl").hidden;
      document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2).click();
      return { above: back.getBoundingClientRect().bottom <= document.querySelector(".tkb").getBoundingClientRect().top, listOpen, sent: window.sent.map((a) => a.action) };
    }, fixture);
    deepStrictEqual(got, { above: true, listOpen: true, sent: ["back"] }, JSON.stringify(size));
  }
});

test("on a new chat the list closes when focus leaves the To: bar, so a tap reaches the composer under it, at 390 and 1440", async () => {
  for (const size of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
    await page.setViewportSize(size);
    await page.evaluate(([b, id]) => {
      window.sent = [];
      const ctx = { screen: id, act: async (a) => (window.sent.push(a), true), tap: () => {}, open: new Set(), theme: window.T.plain, store: { get: () => null, put: () => {} } };
      const screen = { type: "screen", id, title: "New chat", narrow: true, focus: true, blocks: [b, { type: "composer", id: "say", action: "send", placeholder: "Message" }] };
      document.getElementById("root").replaceChildren(window.T.render(screen, ctx));
    }, [fixture, `chat-blank-${size.width}`]);
    strictEqual((await state()).expanded, "false", JSON.stringify(size));
    await page.click(".tki");
    await page.keyboard.type("t");
    strictEqual((await state()).expanded, "true", JSON.stringify(size));
    await page.mouse.click(size.width - 2, size.height - 2);
    strictEqual((await state()).expanded, "false", JSON.stringify(size));
    await page.click(".cmp textarea");
    deepStrictEqual([await page.evaluate(() => document.activeElement?.tagName), await sent()], ["TEXTAREA", []], JSON.stringify(size));
  }
});
