import { deepStrictEqual } from "node:assert/strict";
import { after, before, test } from "node:test";
import { webkit } from "playwright";
import { clocked } from "./pair.ts";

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
