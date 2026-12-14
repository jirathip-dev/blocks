import { deepStrictEqual, ok, strictEqual } from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { webkit } from "playwright";
import { defaultPair } from "../../src/gen/schemes.ts";
import { css as look } from "../../src/theme.ts";
import { drawn } from "./pair.ts";

const loadFixture = (name: string) => JSON.parse(readFileSync(new URL(`../../../fixtures/blocks/${name}.json`, import.meta.url), "utf8"));

let browser: Awaited<ReturnType<typeof webkit.launch>>;
before(async () => {
  browser = await webkit.launch();
});
after(() => browser.close());

const mount = async (r: "html" | "react", block: unknown, viewport: { width: number; height: number }, dark = false) => {
  const p = await drawn(browser, r, block, viewport);
  await p.addStyleTag({ content: look(dark ? defaultPair.dark : defaultPair.light) });
  return p;
};

for (const r of ["html", "react"] as const) {
  test(`${r}: kbd caps hide on buttons and inputs at 390px, appear at 1440px, and stay visible in prose`, async () => {
    const kbdBtn = loadFixture("button-kbd");
    const joined = loadFixture("card-joined");
    const form = loadFixture("form-affix");

    const pPhoneBtn = await mount(r, kbdBtn, { width: 390, height: 844 });
    strictEqual(
      await pPhoneBtn.evaluate(() => {
        const e = document.querySelector("button .b-kbds");
        return e ? getComputedStyle(e).display : null;
      }),
      "none",
    );
    await pPhoneBtn.close();

    const pWideBtn = await mount(r, kbdBtn, { width: 1440, height: 900 });
    const wideBtnKbd = await pWideBtn.evaluate(() => {
      const e = document.querySelector("button .b-kbds");
      if (!e) return null;
      return { display: getComputedStyle(e).display, width: e.getBoundingClientRect().width };
    });
    ok(wideBtnKbd && wideBtnKbd.display !== "none" && wideBtnKbd.width > 0);
    await pWideBtn.close();

    const pPhoneProse = await mount(r, joined, { width: 390, height: 844 });
    const proseKbd = await pPhoneProse.evaluate(() => {
      const e = document.querySelector(".prose .b-kbds");
      if (!e) return null;
      return { display: getComputedStyle(e).display, width: e.getBoundingClientRect().width };
    });
    ok(proseKbd && proseKbd.display !== "none" && proseKbd.width > 0);
    const joinedHeights = await pPhoneProse.evaluate(() => [...document.querySelectorAll(".b-btng > button")].map((b) => b.getBoundingClientRect().height));
    ok(joinedHeights.every((h) => h >= 44));
    await pPhoneProse.close();

    const pPhoneForm = await mount(r, form, { width: 390, height: 844 }, true);
    strictEqual(
      await pPhoneForm.evaluate(() => {
        const e = document.querySelector(".fda .b-kbds");
        return e ? getComputedStyle(e).display : null;
      }),
      "none",
    );
    strictEqual(await pPhoneForm.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
    await pPhoneForm.close();

    const pWideForm = await mount(r, form, { width: 1440, height: 900 }, true);
    const wideFormKbd = await pWideForm.evaluate(() => {
      const e = document.querySelector(".fda .b-kbds");
      if (!e) return null;
      return { display: getComputedStyle(e).display, width: e.getBoundingClientRect().width };
    });
    ok(wideFormKbd && wideFormKbd.display !== "none" && wideFormKbd.width > 0);
    await pWideForm.fill('input[name="query"]', "run");
    strictEqual(await pWideForm.evaluate(() => document.querySelector('input[name="query"]')?.closest(".sb")?.querySelector<HTMLElement>(".fda-suf")?.hidden), true);
    await pWideForm.click(".sb button.sbx");
    strictEqual(await pWideForm.evaluate(() => document.querySelector('input[name="query"]')?.closest(".sb")?.querySelector<HTMLElement>(".fda-suf")?.hidden), false);
    await pWideForm.close();
  });

  test(`${r}: split button draws connected primary and menu trigger without overlap in light and dark mode`, async () => {
    const split = loadFixture("button-split");
    for (const dark of [false, true]) {
      const p = await mount(r, split, { width: 390, height: 844 }, dark);
      const boxes = await p.evaluate(() => {
        const g = document.querySelector(".b-btng");
        if (!g) return null;
        const buttons = [...g.querySelectorAll<HTMLButtonElement>(":scope > button")];
        return {
          role: g.getAttribute("role"),
          expanded: buttons[1]?.getAttribute("aria-expanded"),
          hasPopup: buttons[1]?.getAttribute("aria-haspopup"),
          rects: buttons.map((b) => {
            const rect = b.getBoundingClientRect();
            return { left: rect.left, right: rect.right, width: rect.width, height: rect.height };
          }),
        };
      });
      ok(boxes);
      strictEqual(boxes.role, "group");
      strictEqual(boxes.hasPopup, "menu");
      strictEqual(boxes.expanded, "false");
      strictEqual(boxes.rects.length, 2);
      const [first, second] = boxes.rects;
      ok(first && second);
      ok(first.height >= 44 && second.height >= 44);
      ok(second.width >= 44);
      ok(second.left >= first.right - 0.5);
      await p.close();
    }

    const disabledSplit = { ...split, enabled: false };
    const pOff = await mount(r, disabledSplit, { width: 1440, height: 900 });
    if (r === "html") {
      await pOff.evaluate((b) => {
        const root = document.getElementById("root");
        if (root) window.H.behave(root, () => ({ type: "screen", id: "s", title: "S", blocks: [b] }))();
      }, disabledSplit);
    }
    const disabled = await pOff.evaluate(() => [...document.querySelectorAll<HTMLButtonElement>(".b-btng > button")].map((b) => b.disabled));
    deepStrictEqual(disabled, [true, true]);
    await pOff.close();
  });
}
