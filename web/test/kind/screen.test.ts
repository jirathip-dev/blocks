import { deepStrictEqual, strictEqual } from "node:assert/strict";
import { test } from "node:test";
import { ctx, fixture, part, render } from "../kit.ts";

const ids = (e) => e.children.map((x) => x.dataset.id);

test("a screen with a side section splits into a main column and a named side column, each in source order", () => {
  const e = render(fixture("screen-side"), ctx());
  strictEqual(e.className, "scr split b b-screen");
  const cols = part(e, "scr-cols");
  deepStrictEqual(e.children.map((x) => x.className), ["tabh", "scr-cols"]);
  const [main, side] = cols.children;
  deepStrictEqual([main.className, side.tagName, side.className], ["scr-main", "ASIDE", "scr-side"]);
  deepStrictEqual(ids(main), ["lines", "report", "next"]);
  deepStrictEqual(ids(side), ["trip", "customer"]);
  strictEqual(side.getAttribute("aria-label"), "Trip summary, Customer");
});

test("a split screen keeps its sidebar a child of the screen, outside both columns, so it draws as a rail and a drawer", () => {
  const e = render(fixture("screen-rail"), ctx());
  deepStrictEqual(e.children.map((x) => x.dataset.block ?? x.className), ["tabh", "sidebar", "scr-cols"]);
  const [main, side] = part(e, "scr-cols").children;
  deepStrictEqual([ids(main), ids(side)], [["rail-lines"], ["rail-trip"]]);
});

test("a screen with no side section, only side sections or a focus draws one column in source order", () => {
  const sec = (id, side) => ({ type: "section", id, header: id, side, blocks: [] });
  for (const s of [
    { blocks: [sec("a", false), sec("b")] },
    { blocks: [sec("a", true), sec("b", true)] },
    { focus: true, blocks: [sec("a", true), sec("b")] },
  ]) {
    const e = render({ type: "screen", id: "s", title: "S", ...s }, ctx());
    strictEqual(e.classList.contains("split"), false);
    deepStrictEqual(ids(e).slice(1), s.focus ? [] : ["a", "b"]);
  }
});

test("a screen's bar draws its mark, trail and aside around the title, its actions, then its status light at the end", () => {
  const e = render(fixture("screen-crumbs"), ctx());
  const bar = part(e, "tabh");
  deepStrictEqual(
    bar.children.map((x) => [x.className, x.textContent, x.getAttribute("aria-hidden")]),
    [
      ["sbm", "HB", null],
      ["sbc", "Harbour", null],
      ["sbs", "/", "true"],
      ["sbc", "Runs", null],
      ["sbs", "/", "true"],
      ["tw b-screen__title as-screen-label", "Run 14", null],
      ["sba", "today", null],
      ["b-screen__actions", "Report", null],
      ["sbl ok", "online", null],
    ],
  );
  strictEqual(part(bar, "sbl").children[0].className, "sbd");
  const plain = part(render({ type: "screen", id: "s", title: "S", status: { text: "idle" } }, ctx()), "tabh");
  deepStrictEqual(plain.children.map((x) => x.className), ["tw b-screen__title as-screen-label", "sbl"]);
});
