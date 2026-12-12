import { deepStrictEqual, ok, strictEqual } from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { webkit } from "playwright";
import { drawn } from "./pair.ts";

const read = (p) => JSON.parse(readFileSync(new URL(`../../../fixtures/${p}.json`, import.meta.url), "utf8"));
const form = (name) => read(`fields/${name}`).blocks[0];
let browser;
before(async () => (browser = await webkit.launch()));
after(() => browser.close());

const row = (p) =>
  p.evaluate(() => {
    const r = document.querySelector(".b-row");
    const shown = (e) => e.checkVisibility();
    return {
      folded: r.classList.contains("fold"),
      meta: [...r.querySelectorAll(".b-row__meta")].map((m) => m.textContent),
      named: [...r.querySelectorAll(".b-row__buttons > *")].filter(shown).map((b) => b.getAttribute("aria-label") ?? b.textContent),
      dot: r.querySelector(".b-row__unread")?.getAttribute("aria-label"),
      fold: [...r.querySelectorAll("[data-menu=fold] + .mnu .mni")].map((m) => m.textContent),
      more: [...r.querySelectorAll(".mnb")].filter(shown).map((m) => m.dataset.menu),
    };
  });

const stub = (p) => p.evaluate(() => ((window.copied = []), Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: async (t) => void window.copied.push(t) } })));

for (const r of ["html", "react"] as const) {
  test(`${r}: a row draws its meta lines, its three actions, an Unread dot, and a press sends the act on the row`, async () => {
    const p = await drawn(browser, r, read("blocks/row-order"), { width: 1440, height: 900 });
    const got = await row(p);
    deepStrictEqual(got, { folded: false, meta: ["Due 14 Dec", "Siam Cement, Bang Na yard"], named: ["Copy", "Add to my sheet", "Cancel order"], dot: "Unread", fold: ["Copy", "Add to my sheet", "Cancel order"], more: [] });
    await p.click(".b-row__buttons [aria-label='Add to my sheet']");
    deepStrictEqual(await p.evaluate(() => window.sent.map((a) => [a.action, a.block])), [["sheet-po", "order"]]);
    await p.close();
  });

  test(`${r}: at 390 actions too wide for their line fold into the ⋯ menu before the row's own`, async () => {
    const long = read("blocks/row-order");
    long.buttons = long.buttons.map((a) => ({ ...a, icon: undefined, label: `${a.label} for the whole team` }));
    long.menu = [{ label: "Rename", action: "rename-po" }];
    const p = await drawn(browser, r, long, { width: 390, height: 844 });
    await p.waitForFunction(() => document.querySelector(".b-row.fold"));
    const got = await row(p);
    deepStrictEqual([got.named, got.more, got.fold], [[], ["fold"], ["Copy for the whole team", "Add to my sheet for the whole team", "Cancel order for the whole team", "Rename"]]);
    await p.close();
  });

  test(`${r}: a locked text field copies its value from a button in its trailing edge and says Copied`, async () => {
    const p = await drawn(browser, r, form("text-locked"), { width: 390, height: 844 });
    await stub(p);
    const copy = p.locator("input[name=link] + button");
    strictEqual(await copy.textContent(), "Copy");
    await copy.click();
    await p.waitForFunction(() => window.copied.length === 1);
    deepStrictEqual(await p.evaluate(() => window.copied), ["https://blocks-ui.pages.dev/s/8f2k"]);
    await p.waitForFunction(() => document.querySelector("input[name=link] + button").textContent === "Copied");
    strictEqual(await p.locator("input[name=link-empty] + button").count(), 0);
    await p.close();
  });

  test(`${r}: a set secret holding its value is masked, Show reveals it and Copy copies it`, async () => {
    const p = await drawn(browser, r, form("secret"), { width: 390, height: 844 });
    await stub(p);
    const input = p.locator("input[name=key]");
    deepStrictEqual([await input.getAttribute("type"), await input.inputValue()], ["password", "sk-test-4f9a2c"]);
    const show = p.locator("input[name=key] ~ button >> nth=0");
    await show.click();
    await p.waitForFunction(() => document.querySelector("input[name=key]").type === "text");
    strictEqual(await show.textContent(), "Hide");
    await p.locator("input[name=key] ~ button >> nth=1").click();
    await p.waitForFunction(() => window.copied.length === 1);
    deepStrictEqual(await p.evaluate(() => window.copied), ["sk-test-4f9a2c"]);
    ok((await p.locator("input[name=key-empty] ~ button").count()) === 0);
    await p.close();
  });
}

for (const r of ["html", "react"] as const) {
  test(`${r}: a set secret without reveal has no Show or Copy button`, async () => {
    const p = await drawn(browser, r, { type: "form", id: "f", fields: [{ type: "secret", name: "key", set: true, value: "hidden" }] }, { width: 390, height: 844 });
    strictEqual(await p.locator("input[name=key] ~ button").count(), 0);
    strictEqual(await p.locator("input[name=key]").getAttribute("type"), "password");
    await p.close();
  });
}
