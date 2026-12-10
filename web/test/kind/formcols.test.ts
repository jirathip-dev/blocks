import { deepStrictEqual, ok } from "node:assert/strict";
import { test } from "node:test";
import { fixture, open } from "./webkit.ts";

const desk = open({ width: 1440, height: 900 });
const phone = open({ width: 390, height: 844 });
const crew = fixture("form-crew");

const draw = (page, block) =>
  page.evaluate((block) => {
    const B = window.B;
    const sent = [];
    const ctx = { screen: "s", act: async (a) => (sent.push(a), true), tap: () => {}, open: new Set(), theme: B.plain, store: { get: () => null, put: () => {} } };
    document.getElementById("root").replaceChildren(B.render({ type: "screen", id: "s", blocks: [block] }, ctx));
    const form = document.querySelector(".b-form");
    const rows = [...form.querySelectorAll(":scope > .fd")].map((f) => {
      const [label, input] = [f.querySelector(".fk").getBoundingClientRect(), f.querySelector("input").getBoundingClientRect()];
      return { top: Math.round(input.top), left: Math.round(input.left), right: Math.round(input.right), above: label.bottom <= input.top && Math.abs(label.left - input.left) < 1 };
    });
    for (const [i, v] of ["12", "2", "1", "3"].entries()) {
      const input = form.querySelectorAll("input")[i];
      input.value = v;
      input.dispatchEvent(new Event("input", { bubbles: true }));
    }
    form.querySelector("[data-submit]")?.click();
    return { rows, inside: form.getBoundingClientRect().right, sent };
  }, block);

const lines = (rows) => new Set(rows.map((r) => r.top)).size;

test("a form with columns 4 draws its four fields on one line at desktop width, each label above its value, and its submit sends them all", async () => {
  const r = await draw(desk.page, crew);
  deepStrictEqual(lines(r.rows), 1, JSON.stringify(r.rows));
  ok(r.rows.every((x, i) => i === 0 || x.left > r.rows[i - 1].right), JSON.stringify(r.rows));
  ok(r.rows.every((x) => x.above), "each label above its value");
  deepStrictEqual(r.sent[0], { action: "set-crew", block: "crew", values: { total: "12", sun: "2", days: "1", hours: "3" } });
});

test("at phone width the four fields wrap to two lines of two, each kept inside the form", async () => {
  const r = await draw(phone.page, crew);
  deepStrictEqual(lines(r.rows), 2, JSON.stringify(r.rows));
  deepStrictEqual([r.rows[0].top === r.rows[1].top, r.rows[2].top === r.rows[3].top], [true, true]);
  ok(r.rows.every((x) => x.right <= r.inside && x.above), JSON.stringify(r.rows));
});

test("a form without columns or a submit keeps one field to a line", async () => {
  const { columns: _, submit: __, ...plain } = crew;
  const r = await draw(desk.page, plain);
  deepStrictEqual(lines(r.rows), 4, JSON.stringify(r.rows));
});
