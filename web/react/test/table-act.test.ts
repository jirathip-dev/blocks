import { deepStrictEqual, ok } from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { buildSync } from "esbuild";
import { webkit } from "playwright";
import { reactJs } from "../../shot/shot.ts";

const web = fileURLToPath(new URL("../../", import.meta.url));
const deliveries = JSON.parse(readFileSync(new URL("../../../fixtures/blocks/table-deliveries.json", import.meta.url), "utf8"));
const html = buildSync({ stdin: { contents: 'export { render } from "./src/render/block.ts"; export { plain } from "./src/theme.ts";', resolveDir: web, loader: "ts" }, bundle: true, format: "iife", globalName: "H", write: false }).outputFiles[0].text;

let browser;
before(async () => (browser = await webkit.launch()));
after(() => browser.close());

test("React's table act button matches HTML markup and sends its action without firing the row tap", async () => {
  const p = await browser.newPage();
  await p.setContent("<base href=https://x.test/><div id=html></div><div id=react></div>");
  await p.addScriptTag({ content: reactJs() });
  await p.addScriptTag({ content: html });
  const [want, got] = await p.evaluate(async (b) => {
    const ctx = { screen: "deliveries", act: async () => true, tap: () => {}, open: new Set(), theme: window.H.plain, store: { get: () => null, put: () => {} }, held: new Map() };
    const a = document.getElementById("html"), r = document.getElementById("react");
    a.replaceChildren(window.H.render(b, ctx));
    window.R.boot(r, b, { sent: () => true, dropped: () => {} });
    await new Promise((t) => requestAnimationFrame(t));
    const kept = (n) => n === "role" || n.startsWith("data-") || n.startsWith("aria-");
    const seen = (e) => [e.tagName, [...e.classList].sort().join(" "), e.getAttributeNames().filter(kept).sort().map((n) => `${n}=${e.getAttribute(n)}`), [...e.childNodes].filter((t) => t.nodeType === 3).map((t) => t.textContent).join("")];
    const all = (root) => (root ? [root, ...root.querySelectorAll("*")].map(seen) : []);
    return [all(a.firstElementChild), all(r.querySelector(".b-view").firstElementChild)];
  }, deliveries);
  ok(want.length > 1);
  deepStrictEqual(got, want);
  const block = structuredClone(deliveries);
  block.rows[0].tap = { action: "open-po", values: { po: "PO-4102" } };
  await p.evaluate(async (b) => {
    window.sent = [];
    window.R.boot(
      document.getElementById("react"),
      { type: "screen", id: "s", title: "S", blocks: [b] },
      { sent: (a) => (window.sent.push(a), true), dropped: () => {} },
    );
    await new Promise((t) => requestAnimationFrame(t));
  }, block);
  await p.click('#react tr[data-id="PO-4102"] button.tba');
  await p.waitForFunction(() => window.sent.length === 1);
  deepStrictEqual(await p.evaluate(() => window.sent), [{ screen: "s", action: "add-invoice", block: "deliveries", values: { po: "PO-4102" } }]);
  await p.click('#react tr[data-id="PO-4102"] td >> text=Siam Steel Co.');
  await p.waitForFunction(() => window.sent.length === 2);
  deepStrictEqual(await p.evaluate(() => window.sent[1]), { screen: "s", action: "open-po", block: null, values: { po: "PO-4102" } });
  await p.close();
});
