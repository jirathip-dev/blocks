import { deepStrictEqual, strictEqual } from "node:assert/strict";
import { after, before, test } from "node:test";
import { webkit } from "playwright";
import { drawn } from "./pair.ts";

const mode = { type: "picker", name: "mode", label: "Delivery", as: "segmented", options: ["Pickup", "Delivery", "Courier"], value: "Delivery" };
const order = { type: "form", id: "f", submit: { action: "go", label: "Go" }, fields: [mode] };
let browser;
before(async () => (browser = await webkit.launch()));
after(() => browser.close());

const page = (r, block) => drawn(browser, r, block);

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
