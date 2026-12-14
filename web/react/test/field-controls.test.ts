import { deepStrictEqual, ok } from "node:assert/strict";
import { after, before, test } from "node:test";
import { webkit } from "playwright";
import { drawn } from "./pair.ts";

const leaf = (v) => ({ value: v, label: v });
const runs = { type: "number", name: "runs", label: "Concurrent runs", value: 15, min: 1, max: 16, suffix: "runs" };
const target = { type: "cascader", name: "target", label: "Target branch", options: [{ value: "prod", label: "prod", children: [{ value: "blocks", label: "blocks", children: [leaf("main"), leaf("staging")] }] }, { value: "lab", label: "lab", children: [leaf("shed")] }] };
const window_ = { type: "date", name: "window", label: "Run window", range: true, value: "2026-12-08/2026-12-14", presets: ["last-7-days", { label: "Q4 sprint", value: "2026-10-01/2026-12-31" }] };
const form = { type: "form", id: "limits", submit: { action: "save", label: "Save" }, fields: [runs, target, window_] };
let browser;
before(async () => (browser = await webkit.launch()));
after(() => browser.close());

const inside = async (p, sel, width) => {
  const b = await p.locator(sel).first().boundingBox();
  ok(b && b.x >= 0 && b.x + b.width <= width + 1, `${sel} fits ${width}: ${JSON.stringify(b)}`);
  return b;
};

for (const r of ["html", "react"] as const) {
  for (const width of [390, 1440]) {
    test(`${r} at ${width}: a stepper, a cascader and a range calendar each fit, open the right way for the width, and send what was picked`, async () => {
      const p = await drawn(browser, r, form, { width, height: 900 });
      const box = p.locator(".nw input");
      const plus = p.locator(".num .nb").nth(1);
      await plus.click();
      deepStrictEqual([await box.inputValue(), await plus.isDisabled()], ["16", true]);
      const cap = await inside(p, ".num .nb", width);
      ok(width > 600 || cap.height >= 44, "a phone's stepper caps are 44 px tall");
      await box.fill("0");
      await box.press("Tab");
      deepStrictEqual(await box.inputValue(), "1", "blur clamps to min");

      await p.locator(".cst").click();
      const shown = await p.locator(".csl").evaluateAll((ls) => ls.map((l) => getComputedStyle(l).display !== "none"));
      await p.locator(".cso", { hasText: "prod" }).click();
      await p.locator(".cso", { hasText: "blocks" }).click();
      const after = await p.locator(".csl").evaluateAll((ls) => ls.filter((l) => getComputedStyle(l).display !== "none").length);
      deepStrictEqual([shown, after], [[true], width > 600 ? 3 : 1], "wide shows a column a level, a phone only the deepest");
      deepStrictEqual(await p.locator(".csb").isVisible(), width < 640, "a phone's drill-down has a back button");
      await inside(p, ".csm", width);
      await p.locator(".cso", { hasText: "staging" }).click();
      deepStrictEqual([await p.locator(".csm").isHidden(), (await p.locator(".csp").textContent()) ?? ""], [true, "prod / blocks / staging"]);

      await p.locator(".dtt").click();
      deepStrictEqual(await p.locator(".dtp").evaluateAll((bs) => bs.map((b) => b.disabled)), [true, false], "no today on the screen: a built-in preset cannot resolve");
      const months = await p.locator(".dtmo").evaluateAll((ms) => ms.filter((m) => getComputedStyle(m).display !== "none").length);
      const rail = await p.locator(".dtps").evaluate((e) => getComputedStyle(e).flexDirection);
      deepStrictEqual([months, rail], width > 600 ? [2, "column"] : [1, "row"], "wide: a preset rail beside two months; a phone: chips over one");
      await inside(p, ".dtm", width);
      await p.locator(".dtp", { hasText: "Q4 sprint" }).click();
      deepStrictEqual([await p.locator(".dtt .dtv").textContent(), await p.locator(".dtt .dtg").textContent(), await p.locator(".dtm").isHidden()], ["1 Oct 2026 – 31 Dec 2026", "Q4 sprint", true], "a preset sends at once and the trigger tags it");

      await p.locator("button", { hasText: "Save" }).click();
      await p.waitForFunction(() => window.sent.length === 1);
      deepStrictEqual(await p.evaluate(() => window.sent.map((a) => a.values)), [{ runs: 1, target: ["prod", "blocks", "staging"], window: "2026-10-01/2026-12-31" }]);
      await p.close();
    });
  }
}
