import { deepStrictEqual, strictEqual } from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { buildSync } from "esbuild";
import { webkit } from "playwright";
import { reactJs } from "../../shot/shot.ts";

const css = readFileSync(new URL("../../dist/blocks.css", import.meta.url), "utf8");
const web = fileURLToPath(new URL("../../", import.meta.url));
const html = buildSync({ stdin: { contents: 'export { render } from "./src/render/block.ts"; export { plain } from "./src/theme.ts";', resolveDir: web, loader: "ts" }, bundle: true, format: "iife", globalName: "H", write: false }).outputFiles[0].text;
const mode = { type: "picker", name: "mode", label: "Delivery", as: "segmented", options: ["Pickup", "Delivery", "Courier"], value: "Delivery" };
const order = { type: "form", id: "f", submit: { action: "go", label: "Go" }, fields: [mode] };
let browser;
before(async () => (browser = await webkit.launch()));
after(() => browser.close());

async function page(r, block) {
  const p = await browser.newPage();
  await p.setContent("<base href=https://x.test/><div id=root></div>");
  await p.addScriptTag({ content: r === "html" ? html : reactJs() });
  await p.addStyleTag({ content: css });
  await p.evaluate(
    ([r, b]) => {
      window.sent = [];
      const root = document.getElementById("root");
      const screen = { type: "screen", id: "s", title: "S", blocks: [b] };
      if (r === "react") window.R.boot(root, screen, { sent: (a) => (window.sent.push(a), true), dropped: () => {} });
      else root.replaceChildren(window.H.render(screen, { screen: "s", act: async (a) => (window.sent.push(a), true), tap: () => {}, open: new Set(), theme: window.H.plain, store: { get: () => null, put: () => {} }, held: new Map() }));
    },
    [r, block] as const,
  );
  return p;
}

const sent = (p) => p.evaluate(() => window.sent.map((a) => a.values));
const picked = (p) => p.locator('[role=radiogroup] input[type=radio]:checked').getAttribute("value");

for (const r of ["html", "react"] as const) {
  test(`${r}: a segmented picker is a named radiogroup of radios, and a tap on a segment sends its value`, async () => {
    const p = await page(r, order);
    deepStrictEqual(await p.locator('[role=radiogroup][aria-label="Delivery"] input[type=radio]').evaluateAll((all) => all.map((i) => i.value)), ["Pickup", "Delivery", "Courier"]);
    strictEqual(await p.locator("select").count(), 0);
    await p.click("[role=radiogroup] label:has-text(\"Pickup\")");
    strictEqual(await picked(p), "Pickup");
    await p.click("[data-submit]");
    await p.waitForFunction(() => window.sent.length === 1);
    deepStrictEqual(await sent(p), [{ mode: "Pickup" }]);
    await p.close();
  });

  test(`${r}: the arrow keys move the pick between segments and the form sends it`, async () => {
    const p = await page(r, order);
    await p.focus('input[value="Delivery"]');
    await p.keyboard.press("ArrowRight");
    strictEqual(await picked(p), "Courier");
    await p.keyboard.press("ArrowLeft");
    await p.keyboard.press("ArrowLeft");
    strictEqual(await picked(p), "Pickup");
    await p.click("[data-submit]");
    await p.waitForFunction(() => window.sent.length === 1);
    deepStrictEqual(await sent(p), [{ mode: "Pickup" }]);
    await p.close();
  });

  test(`${r}: in a settings form a tap on a segment saves its value at once`, async () => {
    const p = await page(r, { type: "config", id: "c", action: "save", fields: [mode] });
    await p.click("[role=radiogroup] label:has-text(\"Courier\")");
    await p.waitForFunction(() => window.sent.length === 1);
    deepStrictEqual(await sent(p), [{ mode: "Courier" }]);
    await p.close();
  });

  test(`${r}: with more than four options a segmented picker draws the dropdown`, async () => {
    const p = await page(r, { ...order, fields: [{ ...mode, options: ["a", "b", "c", "d", "e"] }] });
    strictEqual(await p.locator("[role=radiogroup]").count(), 0);
    strictEqual(await p.locator('select[name="mode"]').count(), 1);
    await p.close();
  });
}
