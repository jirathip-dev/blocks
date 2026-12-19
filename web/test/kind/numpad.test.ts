import { deepStrictEqual, strictEqual } from "node:assert/strict";
import { test } from "node:test";
import { fixture, open } from "./webkit.ts";

const phone = open({ width: 390, height: 844 });
const readings = fixture("form-readings");

const draw = (block) =>
  phone.page.evaluate((block) => {
    const B = window.B;
    window.sent = [];
    const ctx = { screen: "s", act: async (a) => (window.sent.push(a), true), tap: () => {}, open: new Set(), theme: B.plain, store: { get: () => null, put: () => {} } };
    document.getElementById("root").replaceChildren(B.render({ type: "screen", id: "s", blocks: [block] }, ctx));
  }, block);

const tap = (...names) =>
  names.reduce((p, n) => p.then(() => phone.page.getByRole("group", { name: "Number pad" }).getByRole("button", { name: n, exact: true }).click()), Promise.resolve());

const state = () =>
  phone.page.evaluate(() => ({
    values: [...document.querySelectorAll(".b-form input")].map((i) => i.value),
    modes: [...document.querySelectorAll(".b-form input")].map((i) => i.inputMode),
    focused: document.activeElement?.getAttribute("name") ?? null,
    undo: document.querySelector(".numpad .undo")?.hasAttribute("disabled"),
    next: document.querySelector(".numpad .next")?.hasAttribute("disabled"),
  }));

test("the pad types into the first empty reading with the phone keyboard kept down, and Next moves to the next empty one", async () => {
  await draw(readings);
  const s0 = await state();
  deepStrictEqual(s0.modes, ["none", "none", "none"]);
  deepStrictEqual([s0.undo, s0.next], [true, false]);
  await tap("Decimal point", "5");
  await tap("Minus");
  deepStrictEqual((await state()).values, ["-0.42", "-0.5", ""]);
  await tap("Next", "1", "2");
  const s = await state();
  deepStrictEqual(s.values, ["-0.42", "-0.5", "12"]);
  strictEqual(s.focused, "r3");
  strictEqual(s.next, true);
});

test("Undo puts back the value before each pad edit, newest first, in the field it was made", async () => {
  await draw(readings);
  await tap("7", "Next", "Decimal point", "3");
  deepStrictEqual((await state()).values, ["-0.42", "7", "0.3"]);
  await tap("Undo", "Undo");
  deepStrictEqual((await state()).values, ["-0.42", "7", ""]);
  await tap("Undo");
  const s = await state();
  deepStrictEqual(s.values, ["-0.42", "", ""]);
  deepStrictEqual([s.focused, s.undo], ["r2", true]);
});

test("the submit sends what the pad typed", async () => {
  await draw(readings);
  await tap("1", "Next", "Minus", "2");
  await phone.page.getByRole("button", { name: "Save readings" }).click();
  deepStrictEqual(await phone.page.evaluate(() => window.sent), [{ action: "save-readings", block: "readings", values: { r1: "-0.42", r2: "1", r3: "-2" } }]);
});

test("a form without numpad draws no pad and keeps the decimal keyboard", async () => {
  const { numpad: _, ...plain } = readings;
  await draw(plain);
  const s = await phone.page.evaluate(() => ({ pads: document.querySelectorAll(".numpad").length, mode: document.querySelector(".b-form input")?.inputMode }));
  deepStrictEqual(s, { pads: 0, mode: "decimal" });
});
