import { deepStrictEqual, ok } from "node:assert/strict";
import { test } from "node:test";
import { fixture, open } from "./webkit.ts";

const desk = open({ width: 1440, height: 900 });
const phone = open({ width: 390, height: 844 });
const filters = fixture("form-filters");

const draw = (page, block) =>
  page.evaluate((block) => {
    const B = window.B;
    const ctx = { screen: "s", act: async () => true, tap: () => {}, open: new Set(), theme: B.plain, store: { get: () => null, put: () => {} } };
    document.getElementById("root").replaceChildren(B.render({ type: "screen", id: "s", blocks: [block] }, ctx));
    const form = document.querySelector(".b-form");
    const box = (e) => e.getBoundingClientRect();
    const rows = [...form.querySelectorAll(":scope > .fd")].map((f) => {
      const [label, control] = [box(f.querySelector(".fk")), box(f.querySelector("select, .sgt, input[role=switch]"))];
      const line = getComputedStyle(f).borderInlineStartWidth;
      return { top: Math.round(box(f).top), left: Math.round(box(f).left), right: Math.round(box(f).right), before: label.right <= control.left && label.bottom > control.top && label.top < control.bottom, line };
    });
    return { rows, inside: Math.round(box(form).right) };
  }, block);

const lines = (rows) => 1 + rows.filter((r, i) => i > 0 && r.left < rows[i - 1].left).length;

test("an inline form at desktop width draws its five filters on one row, each label before its control, a divider before Sales", async () => {
  const r = await draw(desk.page, filters);
  deepStrictEqual(lines(r.rows), 1, JSON.stringify(r.rows));
  ok(r.rows.every((x) => x.before), JSON.stringify(r.rows));
  deepStrictEqual(r.rows.map((x) => x.line !== "0px"), [false, true, false, false, false]);
});

test("at phone width the inline form wraps onto more rows, every filter kept inside the form with its label before it", async () => {
  const r = await draw(phone.page, filters);
  ok(lines(r.rows) > 1, JSON.stringify(r.rows));
  ok(r.rows.every((x) => x.right <= r.inside && x.before), JSON.stringify(r.rows));
});
