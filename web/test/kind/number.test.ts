import { deepStrictEqual } from "node:assert/strict";
import { test } from "node:test";
import { ctx, part, render } from "../kit.ts";

const later = () => new Promise((r) => setImmediate(r));
const fire = (e, type, ev = {}) => e.listeners.filter(([t]) => t === type).forEach(([, f]) => f({ target: e, preventDefault() {}, stopPropagation() {}, ...ev }));
const live = (field, locale = {}) => {
  const sent = [];
  const e = render({ type: "config", id: "f", action: "set", fields: [field] }, ctx({ locale, act: async (a) => (sent.push(a.values), true) }));
  const row = e.children.find((x) => x.classList.contains("fd"));
  return { row, sent, i: row.querySelector("input"), dec: row.querySelector(".nb"), inc: row.querySelectorAll(".nb")[1] };
};
const runs = { type: "number", name: "runs", label: "Concurrent runs", value: 15, min: 1, max: 16, step: 1, suffix: "runs" };

test("a number field draws − input + in one frame, names its buttons, and greys the + out at max", async () => {
  const { row, i, dec, inc, sent } = live(runs);
  deepStrictEqual([row.className, i.getAttribute("role"), i.value, i.inputMode, i.getAttribute("aria-valuemax"), i.getAttribute("aria-valuenow"), part(row, "nx").textContent], ["fd nm", "spinbutton", "15", "decimal", "16", "15", "runs"]);
  deepStrictEqual([dec.getAttribute("aria-label"), inc.getAttribute("aria-label"), dec.disabled, inc.disabled], ["Decrease Concurrent runs", "Increase Concurrent runs", false, false]);
  fire(inc, "click");
  await later();
  deepStrictEqual([i.value, inc.disabled, sent], ["16", true, [{ runs: 16 }]]);
  const th = live(runs, { lang: "th" });
  deepStrictEqual(th.dec.getAttribute("aria-label"), "ลด Concurrent runs");
});

test("arrow keys step it, Shift ten strides, Home and End jump to the bounds, and blur clamps and rounds what was typed", async () => {
  const cost = { type: "number", name: "cost", label: "Cost", value: 12.5, min: 0, max: 100, step: 0.25, precision: 2, prefix: "$" };
  const { i, sent } = live(cost);
  deepStrictEqual(i.value, "12.50");
  fire(i, "keydown", { key: "ArrowUp" });
  fire(i, "keydown", { key: "ArrowDown", shiftKey: true });
  fire(i, "keydown", { key: "End" });
  await later();
  deepStrictEqual(sent, [{ cost: 12.75 }, { cost: 10.25 }, { cost: 100 }]);
  i.value = "-";
  fire(i, "input");
  deepStrictEqual(i.value, "-", "typing is never cut off mid-keystroke");
  fire(i, "blur");
  i.value = "3.14159";
  fire(i, "blur");
  i.value = "250";
  fire(i, "blur");
  await later();
  deepStrictEqual([i.value, sent.slice(3)], ["100.00", [{ cost: 3.14 }, { cost: 100 }]], "garbage reverts to the last good number; a number clamps and rounds to its places");
});

test("read_only stays readable but still, disabled greys it all out, and required marks the input", async () => {
  const ro = live({ ...runs, read_only: true, required: true });
  deepStrictEqual([ro.i.readOnly, ro.i.disabled, ro.i.getAttribute("aria-readonly"), ro.i.required, ro.i.getAttribute("aria-required"), ro.dec.disabled, ro.inc.disabled], [true, false, "true", true, "true", true, true]);
  fire(ro.i, "keydown", { key: "ArrowUp" });
  await later();
  deepStrictEqual(ro.sent, []);
  const off = live({ ...runs, disabled: true });
  deepStrictEqual([off.i.disabled, off.dec.disabled, off.inc.disabled, off.row.querySelector(".num").classList.contains("off")], [true, true, true, true]);
});
