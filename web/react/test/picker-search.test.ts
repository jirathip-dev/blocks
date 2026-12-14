import { deepStrictEqual, ok } from "node:assert/strict";
import { after, before, test } from "node:test";
import { webkit } from "playwright";
import { drawn } from "./pair.ts";

const crew = { type: "picker", name: "crew", label: "Crew", options: ["Anong", "Niran", "Somchai", "Ploy", "Kittisak"], values: ["Anong", "Ploy"], multi: true, create: true };
const plan = { type: "picker", name: "plan", label: "Plan", options: ["free", "team", "enterprise"], value: "free", search: true };
const who = { type: "picker", name: "who", label: "Assignee", options: [], query: "find-people" };
const total = { type: "text", name: "total", label: "Total", value: 12500, currency: "THB" };
const off = { type: "date", name: "off", label: "Days off", range: true, min: "2026-01-01", max: "2026-12-31" };
const form = (fields) => ({ type: "form", id: "f", submit: { action: "save", label: "Save" }, fields });
let browser;
before(async () => (browser = await webkit.launch()));
after(() => browser.close());

for (const r of ["html", "react"] as const) {
  for (const width of [390, 1440]) {
    test(`${r} at ${width}: a multi picker types to filter, picks by keys and click, creates, drops a chip and sends the list`, async () => {
      const p = await drawn(browser, r, form([crew]), { width, height: 844 });
      const box = p.locator('input[role="combobox"]');
      const chips = () => p.locator(".cb .chip > span").allTextContents();
      const listed = () => p.locator('.cbl:not([hidden]) > [role="option"]').allTextContents();
      deepStrictEqual(await chips(), ["Anong", "Ploy"]);
      await box.click();
      deepStrictEqual(await listed(), ["Niran", "Somchai", "Kittisak"]);
      await box.pressSequentially("ni");
      deepStrictEqual(await listed(), ["Niran", "Add “ni”"]);
      deepStrictEqual(await box.getAttribute("aria-activedescendant"), await p.locator(".cbl > .on").getAttribute("id"));
      await box.press("Enter");
      deepStrictEqual([await chips(), await box.inputValue()], [["Anong", "Ploy", "Niran"], ""]);
      await box.pressSequentially("Zed");
      deepStrictEqual(await listed(), ["Add “Zed”"]);
      await box.press("Enter");
      deepStrictEqual(await chips(), ["Anong", "Ploy", "Niran", "Zed"]);
      await box.press("Backspace");
      deepStrictEqual(await chips(), ["Anong", "Ploy", "Niran"]);
      await box.press("ArrowDown");
      await box.press("ArrowDown");
      await box.press("Enter");
      deepStrictEqual(await chips(), ["Anong", "Ploy", "Niran", "Kittisak"]);
      await p.locator('.cbx[aria-label="Remove Anong"]').click();
      deepStrictEqual(await chips(), ["Ploy", "Niran", "Kittisak"]);
      deepStrictEqual(await p.evaluate(() => window.sent), [], "Return in the box picks; it does not submit the form");
      const right = await p.locator(".cb").evaluate((e) => e.getBoundingClientRect().right);
      ok(right <= width, `the picker fits ${width}`);
      await p.locator("button", { hasText: "Save" }).click();
      await p.waitForFunction(() => window.sent.length === 1);
      deepStrictEqual(await p.evaluate(() => window.sent.map((a) => a.values)), [{ crew: ["Ploy", "Niran", "Kittisak"] }]);
      await p.close();
    });

    test(`${r} at ${width}: a searchable picker narrows by typing, picks by arrow and Return, and Escape keeps the pick`, async () => {
      const p = await drawn(browser, r, form([plan]), { width, height: 844 });
      const box = p.locator('input[role="combobox"]');
      deepStrictEqual(await box.inputValue(), "free");
      await box.click();
      await box.fill("e");
      deepStrictEqual(await p.locator('.cbl > [role="option"]').allTextContents(), ["free", "team", "enterprise"]);
      await box.press("ArrowDown");
      await box.press("ArrowDown");
      await box.press("Enter");
      deepStrictEqual([await box.inputValue(), await box.getAttribute("aria-expanded")], ["enterprise", "false"]);
      await box.fill("xyz");
      await box.press("Escape");
      deepStrictEqual(await box.inputValue(), "enterprise");
      await p.locator("button", { hasText: "Save" }).click();
      await p.waitForFunction(() => window.sent.length === 1);
      deepStrictEqual(await p.evaluate(() => window.sent.map((a) => a.values)), [{ plan: "enterprise" }]);
      await p.close();
    });
  }

  test(`${r}: an async picker sends what is typed as its query action once typing pauses`, async () => {
    const p = await drawn(browser, r, form([who]), { width: 390, height: 844 });
    await p.clock.install();
    const box = p.locator('input[role="combobox"]');
    await box.click();
    await box.pressSequentially("an");
    deepStrictEqual(await p.evaluate(() => window.sent), []);
    await p.clock.runFor(300);
    await p.waitForFunction(() => window.sent.length === 1);
    deepStrictEqual(await p.evaluate(() => window.sent.map((a) => [a.action, a.values])), [["find-people", { who: "an" }]]);
    await p.close();
  });

  test(`${r}: a currency field groups while typing and sends the raw number`, async () => {
    const p = await drawn(browser, r, form([total]), { width: 390, height: 844 });
    const box = p.locator('input[name="total"]');
    deepStrictEqual([await p.locator(".cur > .cuc").textContent(), await box.inputValue()], ["THB", "12,500"]);
    await box.fill("");
    await box.pressSequentially("1234567.5");
    deepStrictEqual(await box.inputValue(), "1,234,567.5");
    await box.evaluate((i) => i.setSelectionRange(1, 1));
    await box.pressSequentially("9");
    deepStrictEqual(await box.inputValue(), "19,234,567.5");
    await p.locator("button", { hasText: "Save" }).click();
    await p.waitForFunction(() => window.sent.length === 1);
    deepStrictEqual(await p.evaluate(() => window.sent.map((a) => a.values)), [{ total: 19234567.5 }]);
    await p.close();
  });

  test(`${r}: a date range field sends its first and last day clicked on its calendar as an ISO interval`, async () => {
    const p = await drawn(browser, r, form([{ ...off, value: "2026-12-01/2026-12-02" }]), { width: 390, height: 844 });
    await p.locator(".dtt").click();
    await p.locator('.dd[aria-label="24 Dec 2026"]').click();
    await p.locator('.dd[aria-label="26 Dec 2026"]').click();
    await p.locator("button", { hasText: "Save" }).click();
    await p.waitForFunction(() => window.sent.length === 1);
    deepStrictEqual(await p.evaluate(() => window.sent.map((a) => a.values)), [{ off: "2026-12-24/2026-12-26" }]);
    await p.close();
  });

  test(`${r}: a picker auto-enables search at 8 options, respects search: false, and leaves <8 and segmented pickers unchanged`, async () => {
    const opts = (n: number) => Array.from({ length: n }, (_, i) => `opt-${i + 1}`);
    const screen = form([
      { type: "picker", name: "auto", label: "Auto", options: opts(8), value: "opt-1" },
      { type: "picker", name: "optedOut", label: "Opted out", options: opts(8), search: false, value: "opt-1" },
      { type: "picker", name: "short", label: "Short", options: opts(7), value: "opt-1" },
      { type: "picker", name: "seg", label: "Seg", as: "segmented", options: opts(4), value: "opt-1" },
    ]);
    const p = await drawn(browser, r, screen, { width: 390, height: 844 });
    deepStrictEqual(await p.locator('input[role="combobox"]').count(), 1);
    deepStrictEqual(await p.locator("select").count(), 2);
    deepStrictEqual(await p.locator('[role="radiogroup"]').count(), 1);
    const box = p.locator('input[role="combobox"]');
    await box.click();
    await box.fill("8");
    deepStrictEqual(await p.locator('.cbl:not([hidden]) > [role="option"]').allTextContents(), ["opt-8"]);
    await box.press("Enter");
    deepStrictEqual(await box.inputValue(), "opt-8");
    await p.close();
  });
}
