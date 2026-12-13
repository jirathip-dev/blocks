import { deepStrictEqual } from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { webkit } from "playwright";
import { reactJs } from "../../shot/shot.ts";

const statPick = JSON.parse(readFileSync(new URL("../../../fixtures/blocks/stat-pick.json", import.meta.url), "utf8"));

let browser;
before(async () => (browser = await webkit.launch()));
after(() => browser.close());

test("React's stat.pick toggles selection and filters blocks below via screen state", async () => {
  const p = await browser.newPage();
  await p.setContent("<base href=https://x.test/><div id=react></div>");
  await p.addScriptTag({ content: reactJs() });
  const screen = {
    type: "screen",
    id: "skills",
    blocks: [
      statPick,
      { type: "row", id: "r-expired", title: "Ada", show: { any: [{ eq: [{ get: "cert" }, null] }, { eq: [{ get: "cert" }, "expired"] }] } },
      { type: "row", id: "r-valid", title: "Ben", show: { any: [{ eq: [{ get: "cert" }, null] }, { eq: [{ get: "cert" }, "valid"] }] } },
    ],
  };
  await p.evaluate((s) => {
    window.R.boot(document.getElementById("react"), s, { sent: () => true, dropped: () => {} });
  }, screen);
  const state = () =>
    p.evaluate(() => ({
      pressed: [...document.querySelectorAll("#react button.st[data-tile]")].filter((b) => b.getAttribute("aria-pressed") === "true").map((b) => b.dataset.tile),
      shown: ["r-expired", "r-valid"].filter((id) => !document.querySelector(`#react [data-id="${id}"]`)?.hidden),
    }));
  deepStrictEqual(await state(), { pressed: [], shown: ["r-expired", "r-valid"] });
  await p.click('#react button.st[data-tile="expired"]');
  deepStrictEqual(await state(), { pressed: ["expired"], shown: ["r-expired"] });
  await p.click('#react button.st[data-tile="valid"]');
  deepStrictEqual(await state(), { pressed: ["valid"], shown: ["r-valid"] });
  await p.click('#react button.st[data-tile="valid"]');
  deepStrictEqual(await state(), { pressed: [], shown: ["r-expired", "r-valid"] });
  await p.close();
});
