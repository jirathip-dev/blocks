import { deepStrictEqual } from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { webkit } from "playwright";
import { clocked } from "./pair.ts";

const configCrew = JSON.parse(readFileSync(new URL("../../../fixtures/blocks/config-crew.json", import.meta.url), "utf8"));

const block = {
  type: "config",
  id: "cf",
  action: "save",
  fields: [
    { type: "text", name: "count", keyboard: "number", value: 3 },
    { type: "text", name: "note", value: "hi" },
    { type: "text", name: "kept", value: "same" },
  ],
};

let browser;
before(async () => (browser = await webkit.launch()));
after(() => browser.close());

const open = (b = block) => clocked(browser, b, 'input[name="count"]');

const sent = (page) => page.evaluate(() => window.sent.map((a) => a.values));

test("react: clearing a config field and blurring sends its empty value, null for a number and an empty string for text", async () => {
  const { page, close } = await open();
  await page.fill('input[name="count"]', "");
  await page.locator('input[name="count"]').blur();
  await page.fill('input[name="note"]', "");
  await page.locator('input[name="note"]').blur();
  await page.locator('input[name="kept"]').focus();
  await page.locator('input[name="kept"]').blur();
  deepStrictEqual(await sent(page), [{ count: null }, { note: "" }]);
  await close();
});

const live = { ...block, live: true };

test("react: a live config field sends what is typed after the debounce, without leaving the field", async () => {
  const { page, close } = await open(live);
  const note = page.locator('input[name="note"]');
  await note.fill("hiy");
  await page.clock.runFor(200);
  await note.press("o");
  await page.clock.runFor(299);
  deepStrictEqual(await sent(page), []);
  await page.clock.runFor(1);
  deepStrictEqual(await sent(page), [{ note: "hiyo" }]);
  await page.fill('input[name="count"]', "7");
  await page.clock.runFor(300);
  deepStrictEqual(await sent(page), [{ note: "hiyo" }, { count: "7" }]);
  await close();
});

test("react: a live config field sends a cleared value live and does not resend it on leaving", async () => {
  const { page, close } = await open(live);
  await page.fill('input[name="count"]', "");
  await page.clock.runFor(300);
  deepStrictEqual(await sent(page), [{ count: null }]);
  await page.fill('input[name="note"]', "");
  await page.clock.runFor(300);
  await page.locator('input[name="note"]').blur();
  deepStrictEqual(await sent(page), [{ count: null }, { note: "" }]);
  await close();
});

test("react: leaving a live config field sends its unsent value at once", async () => {
  const { page, close } = await open(live);
  await page.fill('input[name="note"]', "now");
  await page.locator('input[name="note"]').blur();
  deepStrictEqual(await sent(page), [{ note: "now" }]);
  await page.clock.runFor(1000);
  deepStrictEqual(await sent(page), [{ note: "now" }]);
  await close();
});

test("react: a config field without live sends nothing while typing", async () => {
  const { page, close } = await open();
  await page.locator('input[name="note"]').pressSequentially("yo");
  await page.clock.runFor(1000);
  deepStrictEqual(await sent(page), []);
  await close();
});

test("react: a config group header tri-state sends one action for the group and its fold button sends fold", async () => {
  const crew = { type: "card", id: "crew-card", title: "Crew", blocks: [configCrew] };
  const { page, close } = await clocked(browser, crew, ".cfg-chk");
  const states = await page.evaluate(() =>
    Array.from(document.querySelectorAll(".cfg-chk")).map((el) => [el.checked, el.indeterminate, el.getAttribute("aria-checked")]),
  );
  deepStrictEqual(states, [
    [false, true, "mixed"],
    [true, false, "true"],
    [false, false, "false"],
  ]);
  await page.locator(".cfg-chk").nth(0).click();
  await page.locator(".cfg-chk").nth(0).click();
  await page.locator(".cfg-chk").nth(1).click();
  await page.locator(".cfg-fold").nth(0).click();
  await page.locator(".cfg-fold").nth(1).click();
  const actions = await page.evaluate(() => window.sent.map((a) => [a.action, a.block, a.values]));
  deepStrictEqual(actions, [
    ["toggle-crew", "crew", { crew_ann: true, crew_ben: true, crew_chai: true }],
    ["toggle-crew", "crew", { crew_ann: false, crew_ben: false, crew_chai: false }],
    ["toggle-crew", "crew", { crew_dao: false, crew_ek: false }],
    ["fold", "crew", { group: "team-a", open: false }],
    ["fold", "crew", { group: "team-b", open: true }],
  ]);
  const foldStyle = await page.evaluate(() => {
    const b = document.querySelector(".cfg-fold");
    const cs = getComputedStyle(b);
    return [getComputedStyle(b, "::before").content, getComputedStyle(b, "::after").content, cs.textTransform, cs.whiteSpace];
  });
  deepStrictEqual(foldStyle, ["none", "none", "none", "normal"]);
  await close();
});

test("react: a live config group toggle does not drop a subsequent row toggle back to its pre-group value", async () => {
  const liveCrew = { ...configCrew, live: true, groups: [configCrew.groups[0]] };
  const { page, close } = await clocked(browser, liveCrew, ".cfg-chk");
  await page.locator('input[name="crew_ann"]').click();
  await page.locator(".cfg-chk").click();
  await page.locator('input[name="crew_ann"]').click();
  const actions = await page.evaluate(() => window.sent.map((a) => [a.action, a.block, a.values]));
  deepStrictEqual(actions, [
    ["toggle-crew", "crew", { crew_ann: false }],
    ["toggle-crew", "crew", { crew_ann: true, crew_ben: true, crew_chai: true }],
    ["toggle-crew", "crew", { crew_ann: false }],
  ]);
  await close();
});

