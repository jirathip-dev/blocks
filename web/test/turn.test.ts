import { deepStrictEqual, ok, strictEqual } from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { webkit } from "playwright";
import { mount, served } from "./served.ts";

const CARD = JSON.parse(readFileSync(fileURLToPath(new URL("../../fixtures/blocks/card-name-card.json", import.meta.url)), "utf8"));

let browser;
before(async () => (browser = await webkit.launch()));
after(() => browser.close());

async function page(how, o = {}) {
  const root = `<div id=root style="width:360px;--enter:100ms;--ease:linear"></div>`;
  const p = await served(browser, { viewport: { width: 390, height: 844 }, reducedMotion: o.still ? "reduce" : "no-preference", root });
  await mount(p, how, CARD);
  await p.waitForSelector(".b-card__front");
  return p;
}

const seen = (p) =>
  p.evaluate(() => {
    const vis = (sel) => document.querySelector(sel)?.checkVisibility({ visibilityProperty: true }) ?? null;
    return { picture: vis('[data-id="name-card-picture"]'), form: vis('[data-id="name-card-form"]'), focus: document.activeElement?.textContent ?? "" };
  });
const rect = (p, sel) => p.evaluate((sel) => JSON.parse(JSON.stringify(document.querySelector(sel).getBoundingClientRect())), sel);
const settled = (p) => p.waitForFunction(() => document.getAnimations().every((a) => a.playState === "finished"));

for (const how of ["html", "react"]) {
  test(`${how}: a card with a front shows its picture and an Edit control, its back hidden at the front's size`, async () => {
    const p = await page(how);
    deepStrictEqual((await seen(p)).picture, true);
    strictEqual((await seen(p)).form, false);
    strictEqual(await p.locator(".b-card__front > .b-card__turn").textContent(), "Edit");
    const [front, back] = [await rect(p, ".b-card__front"), await rect(p, ".b-card__back")];
    deepStrictEqual([back.width, back.height], [front.width, front.height]);
    ok(front.height > 100, `front drawn at the picture's size, got ${front.height}`);
    await p.close();
  });

  test(`${how}: Edit turns the card to its form and focuses Done; Done turns it back and focuses Edit`, async () => {
    const p = await page(how);
    await p.click(".b-card__front > .b-card__turn");
    await settled(p);
    deepStrictEqual(await seen(p), { picture: false, form: true, focus: "Done" });
    const turning = await p.evaluate(() => getComputedStyle(document.querySelector(".b-card__back")).transitionProperty);
    ok(turning.includes("transform"), turning);
    await p.click(".b-card__turnbar > .b-card__turn");
    await settled(p);
    deepStrictEqual(await seen(p), { picture: true, form: false, focus: "Edit" });
    await p.close();
  });

  test(`${how}: under reduced motion the card cross-fades without turning`, async () => {
    const p = await page(how, { still: true });
    await p.click(".b-card__front > .b-card__turn");
    const back = await p.evaluate(() => getComputedStyle(document.querySelector(".b-card__back")).transform);
    strictEqual(back, "none");
    await settled(p);
    deepStrictEqual(await seen(p), { picture: false, form: true, focus: "Done" });
    await p.close();
  });
}
