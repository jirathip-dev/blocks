import { deepStrictEqual, ok } from "node:assert/strict";
import { after, before, test } from "node:test";
import { webkit } from "playwright";
import { drawn } from "./pair.ts";

const visit = { type: "date", name: "visit", label: "Inspected on", value: "2026-12-09", min: "2026-01-01", max: "2026-12-31" };
const form = { type: "form", id: "site", submit: { action: "save", label: "Save" }, fields: [visit] };
let browser;
before(async () => (browser = await webkit.launch()));
after(() => browser.close());

for (const r of ["html", "react"] as const) {
  for (const width of [390, 1440]) {
    test(`${r} at ${width}: a date field is the native date input over its day in the date style, and sends the ISO day picked`, async () => {
      const p = await drawn(browser, r, form, { width, height: 800 });
      const input = p.locator('.fd.dt input[name="visit"]');
      deepStrictEqual(await input.evaluate((i) => [i.type, i.min, i.max, i.value]), ["date", "2026-01-01", "2026-12-31", "2026-12-09"]);
      deepStrictEqual(await p.locator(".fd.dt .dtv").textContent(), "9 Dec 2026");
      const [face, over] = await Promise.all([p.locator(".fd.dt .dtv").boundingBox(), input.boundingBox()]);
      ok(face && over && Math.abs(face.x - over.x) < 1 && Math.abs(face.width - over.width) < 1 && Math.abs(face.height - over.height) < 1, "the native input covers the drawn day, so a tap opens the platform's picker");
      ok(face && face.x + face.width <= width, `the field fits ${width}`);
      await input.fill("2026-06-01");
      deepStrictEqual(await p.locator(".fd.dt .dtv").textContent(), "1 Jun 2026");
      await p.locator("button", { hasText: "Save" }).click();
      await p.waitForFunction(() => window.sent.length === 1);
      deepStrictEqual(await p.evaluate(() => window.sent.map((a) => a.values)), [{ visit: "2026-06-01" }]);
      await p.close();
    });
  }
}
