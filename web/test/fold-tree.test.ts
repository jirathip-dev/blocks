import { deepStrictEqual } from "node:assert/strict";
import { test } from "node:test";
import { shot } from "../shot/shot.ts";

for (const adapter of ["html", "react"]) {
  test(adapter + " compares the folded line and all four children after a replay tap", async () => {
    const blocks = [1, 2, 3, 4].map((i) => ({ type: "text", id: "t" + i, body: "Line " + i }));
    const screen = { type: "screen", id: "s", title: "Review", blocks: [{ type: "card", id: "c", title: "Changes", fold: { line: "Show changes" }, blocks }] };
    const steps = [{ shot: { name: "closed" } }, { tap: { id: "c" } }, { shot: { name: "opened" } }];
    const run = await shot({ screen, adapter, steps, probes: true });
    deepStrictEqual(run.seen.filter((s) => s.rule === "render/tree"), []);
    deepStrictEqual([run.trees.closed.children[0].children.length, run.trees.opened.children[0].children.length], [0, 4]);
  });
}
