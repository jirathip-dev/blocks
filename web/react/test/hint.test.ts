import { notStrictEqual, strictEqual } from "node:assert/strict";
import { after, before, test } from "node:test";
import { webkit } from "playwright";
import { defaultPair } from "../../src/gen/schemes.ts";
import { css as look } from "../../src/theme.ts";
import { drawn } from "./pair.ts";

const hint = "Add a title before you publish";
const button = (more = {}) => ({ type: "button", id: "publish", label: "Publish", action: "publish", hint, ...more });
const kinds = [
  ["button", { type: "button", id: "b", label: "Save", action: "save" }, "button"],
  ["chips", { type: "chips", id: "c", name: "c", options: [{ value: "a", label: "a" }, { value: "b", label: "b" }] }, ".chips button"],
  ["choice", { type: "choice", id: "q", action: "answer", question: "Merge it?", options: [{ value: "yes", label: "Yes" }] }, ".pick"],
  ["row", { type: "row", id: "r", title: "Build", tap: { action: "open" } }, ".row.tap"],
  ["card", { type: "card", id: "k", title: "Card", fold: { line: "Folded card" } }, ".fold"],
];
let browser;
before(async () => (browser = await webkit.launch()));
after(() => browser.close());

const page = async (r, block, viewport?) => {
  const p = await drawn(browser, r, block, viewport);
  await p.addStyleTag({ content: look(defaultPair.light) });
  return p;
};
const tip = (p) => p.evaluate(() => {
  const t = document.querySelector(".b-hint");
  return t && getComputedStyle(t).display !== "none" ? t.textContent : null;
});
const keyed = async (p, sel) => {
  await p.evaluate(() => document.activeElement instanceof HTMLElement && document.activeElement.blur());
  await p.keyboard.press("Shift");
  await p.evaluate((s) => document.querySelector(s).focus(), sel);
};
const ring = (p, sel) => p.evaluate((s) => getComputedStyle(document.querySelector(s)).outlineStyle, sel);

for (const r of ["html", "react"] as const) {
  test(`${r}: a button's hint is its description, hidden at rest, shown on hover and on keyboard focus`, async () => {
    const p = await page(r, button(), { width: 390, height: 844 });
    strictEqual(await p.locator("button").getAttribute("aria-description"), hint);
    strictEqual(await tip(p), null);
    await p.hover("button");
    strictEqual(await tip(p), hint);
    await p.mouse.move(0, 800);
    strictEqual(await tip(p), null);
    await keyed(p, "button");
    strictEqual(await p.evaluate(() => document.activeElement?.tagName), "BUTTON");
    strictEqual(await tip(p), hint);
    strictEqual(await ring(p, "button"), "solid");
    await p.close();
  });

  test(`${r}: a disabled button with a hint shows it on hover`, async () => {
    const off = button({ enabled: false });
    const p = await page(r, off, { width: 1440, height: 900 });
    if (r === "html") await p.evaluate((b) => window.H.behave(document.getElementById("root"), () => ({ type: "screen", id: "s", title: "S", blocks: [b] }))(), off);
    strictEqual(await p.locator("button").isDisabled(), true);
    await p.hover("button", { force: true });
    strictEqual(await tip(p), hint);
    strictEqual(await p.evaluate(() => getComputedStyle(document.querySelector("button")).cursor), "not-allowed");
    await p.close();
  });

  for (const [name, block, sel] of kinds) {
    test(`${r}: a ${name} shows a pointer and a hover state, and a focus ring from the keyboard only`, async () => {
      const p = await page(r, block);
      const at = () => p.evaluate((s) => { const e = getComputedStyle(document.querySelector(s)); return [e.cursor, e.backgroundColor]; }, sel);
      const [cursor, rest] = await at();
      strictEqual(cursor, "pointer");
      await p.hover(sel);
      notStrictEqual((await at())[1], rest);
      await p.mouse.move(0, 700);
      await keyed(p, sel);
      strictEqual(await p.evaluate((s) => document.activeElement === document.querySelector(s), sel), true);
      strictEqual(await ring(p, sel), "solid");
      await p.evaluate(() => document.activeElement instanceof HTMLElement && document.activeElement.blur());
      await p.locator(sel).first().click({ position: { x: 2, y: 2 } });
      strictEqual(await ring(p, sel), "none");
      await p.close();
    });
  }
}
