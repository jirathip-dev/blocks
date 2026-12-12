import { deepStrictEqual } from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { webkit } from "playwright";
import { shot } from "../../shot/shot.ts";

const rows = Array.from({ length: 30 }, (_, i) => ({ type: "row", id: `r${i}`, title: `Row ${i}` }));
const nav = { type: "nav", id: "nav", label: "main", groups: [{ links: [{ label: "Home", href: "#h", icon: "◆", current: true }, { label: "Two", href: "#t", icon: "✎" }] }] };
const screens = {
  tool: {
    type: "screen", id: "t", title: "T",
    blocks: [
      { type: "text", id: "note", markdown: "Loads by room" },
      { type: "table", id: "loads", columns: [{ id: "room", label: "Room", kind: "text" }], rows: rows.map((r) => ({ id: r.id, cells: { room: r.title } })) },
      { type: "modal", id: "calc", title: "Calculator", variant: "tool", blocks: [{ type: "text", id: "calc-in", markdown: "Area and height" }] },
      { type: "modal", id: "ask", title: "Sure?", blocks: [{ type: "text", id: "ask-note", markdown: "Close the calculator" }] },
    ],
  },
  nav: { type: "screen", id: "t", title: "T", blocks: [nav, { type: "card", id: "c", title: "Card", blocks: [{ type: "list", id: "l", rows }] }] },
};

const overlaps = async (screen, opts = {}) => {
  const browser = await webkit.launch();
  const seen = [];
  try {
    for (const size of ["390x844", "1440x900"]) seen.push(...(await shot({ browser, screen, size, probes: true, ...opts })).seen.filter((s) => s.rule === "render/overlap").map((s) => `${size} ${s.at}: ${s.detail}`));
  } finally {
    await browser.close();
  }
  return seen;
};

test("an open modal, a tool window or a dialog over one, covers the screen's blocks under it without a render/overlap at 390 or 1440", async () => {
  deepStrictEqual(await overlaps(screens.tool), []);
});

test("a side nav's own phone bar over a card taller than the screen is no render/overlap at 390 or 1440", async () => {
  deepStrictEqual(await overlaps(screens.nav), []);
});

test("modal and side nav skip render/overlap on React too, while explicit variant side, sidebar and sheet also skip it", async () => {
  deepStrictEqual(await overlaps(screens.tool, { adapter: "react" }), []);
  deepStrictEqual(await overlaps(screens.nav, { adapter: "react" }), []);
  const explicitSide = {
    type: "screen", id: "s", title: "S",
    blocks: [
      { ...nav, id: "side", variant: "side" },
      { type: "card", id: "c", title: "Card", blocks: [{ type: "list", id: "l", rows }] },
      { type: "sheet", id: "sh", title: "Sheet", blocks: [{ type: "text", id: "in", markdown: "Inside" }] },
    ],
  };
  deepStrictEqual(await overlaps(explicitSide), []);
  const legacySidebar = {
    type: "screen", id: "s", title: "S",
    blocks: [
      { ...nav, type: "sidebar", id: "sb" },
      { type: "card", id: "c", title: "Card", blocks: [{ type: "list", id: "l", rows }] },
    ],
  };
  deepStrictEqual(await overlaps(legacySidebar), []);
});

test("render/overlap still flags non-modal siblings on a modal screen and a bar nav pushed over a sibling", async () => {
  const dir = mkdtempSync(join(process.env["DROVER_SCRATCH_TARGET"] || tmpdir(), "overlap-"));
  const css = join(dir, "bad.css");
  try {
    writeFileSync(css, ".b-text{position:relative}.b-text + .b-text{top:-30px}.b-nav + .b-text{margin-top:-30px}\n");
    const modalWithOverlap = {
      type: "screen", id: "s", title: "S",
      blocks: [
        { type: "text", id: "a", markdown: "First line of text" },
        { type: "text", id: "b", markdown: "Second line pulled up" },
        { type: "modal", id: "calc", title: "Calculator", variant: "tool", blocks: [{ type: "text", id: "in", markdown: "Ok" }] },
      ],
    };
    deepStrictEqual(await overlaps(modalWithOverlap, { css: [css] }), [
      "390x844 screen#s/text#a: it covers text#b",
      "1440x900 screen#s/text#a: it covers text#b",
    ]);
    const barWithOverlap = {
      type: "screen", id: "s", title: "S",
      blocks: [
        { ...nav, id: "bar", variant: "bar" },
        { type: "text", id: "a", markdown: "Pulled under the bar" },
      ],
    };
    deepStrictEqual(await overlaps(barWithOverlap, { css: [css] }), [
      "390x844 screen#s/nav#bar: it covers text#a",
      "1440x900 screen#s/nav#bar: it covers text#a",
    ]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
