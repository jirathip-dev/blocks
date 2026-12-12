import { deepStrictEqual, ok, strictEqual } from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { webkit } from "playwright";
import { drawn } from "./pair.ts";

const fixture = (k) => JSON.parse(readFileSync(new URL(`../../../fixtures/blocks/${k}.json`, import.meta.url), "utf8"));
let browser;
before(async () => (browser = await webkit.launch()));
after(() => browser.close());

const peek = (p) =>
  p.evaluate(() => {
    const d = document.querySelector("dialog.pk[open]");
    return d && { preview: d.querySelector(".pkp").getAttribute("aria-label"), body: d.querySelector(".pkb").textContent, menu: [...d.querySelectorAll(".pkm [role=menuitem]")].map((x) => x.textContent) };
  });

for (const r of ["html", "react"] as const) {
  test(`${r}: a right-click on a row with a peek opens its preview above its menu; a menu pick sends its action on the row and closes it`, async () => {
    const p = await drawn(browser, r, { type: "list", id: "l", rows: [fixture("row-peek")] }, { width: 390, height: 844 });
    strictEqual(await peek(p), null);
    await p.click(".b-row[data-peek]", { button: "right" });
    const got = await peek(p);
    strictEqual(got.preview, "Open Design crit");
    ok(got.body.includes("Pushed the new header."), got.body);
    deepStrictEqual(got.menu, ["Mark unread", "Pin", "Rename", "Hide"]);
    await p.click("dialog.pk .pkm [role=menuitem] >> text=Pin");
    await p.waitForFunction(() => !document.querySelector("dialog.pk[open]"));
    deepStrictEqual(await p.evaluate(() => window.sent.map((a) => [a.action, a.block])), [["pin-crit", "peek"]]);
    await p.close();
  });
}

test("react: a tap on the open preview sends the row's tap and closes the peek, and Escape closes it with the focus back on the row", async () => {
  const p = await drawn(browser, "react", { type: "list", id: "l", rows: [fixture("row-peek")] }, { width: 390, height: 844 });
  await p.click(".b-row[data-peek]", { button: "right" });
  await p.click("dialog.pk .pkp");
  await p.waitForFunction(() => !document.querySelector("dialog.pk[open]"));
  deepStrictEqual(await p.evaluate(() => window.sent.map((a) => a.action)), ["open-crit"]);
  await p.focus(".b-row[data-peek]");
  await p.keyboard.press("Shift+F10");
  ok(await peek(p));
  await p.keyboard.press("Escape");
  await p.waitForFunction(() => !document.querySelector("dialog.pk[open]"));
  strictEqual(await p.evaluate(() => document.activeElement.dataset.id), "peek");
  await p.close();
});

for (const r of ["html", "react"] as const)
  test(`${r}: a right-click on a top-row tile with a menu and no peek opens that menu alone, focused, and a pick sends its action on the tile`, async () => {
    const nori = { type: "row", id: "t-nori", title: "Nori", tap: { action: "open-nori" }, figure: { avatars: [{ name: "Nori" }] }, menu: [{ label: "Mark unread", action: "unread" }, { label: "Hide", action: "hide" }] };
    const p = await drawn(browser, r, { type: "list", id: "top", across: true, rows: [nori] }, { width: 390, height: 844 });
    await p.click('.list.across > .row[data-id="t-nori"]', { button: "right" });
    const got = await p.evaluate(() => {
      const d = document.querySelector("dialog.pk[open]");
      return d && { preview: !!d.querySelector(".pkp"), menu: [...d.querySelectorAll(".pkm [role=menuitem]")].map((x) => x.textContent), focus: document.activeElement?.textContent };
    });
    deepStrictEqual(got, { preview: false, menu: ["Mark unread", "Hide"], focus: "Mark unread" });
    await p.click("dialog.pk .pkm [role=menuitem] >> text=Hide");
    await p.waitForFunction(() => !document.querySelector("dialog.pk[open]"));
    deepStrictEqual(await p.evaluate(() => window.sent.map((a) => [a.action, a.block])), [["hide", "t-nori"]]);
    await p.close();
  });
