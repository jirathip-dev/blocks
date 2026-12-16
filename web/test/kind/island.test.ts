import { ok, strictEqual } from "node:assert/strict";
import { test } from "node:test";
import { box } from "./box.ts";
import { fixture, mounter, open } from "./webkit.ts";

const web = open({ width: 1440, height: 900 });
const mount = mounter(web);

test("an island with a 480 × 252 size draws a 480:252 box at most 480 px wide before its element is defined, and keeps it when the element upgrades, at 390 and 1440", async () => {
  for (const width of [390, 1440]) {
    const name = `x-sized-${width}`;
    await mount({ ...fixture("island"), name }, width);
    const room = await web.page.evaluate(() => document.getElementById("root").clientWidth);
    const before = await box(web.page, ".b-island[data-fallback]");
    ok(before, `${width}: no fallback drawn`);
    strictEqual(before.width, Math.min(480, room), `${width}: ${JSON.stringify(before)}`);
    ok(Math.abs(before.height - (before.width * 252) / 480) <= 1, `${width}: ${JSON.stringify(before)}`);
    await web.page.evaluate((n) => customElements.define(n, class extends HTMLElement { connectedCallback() { this.replaceChildren(); } }), name);
    await web.page.waitForFunction(() => !document.querySelector(".b-island[data-fallback]"));
    const after = await box(web.page, ".b-island");
    strictEqual(JSON.stringify(after), JSON.stringify(before), `${width}: the box moved on upgrade`);
  }
});
