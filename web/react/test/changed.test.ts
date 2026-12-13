import { deepStrictEqual, ok } from "node:assert/strict";
import { after, before, test } from "node:test";
import { type Page, webkit } from "playwright";
import { defaultPair } from "../../src/gen/schemes.ts";
import { css as look } from "../../src/theme.ts";
import { drawn } from "./pair.ts";

const themeCss = look(defaultPair.light);
const rowChanged = { type: "row", id: "doc", title: "Safety briefing", subtitle: "Overridden", changed: true };
const rowPlain = { type: "row", id: "plain", title: "Safety briefing" };

const formBlock = {
  type: "form",
  id: "calc",
  fields: [
    { type: "text", name: "drift", label: "Drift", keyboard: "number", value: "0.008", default: { value: "0.005", label: "company 0.005 %" } },
    { type: "picker", name: "mode", label: "Mode", options: ["Auto", "Manual"], value: "Manual", default: "Auto" },
    { type: "slider", name: "margin", label: "Margin", min: 0, max: 100, unit: "%", value: 30, default: 15 },
    { type: "toggle", name: "safety", label: "Safety briefing", as: "check", value: true, changed: true },
    { type: "toggle", name: "shutoff", label: "Auto shutoff", value: false, default: { value: true, label: "company on" } },
    { type: "text", name: "steady", label: "Steady", value: "0.005", default: "0.005" },
  ],
};

const edgeFormBlock = {
  type: "form",
  id: "edge",
  fields: [
    { type: "text", name: "price", label: "Price", currency: "USD", value: 1200, default: 1200 },
    { type: "picker", name: "unit", label: "Unit", options: ["kg", "lb"], value: "kg", default: "kg", clear: true },
    { type: "picker", name: "site", label: "Site", options: ["Alpha", "Beta"], search: true, value: "Beta", default: "Alpha" },
  ],
};

const expectedInitial = {
  drift: { chg: true, noteCls: "fn def", note: "company 0.005 %", noteVisible: true, desc: "company 0.005 %", dotRole: null, dotLabel: null },
  mode: { chg: true, noteCls: "fn def", note: "default Auto", noteVisible: true, desc: "default Auto", dotRole: null, dotLabel: null },
  margin: { chg: true, noteCls: "fn def", note: "default 15\u00a0%", noteVisible: true, desc: "default 15\u00a0%", dotRole: null, dotLabel: null },
  safety: { chg: true, noteCls: "fn", note: "", noteVisible: false, desc: "changed", dotRole: "img", dotLabel: "changed" },
  shutoff: { chg: true, noteCls: "fn def", note: "company on", noteVisible: true, desc: "company on", dotRole: "img", dotLabel: "changed" },
  steady: { chg: false, noteCls: "fn", note: "", noteVisible: false, desc: null, dotRole: null, dotLabel: null },
};

function readFormState(p: Page) {
  return p.evaluate(() => {
    const rgb = (token: string) => {
      const probe = document.createElement("span");
      probe.style.color = `var(${token})`;
      document.body.append(probe);
      const c = getComputedStyle(probe).color;
      probe.remove();
      return c;
    };
    const by = (name: string) => {
      const ctrl = document.querySelector<HTMLElement>(`[name="${name}"]`);
      const fd = ctrl?.closest<HTMLElement>(".fd");
      const fn = fd?.querySelector<HTMLElement>(".fn");
      const dot = fd?.querySelector<HTMLElement>(".fk .b-changed");
      return {
        chg: fd?.classList.contains("chg") ?? false,
        noteCls: fn?.className ?? "",
        note: fn?.textContent ?? "",
        noteVisible: fn ? getComputedStyle(fn).display !== "none" : false,
        desc: ctrl?.getAttribute("aria-description") ?? null,
        dotRole: dot?.getAttribute("role") ?? null,
        dotLabel: dot?.getAttribute("aria-label") ?? null,
      };
    };
    const driftInput = document.querySelector<HTMLInputElement>('[name="drift"]');
    const steadyInput = document.querySelector<HTMLInputElement>('[name="steady"]');
    return {
      drift: by("drift"),
      mode: by("mode"),
      margin: by("margin"),
      safety: by("safety"),
      shutoff: by("shutoff"),
      steady: by("steady"),
      driftBorderIsWarn: driftInput ? getComputedStyle(driftInput).borderTopColor === rgb("--a") : false,
      driftColorIsWarn: driftInput ? getComputedStyle(driftInput).color === rgb("--fk-a") : false,
      driftBorderDiffers: driftInput && steadyInput ? getComputedStyle(driftInput).borderTopColor !== getComputedStyle(steadyInput).borderTopColor : false,
      driftColorDiffers: driftInput && steadyInput ? getComputedStyle(driftInput).color !== getComputedStyle(steadyInput).color : false,
    };
  });
}

function readEdgeState(p: Page) {
  return p.evaluate(() => {
    const by = (sel: string) => {
      const ctrl = document.querySelector<HTMLElement>(sel);
      const fd = ctrl?.closest<HTMLElement>(".fd");
      return {
        chg: fd?.classList.contains("chg") ?? false,
        note: fd?.querySelector<HTMLElement>(".fn")?.textContent ?? "",
        desc: ctrl?.getAttribute("aria-description") ?? null,
      };
    };
    return { price: by('[name="price"]'), unit: by('[name="unit"]'), site: by('[name="site:q"]') };
  });
}

let browser: Awaited<ReturnType<typeof webkit.launch>>;
before(async () => (browser = await webkit.launch()));
after(() => browser.close());

for (const r of ["html", "react"] as const) {
  test(`${r}: row.changed draws a visible accent dot after the title with accessible name "changed"`, async () => {
    const p = await drawn(browser, r, rowChanged);
    await p.addStyleTag({ content: themeCss });
    const seen = await p.evaluate(() => {
      const dot = document.querySelector(".b-row__title .b-changed");
      const box = dot?.getBoundingClientRect();
      const lead = getComputedStyle(document.documentElement).getPropertyValue("--l").trim();
      const probe = document.createElement("span");
      probe.style.background = lead;
      document.body.append(probe);
      const want = getComputedStyle(probe).backgroundColor;
      probe.remove();
      const got = dot ? getComputedStyle(dot).backgroundColor : "";
      return {
        role: dot?.getAttribute("role"),
        label: dot?.getAttribute("aria-label"),
        size: box ? box.width > 0 && box.height > 0 && Math.abs(box.width - box.height) < 0.5 : false,
        nonEmpty: lead.length > 0 && got !== "rgba(0, 0, 0, 0)",
        colorMatch: got === want,
      };
    });
    deepStrictEqual(seen, { role: "img", label: "changed", size: true, nonEmpty: true, colorMatch: true });
    await p.close();

    const p2 = await drawn(browser, r, rowPlain);
    await p2.addStyleTag({ content: themeCss });
    deepStrictEqual(await p2.evaluate(() => !!document.querySelector(".b-changed")), false);
    await p2.close();
  });

  test(`${r}: changed value fields draw warn styling, default note, aria-description, toggle dot, and clear live when returned to default`, async () => {
    const p = await drawn(browser, r, formBlock);
    await p.addStyleTag({ content: themeCss });
    const beforeEdit = await readFormState(p);
    deepStrictEqual(beforeEdit.drift, expectedInitial.drift);
    deepStrictEqual(beforeEdit.mode, expectedInitial.mode);
    deepStrictEqual(beforeEdit.margin, expectedInitial.margin);
    deepStrictEqual(beforeEdit.safety, expectedInitial.safety);
    deepStrictEqual(beforeEdit.shutoff, expectedInitial.shutoff);
    deepStrictEqual(beforeEdit.steady, expectedInitial.steady);
    ok(beforeEdit.driftBorderIsWarn && beforeEdit.driftColorIsWarn, "changed field uses --a border and --fk-a text");
    ok(beforeEdit.driftBorderDiffers && beforeEdit.driftColorDiffers, "changed field border and text differ from unchanged field");

    await p.locator('[name="drift"]').fill("0.005");
    await p.locator('[name="mode"]').selectOption("Auto");
    await p.locator('[name="shutoff"]').click();
    const afterEdit = await readFormState(p);
    deepStrictEqual(afterEdit.drift.chg, false);
    deepStrictEqual(afterEdit.drift.note, "");
    deepStrictEqual(afterEdit.drift.desc, null);
    deepStrictEqual(afterEdit.driftBorderDiffers, false);
    deepStrictEqual(afterEdit.driftColorDiffers, false);
    deepStrictEqual(afterEdit.mode.chg, false);
    deepStrictEqual(afterEdit.shutoff.chg, false);
    deepStrictEqual(afterEdit.shutoff.dotLabel, null);
    deepStrictEqual(afterEdit.shutoff.note, "");
    await p.close();
  });

  test(`${r}: clearing currency/picker and picking in searchable picker update changed state and aria-description live`, async () => {
    const p = await drawn(browser, r, edgeFormBlock);
    await p.addStyleTag({ content: themeCss });
    const init = await readEdgeState(p);
    deepStrictEqual(init.price, { chg: false, note: "", desc: null });
    deepStrictEqual(init.unit, { chg: false, note: "", desc: null });
    deepStrictEqual(init.site, { chg: true, note: "default Alpha", desc: "default Alpha" });

    await p.locator('[name="price"]').fill("");
    await p.locator('.pk button.fx').click();
    await p.locator('[name="site:q"]').focus();
    await p.locator('[role="option"]', { hasText: "Alpha" }).click();
    const afterEdit = await readEdgeState(p);
    deepStrictEqual(afterEdit.price, { chg: true, note: "default USD 1,200", desc: "default USD 1,200" });
    deepStrictEqual(afterEdit.unit, { chg: true, note: "default kg", desc: "default kg" });
    deepStrictEqual(afterEdit.site, { chg: false, note: "", desc: null });
    await p.close();
  });
}
