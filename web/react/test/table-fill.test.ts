import { deepStrictEqual, ok, strictEqual } from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { webkit } from "playwright";
import { drawn } from "./pair.ts";

const rates = JSON.parse(readFileSync(new URL("../../../fixtures/blocks/table-rates.json", import.meta.url), "utf8"));
const WIDE = { width: 1440, height: 900 };
const PHONE = { width: 390, height: 844 };
let browser;
before(async () => (browser = await webkit.launch()));
after(() => browser.close());

const cell = (p, row, col) => p.locator(`tr[data-id="${row}"] > td[data-c="${col}"]`);

for (const r of ["html", "react"] as const) {
  test(`${r}: drag fill previews target cells, respects group boundary, cancels on Escape, and commits on release`, async () => {
    const p = await drawn(browser, r, rates, WIDE);
    strictEqual(await cell(p, "w1", "worker").locator(".tbfh").count(), 0);
    strictEqual(await cell(p, "w1", "rate").locator(".tbfh").count(), 1);
    const start = await cell(p, "w1", "rate").locator(".tbfh").boundingBox();
    const w3 = await cell(p, "w3", "rate").boundingBox();
    const w4 = await cell(p, "w4", "rate").boundingBox();
    await p.mouse.move(start.x + start.width / 2, start.y + start.height / 2);
    await p.mouse.down();
    await p.mouse.move(w4.x + w4.width / 2, w4.y + w4.height / 2, { steps: 6 });
    strictEqual(await p.locator(".tbfs").innerText(), "1,000 → 2 rows · release to fill · Escape cancels");
    strictEqual(await cell(p, "w2", "rate").innerText(), "1,000");
    strictEqual(await cell(p, "w4", "rate").innerText(), "650");
    ok((await cell(p, "w3", "rate").getAttribute("class")).includes("fill"));
    await p.keyboard.press("Escape");
    await p.mouse.up();
    strictEqual(await p.locator(".tbfs").count(), 0);
    deepStrictEqual(await p.evaluate(() => window.sent), []);
    await p.mouse.move(start.x + start.width / 2, start.y + start.height / 2);
    await p.mouse.down();
    await p.mouse.move(w3.x + w3.width / 2, w3.y + w3.height / 2, { steps: 5 });
    await p.mouse.up();
    await p.waitForFunction(() => window.sent.length === 2);
    deepStrictEqual(await p.evaluate(() => window.sent.map((a) => a.values.cell)), [
      { row: "w2", column: "rate", value: 1000 },
      { row: "w3", column: "rate", value: 1000 },
    ]);
    await p.close();
  });

  test(`${r}: Ctrl+D and Alt+ArrowDown respect group, all, fixed, and fill: false, and phone sheet has Fill down`, async () => {
    const p = await drawn(browser, r, rates, WIDE);
    await cell(p, "w1", "worker").focus();
    await p.keyboard.press("Control+d");
    deepStrictEqual(await p.evaluate(() => window.sent), []);
    await cell(p, "w1", "rate").focus();
    await p.keyboard.press("Control+d");
    await p.waitForFunction(() => window.sent.length === 2);
    deepStrictEqual(await p.evaluate(() => window.sent.map((a) => a.values.cell)), [
      { row: "w2", column: "rate", value: 1000 },
      { row: "w3", column: "rate", value: 1000 },
    ]);
    await p.evaluate(() => (window.sent = []));
    await cell(p, "w1", "fuel").focus();
    await p.keyboard.press("Alt+ArrowDown");
    await p.waitForFunction(() => window.sent.length === 4);
    deepStrictEqual(await p.evaluate(() => window.sent.map((a) => a.values.cell)), [
      { row: "w2", column: "fuel", value: 180 },
      { row: "w3", column: "fuel", value: 180 },
      { row: "w4", column: "fuel", value: 180 },
      { row: "w5", column: "fuel", value: 180 },
    ]);
    await p.evaluate(() => (window.sent = []));
    await cell(p, "w1", "rate").click();
    await cell(p, "w1", "rate").locator(".tbi").fill("1200");
    await p.keyboard.press("Control+d");
    await p.waitForFunction(() => window.sent.length === 3);
    deepStrictEqual(await p.evaluate(() => window.sent.map((a) => a.values.cell)), [
      { row: "w1", column: "rate", value: 1200 },
      { row: "w2", column: "rate", value: 1200 },
      { row: "w3", column: "rate", value: 1200 },
    ]);
    await p.close();
    const phone = await drawn(browser, r, rates, PHONE);
    await phone.locator('tr[data-id="w1"] .tbo button').click();
    const sheet = phone.locator(".tbsh [role=dialog]");
    strictEqual(await sheet.getByRole("button", { name: "Fill down Worker" }).count(), 0);
    await sheet.getByRole("textbox", { name: "Daily rate, Somchai P." }).fill("1200");
    await sheet.getByRole("button", { name: "Fill down Daily rate" }).click();
    await phone.waitForFunction(() => window.sent.length === 3);
    deepStrictEqual(await phone.evaluate(() => window.sent.map((a) => a.values.cell)), [
      { row: "w1", column: "rate", value: 1200 },
      { row: "w2", column: "rate", value: 1200 },
      { row: "w3", column: "rate", value: 1200 },
    ]);
    await phone.close();
  });
}
