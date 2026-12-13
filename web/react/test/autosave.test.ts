import { deepStrictEqual, strictEqual } from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { webkit } from "playwright";
import { clocked } from "./pair.ts";

const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
const fixture = (k) => JSON.parse(read(`../../../fixtures/blocks/${k}.json`));

let browser;
before(async () => (browser = await webkit.launch()));
after(() => browser.close());

const open = (b) => clocked(browser, b, ".save");

const status = (page) => page.locator(".save").evaluate((e) => [e.dataset.state, e.textContent]);
const sent = (page) => page.evaluate(() => window.sent);

test("a React form's autosave shows unsaved, sends once after the wait with the values and version, then saved", async () => {
  const { page, close } = await open(fixture("form-contact"));
  try {
    deepStrictEqual(await status(page), ["saved", "Saved"]);
    await page.locator('input[name="name"]').fill("Ann");
    deepStrictEqual(await status(page), ["dirty", "Unsaved changes"]);
    await page.clock.runFor(500);
    await page.locator('input[name="phone"]').fill("081");
    await page.clock.runFor(799);
    deepStrictEqual(await sent(page), [], "the wait starts again at each edit");
    await page.clock.runFor(1);
    const got = await sent(page);
    strictEqual(got.length, 1);
    deepStrictEqual([got[0].action, got[0].block, got[0].values.name, got[0].values.phone, got[0].values.version], ["save-contact", "contact", "Ann", "081", "v7"]);
    await page.waitForFunction(() => document.querySelector(".save")?.dataset.state === "saved");
  } finally {
    await close();
  }
});

test("a React form's autosave the host refuses shows the conflict and sends nothing more", async () => {
  const { page, close } = await open({ ...fixture("form-contact"), autosave: { action: "save-contact", version: "v7", state: "saved", wait: 300 } });
  try {
    await page.evaluate(() => (window.answer = false));
    await page.locator('input[name="name"]').fill("Ann");
    await page.clock.runFor(300);
    await page.waitForFunction(() => document.querySelector(".save")?.dataset.state === "conflict");
    deepStrictEqual(await status(page), ["conflict", "Not saved: changed elsewhere, reload to see it"]);
    await page.locator('input[name="name"]').fill("Ben");
    await page.clock.runFor(5000);
    strictEqual((await sent(page)).length, 1, "never saved over the other change");
  } finally {
    await close();
  }
});

test("React lines' autosave sends its rows and version once after the edits settle", async () => {
  const { page, close } = await open(fixture("lines-quotation"));
  try {
    await page.getByLabel("Qty, line 1").fill("3");
    deepStrictEqual(await status(page), ["dirty", "Unsaved changes"]);
    await page.clock.runFor(800);
    const got = (await sent(page)).filter((a) => a.action === "save-quote");
    strictEqual(got.length, 1);
    strictEqual(got[0].values.version, "q3");
    strictEqual(got[0].values.items[0].values.qty, "3");
  } finally {
    await close();
  }
});
