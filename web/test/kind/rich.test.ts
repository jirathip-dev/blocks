import { deepStrictEqual, ok, strictEqual } from "node:assert/strict";
import { mock, test } from "node:test";
import { listed, marked, plain } from "../../src/core/field/rich.ts";
import { rich } from "../../src/render/text.ts";
import { all, ctx, part, render } from "../kit.ts";

const later = () => new Promise((r) => setImmediate(r));
const live = (field, screen) => {
  const sent = [];
  const e = render({ type: "config", id: "f", action: "set", fields: [field] }, ctx({ screen, act: async (a) => (sent.push(a.values), true) }));
  return { e, sent, row: all(e).find((x) => x.classList.contains("fd")), t: all(e).find((x) => x.tagName === "TEXTAREA") };
};
const notes = { type: "text", name: "notes", label: "Scope of work", lines: 4, value: "Fit the pump" };

test("the toolbar's marks wrap the selection, list the lines it touches and clear them again", () => {
  deepStrictEqual(marked({ value: "Fit the pump", start: 4, end: 7 }, "**"), { value: "Fit **the** pump", start: 6, end: 9 });
  deepStrictEqual(marked({ value: "ab", start: 1, end: 1 }, "<ins>", "</ins>"), { value: "a<ins></ins>b", start: 6, end: 6 });
  const two = { value: "intro\nvalve\n- pump\nend", start: 8, end: 15 };
  deepStrictEqual(listed(two, true), { value: "intro\n1. valve\n2. pump\nend", start: 6, end: 22 });
  deepStrictEqual(listed(two, false).value, "intro\n- valve\n- pump\nend");
  deepStrictEqual(plain({ value: "1. **Fit** *the* <ins>pump</ins>\nkeep **this**", start: 0, end: 3 }).value, "Fit the pump\nkeep **this**");
});

test("the field's Markdown draws bold, italic, underline, both lists and paragraphs, and escapes any other markup", () => {
  strictEqual(
    rich("**Scope** of *work*\n<ins>all</ins> sites\n\n- pump\n- valve\n1. fit\n2. test\n<script>x</script>"),
    "<p><b>Scope</b> of <i>work</i><br><ins>all</ins> sites</p><ul><li>pump</li><li>valve</li></ul><ol><li>fit</li><li>test</li></ol><p>&#60;script&#62;x&#60;/script&#62;</p>",
  );
});

test("a rich text field draws a named toolbar over a resizable box, and Bold sends the selection marked as Markdown", async () => {
  const { row, t, sent } = live({ ...notes, rich: true }, "rt1");
  t.scrollIntoView = () => {};
  const bar = part(row, "rtb");
  strictEqual(row.tagName, "DIV", "the row is no label: it holds buttons beside the box");
  deepStrictEqual([bar.getAttribute("role"), bar.getAttribute("aria-label"), t.getAttribute("aria-label")], ["toolbar", "Formatting", "Scope of work"]);
  deepStrictEqual(
    all(bar).filter((x) => x.tagName === "BUTTON").map((b) => b.getAttribute("aria-label")),
    ["Bold", "Italic", "Underline", "Bulleted list", "Numbered list", "Clear formatting"],
  );
  ok(part(row, "rt"));
  Object.assign(t, { selectionStart: 4, selectionEnd: 7 });
  part(bar, "rt-bold").onclick();
  await later();
  deepStrictEqual([t.value, t.selection, sent], ["Fit **the** pump", [6, 9], [{ notes: "Fit **the** pump" }]]);
  const th = live({ ...notes, rich: true }, "rt1th");
  strictEqual(part(th.row, "rt-plain").getAttribute("aria-label"), "Clear formatting");
});

test("a locked rich text field draws its formatted text with no toolbar and no box", () => {
  const { row, t } = live({ ...notes, rich: true, value: "**Fit** the pump", enabled: false }, "rt2");
  strictEqual(t, undefined);
  strictEqual(part(row, "rtb"), undefined);
  strictEqual(part(row, "rtv").textContent, "<p><b>Fit</b> the pump</p>");
});

test("Preview draws the typed Markdown in place of the box and sends nothing; Write brings the box back with its caret", async () => {
  const { row, t, sent } = live({ ...notes, preview: "markdown" }, "rt3");
  const sw = part(part(row, "fl"), "rtp");
  strictEqual(sw.getAttribute("role"), "radiogroup");
  const [write, preview] = all(sw).filter((x) => x.tagName === "INPUT");
  deepStrictEqual(all(sw).filter((x) => x.tagName === "SPAN" && !x.classList.contains("rtp")).map((x) => x.textContent), ["Write", "Preview"]);
  t.value = "Fit **the** pump";
  Object.assign(t, { selectionStart: 4, selectionEnd: 7 });
  preview.checked = true;
  preview.onchange();
  const view = part(row, "rtv");
  deepStrictEqual([t.hidden, view.hidden, view.textContent], [true, false, "<p>Fit <b>the</b> pump</p>"]);
  write.checked = true;
  write.onchange();
  await later();
  deepStrictEqual([t.hidden, view.hidden, t.selection, globalThis.document.activeElement === t, sent], [false, true, [4, 7], true, []]);
});

test("a lines column draws rich text with its toolbar and a second text stacked under it in the same cell", () => {
  const b = {
    type: "lines", id: "q", name: "items",
    columns: [{ type: "text", name: "desc", label: "Description", lines: 2, rich: true, under: "note" }, { type: "text", name: "qty" }],
    items: [{ id: "a", values: { desc: "**Pump**", note: "spare", qty: "1" } }],
  };
  mock.timers.enable({ apis: ["setTimeout"] });
  const posts = [];
  const e = render({ ...b, action: "check" }, ctx({ screen: "rt4", act: async (a) => (posts.push(a.values), true) }));
  const cell = all(e).find((x) => x.classList.contains("lqc"));
  strictEqual(cell.tagName, "DIV");
  const t = all(cell).find((x) => x.tagName === "TEXTAREA");
  const note = all(cell).find((x) => x.getAttribute("aria-label") === "note, line 1");
  deepStrictEqual([t.value, note.value, part(cell, "rtb").getAttribute("role")], ["**Pump**", "spare", "toolbar"]);
  note.value = "two spares";
  note.oninput();
  mock.timers.tick(400);
  mock.timers.reset();
  deepStrictEqual(posts, [{ items: [{ id: "a", values: { desc: "**Pump**", note: "two spares", qty: "1" } }] }]);
  const ro = render({ ...b, columns: [{ ...b.columns[0], enabled: false }] }, ctx({ screen: "rt5" }));
  strictEqual(all(ro).find((x) => x.classList.contains("lqv")).textContent, "<p><b>Pump</b></p>");
});
