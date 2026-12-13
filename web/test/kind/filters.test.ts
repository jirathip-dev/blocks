import { deepStrictEqual } from "node:assert/strict";
import { test } from "node:test";
import { ctx, fixture, part, render } from "../kit.ts";

const rows = (e) => e.children.filter((x) => x.classList.contains("fd"));
const later = () => new Promise((r) => setImmediate(r));
const live = (fields, locale = {}) => {
  const sent = [];
  const e = render({ type: "config", id: "f", action: "set", fields }, ctx({ locale, act: async (a) => (sent.push(a.values), true) }));
  return { e, r: rows(e), sent };
};

test("an inline form draws its fields in one row, a divider before a field that asks, and a picker's ✕ sends it empty", async () => {
  const sent = [];
  const e = render(fixture("form-filters"), ctx({ act: async (a) => (sent.push(a.values), true) }));
  const r = rows(e);
  deepStrictEqual(e.className, "form as-surface inline b b-form");
  deepStrictEqual(r.map((x) => [x.querySelector(".fk").textContent, x.classList.contains("dv")]), [["Sort", false], ["Sales", true], ["Zone", false], ["Type", false], ["RFQ pending", false]]);
  const s = r[1].querySelector("select");
  deepStrictEqual([s.name, s.children.map((o) => [o.value, o.selected])], ["sales", [["", true], ["Ann", false], ["Ben", false], ["Chai", false]]]);
  s.value = "Ann";
  s.onchange();
  const x = part(r[1], "fx");
  deepStrictEqual([x.tagName, x.getAttribute("aria-label")], ["BUTTON", "clear"]);
  x.onclick();
  await later();
  deepStrictEqual([s.value, sent], ["", [{ sales: "Ann" }, { sales: "" }]]);
});

test("a colour field draws a swatch radio for each palette hue in its series colour, and sends the hue's name", async () => {
  const { r, sent } = live([{ type: "colour", name: "group", label: "Group colour", value: "teal", palette: ["blue", "teal", "rose", "nope"] }]);
  const radios = r[0].querySelectorAll("input");
  deepStrictEqual([r[0].tagName, r[0].className, part(r[0], "sw").getAttribute("role"), part(r[0], "sw").getAttribute("aria-label")], ["DIV", "fd co", "radiogroup", "Group colour"]);
  deepStrictEqual(radios.map((i) => [i.type, i.name, i.value, i.getAttribute("aria-label"), i.checked, i.parentNode.style.getPropertyValue("--sw")]), [
    ["radio", "group", "blue", "blue", false, "var(--cat-0)"],
    ["radio", "group", "teal", "teal", true, "var(--cat-1)"],
    ["radio", "group", "rose", "rose", false, "var(--cat-7)"],
  ]);
  deepStrictEqual(live([{ type: "colour", name: "any" }]).r[0].querySelectorAll("input").length, 12, "no palette: all twelve series hues");
  [radios[1].checked, radios[2].checked] = [false, true];
  radios[2].onchange();
  await later();
  deepStrictEqual(sent, [{ group: "rose" }]);
});

test("a date range draws a first and a last day over two native pickers and sends them as one ISO interval once both are set", async () => {
  const off = { type: "date", name: "off", label: "Days off", range: true, value: "2026-12-24/2026-12-26", min: "2026-01-01" };
  const { r, sent } = live([off]);
  const [a, b] = r[0].querySelectorAll("input");
  deepStrictEqual([a.type, a.name, a.min, a.value, b.type, b.value, b.getAttribute("aria-label")], ["date", "off", "2026-01-01", "2026-12-24", "date", "2026-12-26", "to"]);
  deepStrictEqual(r[0].querySelectorAll(".dtv").map((v) => v.textContent), ["24 Dec 2026", "26 Dec 2026"]);
  a.value = "2026-12-20";
  a.onchange();
  await later();
  deepStrictEqual(sent, [{ off: "2026-12-20/2026-12-26" }]);
  const th = live([{ ...off, value: undefined }], { lang: "th" });
  const [c, d] = th.r[0].querySelectorAll("input");
  deepStrictEqual([d.getAttribute("aria-label"), th.r[0].querySelectorAll(".dtv").map((v) => v.textContent)], ["ถึง", ["เลือกวัน", "เลือกวัน"]]);
  c.value = "2026-12-20";
  c.onchange();
  await later();
  deepStrictEqual(th.sent, [], "half a range sends nothing");
});
