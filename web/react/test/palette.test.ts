import { deepStrictEqual, strictEqual } from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { webkit } from "playwright";
import { drawn } from "./pair.ts";

const block = JSON.parse(readFileSync(new URL("../../../fixtures/blocks/command.json", import.meta.url), "utf8"));
let browser;
before(async () => (browser = await webkit.launch()));
after(() => browser.close());

const state = (p) =>
  p.evaluate(() => {
    const f = document.querySelector(".cmdq");
    const on = document.querySelector('.cmdo[aria-selected="true"]');
    return {
      value: f.value,
      rows: [...document.querySelectorAll(".cmdo .cmdn")].map((n) => n.textContent),
      bold: [...document.querySelectorAll(".cmdo .cmdn b")].map((b) => b.textContent),
      on: on?.querySelector(".cmdn").textContent,
      active: f.getAttribute("aria-activedescendant") === on?.id,
      empty: !document.querySelector(".cmde").hidden,
    };
  });
const actions = (p) => p.evaluate(() => window.sent.map((a) => a.action));

for (const r of ["html", "react"] as const) {
  test(`${r}: typing filters with the matched letters bold and sends the query; no match shows the empty state; Esc clears the field inline`, async () => {
    const p = await drawn(browser, r, block);
    await p.focus(".cmdq");
    await p.keyboard.type("dep");
    const s = await state(p);
    deepStrictEqual([s.rows, s.bold, s.on, s.active], [["New deploy"], ["dep"], "New deploy", true]);
    await p.waitForFunction(() => window.sent.some((a) => a.action === "find"));
    deepStrictEqual(await p.evaluate(() => window.sent.filter((a) => a.action === "find").at(-1).values), { q: "dep" });
    await p.keyboard.type("zzz");
    deepStrictEqual([(await state(p)).rows, (await state(p)).empty], [[], true]);
    await p.keyboard.press("Escape");
    const c = await state(p);
    deepStrictEqual([c.value, c.rows.length, c.empty], ["", 6, false]);
    await p.close();
  });

  test(`${r}: arrows skip the disabled command and stop at the ends, Home and End jump, Enter runs the highlighted command`, async () => {
    const p = await drawn(browser, r, block);
    await p.focus(".cmdq");
    strictEqual((await state(p)).on, "New deploy");
    await p.keyboard.press("ArrowUp");
    strictEqual((await state(p)).on, "New deploy");
    const seen = [];
    for (let i = 0; i < 5; i++) {
      await p.keyboard.press("ArrowDown");
      seen.push((await state(p)).on);
    }
    deepStrictEqual(seen, ["New project", "Open inbox", "Home", "Settings", "Settings"]);
    await p.keyboard.press("Home");
    strictEqual((await state(p)).on, "New deploy");
    await p.keyboard.press("End");
    deepStrictEqual([(await state(p)).on, (await state(p)).active], ["Settings", true]);
    await p.keyboard.press("Home");
    await p.keyboard.press("ArrowDown");
    await p.keyboard.press("Enter");
    deepStrictEqual(await actions(p), ["new-project"]);
    await p.close();
  });

  test(`${r}: a command's shortcut runs it from the page, never from another text field`, async () => {
    const p = await drawn(browser, r, block);
    const mod = (await p.evaluate(() => /Mac|iPhone|iPad/.test(navigator.platform))) ? "Meta" : "Control";
    await p.evaluate(() => document.body.append(Object.assign(document.createElement("input"), { id: "other" })));
    await p.focus("#other");
    await p.keyboard.press(`${mod}+d`);
    deepStrictEqual(await actions(p), []);
    await p.evaluate(() => document.activeElement.blur());
    await p.keyboard.press(`${mod}+d`);
    deepStrictEqual(await actions(p), ["new-deploy"]);
    await p.focus(".cmdq");
    await p.keyboard.press(`${mod}+Shift+n`);
    deepStrictEqual(await actions(p), ["new-deploy", "new-project"]);
    await p.close();
  });
}
