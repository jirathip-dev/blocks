import { deepStrictEqual } from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { webkit } from "playwright";
import { drawn } from "./pair.ts";

const readings = JSON.parse(readFileSync(new URL("../../../fixtures/blocks/form-readings.json", import.meta.url), "utf8"));
const spun = { ...readings, fields: [...readings.fields.slice(0, 2), { type: "number", name: "r3", label: "Reading 3 (mm)", precision: 2 }] };

for (const adapter of ["html", "react"]) {
  test(adapter + " types readings from the pad, moves with Next, takes back with Undo and sends them", async (t) => {
    const browser = await webkit.launch();
    t.after(() => browser.close());
    const p = await drawn(browser, adapter, spun, { width: 390, height: 844 });
    const pad = p.getByRole("group", { name: "Number pad" });
    for (const n of ["4", "Undo", "Decimal point", "5", "Minus", "Next", "1", "2", "Decimal point", "5"]) await pad.getByRole("button", { name: n, exact: true }).click();
    const seen = await p.evaluate(() => ({
      values: [...document.querySelectorAll("#root input")].map((i) => i.value),
      modes: [...document.querySelectorAll("#root input")].map((i) => i.inputMode),
      focused: document.activeElement?.getAttribute("name"),
      next: document.querySelector(".numpad .next")?.hasAttribute("disabled"),
    }));
    deepStrictEqual(seen, { values: ["-0.42", "-0.5", "12.5"], modes: ["none", "none", "none"], focused: "r3", next: true });
    await p.getByRole("button", { name: "Save readings" }).click();
    const sent = await p.evaluate(() => window.sent.map((a) => ({ action: a.action, values: a.values })));
    deepStrictEqual(sent, [{ action: "save-readings", values: { r1: "-0.42", r2: "-0.5", r3: 12.5 } }]);
    await p.close();
  });
}
