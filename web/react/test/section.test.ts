import { deepStrictEqual } from "node:assert/strict";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { buildSync } from "esbuild";
import { webkit } from "playwright";
import { reactJs } from "../../shot/shot.ts";

const web = fileURLToPath(new URL("../../", import.meta.url));
const html = buildSync({ stdin: { contents: 'export { render } from "./src/render/block.ts"; export { plain } from "./src/theme.ts";', resolveDir: web, loader: "ts" }, bundle: true, format: "iife", globalName: "H", write: false }).outputFiles[0].text;
const screen = {
  type: "screen",
  id: "s",
  title: "S",
  blocks: [
    { type: "section", id: "working", header: "Working", fold: { open: true }, footer: "2 lanes", blocks: [{ type: "text", id: "w1", markdown: "impl 12" }] },
    { type: "section", id: "needs", header: "Needs approval", fold: { open: false }, blocks: [{ type: "text", id: "n1", markdown: "ask 4" }] },
  ],
};

let browser;
before(async () => (browser = await webkit.launch()));
after(() => browser.close());

test("a folding section's header sends fold with its id and the other state from React as from the HTML renderer, and a shut one draws no blocks", async () => {
  const p = await browser.newPage();
  await p.setContent("<div id=html></div><div id=react></div>");
  await p.addScriptTag({ content: reactJs() });
  await p.addScriptTag({ content: html });
  await p.evaluate((b) => {
    window.posts = [];
    window.sent = [];
    const ctx = { screen: "s", act: async (a) => (window.posts.push(a), true), tap: () => {}, open: new Set(), theme: window.H.plain, store: { get: () => null, put: () => {} } };
    document.getElementById("html").replaceChildren(window.H.render(b, ctx));
    window.R.boot(document.getElementById("react"), b, { sent: (a) => (window.sent.push(a), true), dropped: () => {} });
  }, screen);
  await p.waitForSelector("#react button.sf");
  for (const root of ["#html", "#react"]) {
    deepStrictEqual(await p.locator(`${root} [data-block=text]`).evaluateAll((e) => e.map((x) => x.dataset.id)), ["w1"]);
    deepStrictEqual(await p.locator(`${root} button.sf`).evaluateAll((e) => e.map((x) => x.getAttribute("aria-expanded"))), ["true", "false"]);
    await p.click(`${root} [data-id=working] button.sf`);
    await p.click(`${root} [data-id=needs] button.sf`);
  }
  await p.waitForFunction(() => window.sent.length === 2);
  const [posts, sent] = await p.evaluate(() => [window.posts, window.sent]);
  const want = [
    { action: "fold", block: "working", values: { open: false } },
    { action: "fold", block: "needs", values: { open: true } },
  ];
  deepStrictEqual(posts, want);
  deepStrictEqual(sent, want.map((a) => ({ screen: "s", ...a })));
  deepStrictEqual(await p.locator("#react [data-block=text]").evaluateAll((e) => e.map((x) => x.dataset.id)), ["w1"]);
  await p.close();
});
