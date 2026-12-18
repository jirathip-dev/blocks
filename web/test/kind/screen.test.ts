import { deepStrictEqual, strictEqual } from "node:assert/strict";
import { test } from "node:test";
import { ctx, fixture, part, render } from "../kit.ts";

const ids = (e) => e.children.map((x) => x.dataset.id);

test("a screen with a side section splits into a main column and a named side column, each in source order", () => {
  const e = render(fixture("screen-side"), ctx());
  strictEqual(e.className, "scr split b b-screen");
  const cols = part(e, "scr-cols");
  deepStrictEqual(e.children.map((x) => x.className), ["tabh", "scr-cols"]);
  const [tabs, main, side] = cols.children;
  deepStrictEqual([tabs.className, main.className, side.tagName, side.className], ["scr-tabs", "scr-main", "ASIDE", "scr-side"]);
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

test("a screen's toggle chip sits right after the title, filled with its on word while pressed, and a tap sends its action with the flipped state", () => {
  const sent = [];
  const bar = part(render(fixture("screen-toggled"), ctx({ act: async (a) => (sent.push(a), true) })), "tabh");
  deepStrictEqual(
    bar.children.map((x) => [x.className, x.textContent, x.getAttribute("aria-pressed")]),
    [
      ["b-back", "‹ Pages", null],
      ["tw b-screen__title as-screen-label", "Harbour notes", null],
      ["sbt ok", "Public", "true"],
      ["b-screen__actions", "Share", null],
    ],
  );
  part(bar, "sbt").onclick();
  deepStrictEqual([sent[0].action, sent[0].values], ["visibility", { on: false }]);
  const off = part(render({ type: "screen", id: "s", title: "S", toggle: { on: "Public", off: "Hidden", action: "v" } }, ctx()), "sbt");
  deepStrictEqual([off.className, off.textContent, off.getAttribute("aria-pressed")], ["sbt", "Hidden", "false"]);
});

test("a phone's tab row names the main tab by main_tab, else the first main section's header, else the title, and each side section by its tab, else its header", () => {
  const sec = (id, more) => ({ type: "section", id, blocks: [], ...more });
  const labels = (s) => {
    const row = render({ type: "screen", id: "s", title: "Run", ...s }, ctx()).querySelector(".scr-tabs");
    return row && row.children.map((x) => x.textContent);
  };
  deepStrictEqual(labels({ blocks: [sec("a", { header: "Lines" }), sec("b", { side: true, header: "Trip", tab: "T" }), sec("c", { side: "end" })] }), ["Lines", "T", "Details"]);
  deepStrictEqual(labels({ main_tab: "Chat", blocks: [sec("a", { header: "Lines" }), sec("b", { side: true, header: "Trip" })] }), ["Chat", "Trip"]);
  deepStrictEqual(labels({ blocks: [{ type: "text", id: "t", text: "x" }, sec("b", { side: true, header: "Trip" })] }), ["Run", "Trip"]);
});

test("a screen's side sections stack with no tab row when it opts out, sits them in a drawer or a pill's sheet, has only start ones or more than six", () => {
  const sec = (id, more) => ({ type: "section", id, header: id, blocks: [], ...more });
  const main = sec("m", {});
  const ends = (n) => Array.from({ length: n }, (_, i) => sec(`e${i}`, { side: true }));
  const tabbed = (s) => !!render({ type: "screen", id: "s", title: "S", ...s }, ctx()).querySelector(".scr-tabs");
  strictEqual(tabbed({ blocks: [main, ...ends(6)] }), true);
  strictEqual(tabbed({ blocks: [main, ...ends(7)] }), false);
  strictEqual(tabbed({ side_stack: true, blocks: [main, ...ends(1)] }), false);
  strictEqual(tabbed({ blocks: [main, sec("d", { side: true, drawer: "Details" })] }), false);
  strictEqual(tabbed({ pill: { title: "P" }, blocks: [main, ...ends(1)] }), false);
  strictEqual(tabbed({ blocks: [main, sec("st", { side: "start" })] }), false);
});
