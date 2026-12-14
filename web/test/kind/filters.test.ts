import { deepStrictEqual } from "node:assert/strict";
import { test } from "node:test";
import { ctx, fixture, part, render } from "../kit.ts";

const rows = (e) => e.children.filter((x) => x.classList.contains("fd"));
const later = () => new Promise((r) => setImmediate(r));
const fire = (e, type, ev = {}) => e.listeners.filter(([t]) => t === type).forEach(([, f]) => f({ target: e, preventDefault() {}, stopPropagation() {}, ...ev }));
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

test("a date range opens one calendar of two months, sends the first and last day clicked as one ISO interval, and half a range sends nothing", async () => {
  const off = { type: "date", name: "off", label: "Days off", range: true, value: "2026-12-24/2026-12-26", min: "2026-01-01" };
  const { r, sent } = live([off]);
  const face = r[0].querySelector(".dtt");
  deepStrictEqual([face.getAttribute("aria-haspopup"), face.getAttribute("aria-expanded"), part(r[0], "dtv").textContent], ["dialog", "false", "24 Dec 2026 – 26 Dec 2026"]);
  fire(face, "click");
  const pop = part(r[0], "dtm");
  deepStrictEqual([pop.hidden, pop.getAttribute("role"), face.getAttribute("aria-expanded")], [false, "dialog", "true"]);
  deepStrictEqual(pop.querySelectorAll(".dth").map((h) => h.children[1].textContent), ["Dec 2026", "Jan 2027"]);
  const days = () => pop.querySelectorAll(".dd");
  const dayOf = (name) => days().find((d) => d.getAttribute("aria-label") === name);
  deepStrictEqual(days().filter((d) => d.classList.contains("cap")).map((d) => d.textContent), ["24", "26"]);
  deepStrictEqual(days().filter((d) => d.classList.contains("in")).map((d) => d.textContent), ["25"]);
  deepStrictEqual(pop.querySelector(".dtd").children.slice(0, 3).map((c) => c.tagName), ["SPAN", "SPAN", "BUTTON"], "1 Dec 2026 is a Tuesday: Sunday first");
  fire(dayOf("20 Dec 2026"), "click");
  await later();
  deepStrictEqual(sent, [], "the first click holds the start");
  fire(dayOf("2 Jan 2027"), "click");
  await later();
  deepStrictEqual([sent, pop.hidden, part(r[0], "dtv").textContent], [[{ off: "2026-12-20/2027-01-02" }], true, "20 Dec 2026 – 2 Jan 2027"]);
  const th = live([{ ...off, value: undefined }], { lang: "th", today: "2026-12-14" });
  fire(th.r[0].querySelector(".dtt"), "click");
  const tp = part(th.r[0], "dtm");
  deepStrictEqual([part(th.r[0], "dtv").textContent, tp.querySelector(".dtw").textContent, tp.querySelector(".dd.now").textContent], ["เลือกวัน", "อาจอพพฤศส", "14"]);
  fire(tp.querySelectorAll(".dd").find((d) => d.textContent === "3"), "click");
  await later();
  deepStrictEqual(th.sent, [], "half a range sends nothing");
});

test("a range's presets resolve against the screen's today, held inside min and max, mark the one the value matches and send at a click", async () => {
  const runs = { type: "date", name: "runs", label: "Run history", range: true, value: "2026-12-08/2026-12-14", max: "2026-12-10", presets: ["today", "last-7-days", "this-month", "last-month", { label: "Q4 sprint", value: "2026-10-01/2026-12-31" }, "yesterday"] };
  const { r, sent } = live([{ ...runs, max: undefined }], { today: "2026-12-14" });
  deepStrictEqual(part(r[0], "dtg").textContent, "Last 7 days", "the trigger tags the preset its value matches");
  fire(r[0].querySelector(".dtt"), "click");
  const rail = () => part(r[0], "dtps").children.map((b) => [b.textContent, b.disabled, b.getAttribute("aria-pressed")]);
  deepStrictEqual(rail(), [["Today", false, "false"], ["Last 7 days", false, "true"], ["This month", false, "false"], ["Last month", false, "false"], ["Q4 sprint", false, "false"], ["Yesterday", false, "false"]]);
  fire(part(r[0], "dtps").children[3], "click");
  await later();
  deepStrictEqual(sent, [{ runs: "2026-11-01/2026-11-30" }]);
  const capped = live([runs], { today: "2026-12-14" });
  fire(capped.r[0].querySelector(".dtt"), "click");
  const buttons = part(capped.r[0], "dtps").children;
  deepStrictEqual(buttons.map((b) => b.disabled), [true, false, false, false, false, true], "today and yesterday are past max; the spans clamp to it");
  fire(buttons[1], "click");
  await later();
  deepStrictEqual(capped.sent, [{ runs: "2026-12-08/2026-12-10" }]);
  const none = live([runs]);
  fire(none.r[0].querySelector(".dtt"), "click");
  deepStrictEqual(part(none.r[0], "dtps").children.map((b) => b.disabled), [true, true, true, true, false, true], "no today: only the app's own interval picks");
});
