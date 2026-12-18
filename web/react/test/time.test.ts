import { deepStrictEqual, ok } from "node:assert/strict";
import { after, before, test } from "node:test";
import { webkit } from "playwright";
import { drawn } from "./pair.ts";

const start = { type: "time", name: "start", label: "Start time", value: "08:00", min: "06:00", max: "22:00", step: 15 };
const form = { type: "form", id: "shift", submit: { action: "save", label: "Save" }, fields: [start] };
let browser;
before(async () => (browser = await webkit.launch()));
after(() => browser.close());

for (const r of ["html", "react"] as const) {
  for (const width of [390, 1440]) {
    test(`${r} at ${width}: a time field is the native time input over 24-hour HH:MM, and sends the HH:MM picked`, async () => {
      const p = await drawn(browser, r, form, { width, height: 800 });
      const input = p.locator('.fd.time-field input[name="start"]');
      deepStrictEqual(await p.locator(".fd.time-field").evaluate((row) => {
        const style = getComputedStyle(row);
        return [style.containerType, style.borderTopWidth, style.borderRadius];
      }), ["normal", "0px", "0px"]);
      deepStrictEqual(await input.evaluate((i) => [i.type, i.min, i.max, i.step, i.value]), ["time", "06:00", "22:00", "900", "08:00"]);
      deepStrictEqual(await p.locator(".fd.time-field .dtv").textContent(), "08:00");
      const [face, over] = await Promise.all([p.locator(".fd.time-field .dtv").boundingBox(), input.boundingBox()]);
      ok(face && over && Math.abs(face.x - over.x) < 1 && Math.abs(face.width - over.width) < 1 && Math.abs(face.height - over.height) < 1, "the native input covers the drawn time, so a tap opens the platform's picker");
      ok(face && face.x + face.width <= width, `the field fits ${width}`);
      await input.fill("19:30");
      deepStrictEqual(await p.locator(".fd.time-field .dtv").textContent(), "19:30");
      await p.locator("button", { hasText: "Save" }).click();
      await p.waitForFunction(() => window.sent.length === 1);
      deepStrictEqual(await p.evaluate(() => window.sent.map((a) => a.values)), [{ start: "19:30" }]);
      await p.close();
    });
  }
}
