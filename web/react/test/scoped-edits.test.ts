import { deepStrictEqual } from "node:assert/strict";
import { after, before, test } from "node:test";
import { webkit } from "playwright";
import { drawn } from "./pair.ts";

const form = (id, notes) => ({ type: "form", id, submit: { action: `save-${id}`, label: `Save ${id}` }, fields: [{ type: "text", name: "notes", label: "Notes", value: notes }] });
const two = { type: "section", id: "both", blocks: [form("a", "one"), form("b", "two")] };
let browser;
before(async () => (browser = await webkit.launch()));
after(() => browser.close());

for (const r of ["html", "react"] as const) {
  test(`${r}: two forms sharing a field name keep their own edits`, async () => {
    const p = await drawn(browser, r, two, { width: 390, height: 844 });
    const notes = (id) => p.locator(`[data-id="${id}"] input[name="notes"]`);
    await notes("a").fill("changed");
    deepStrictEqual([await notes("a").inputValue(), await notes("b").inputValue()], ["changed", "two"]);
    await p.locator("button", { hasText: "Save b" }).click();
    await p.waitForFunction(() => window.sent.length === 1);
    deepStrictEqual(await p.evaluate(() => window.sent.map((a) => [a.action, a.values])), [["save-b", { notes: "two" }]]);
    await p.close();
  });
}
