import { deepStrictEqual, strictEqual } from "node:assert/strict";
import { test } from "node:test";
import { webkit } from "playwright";
import { shot } from "../../shot/shot.ts";
import { all, ctx, fixture, part, render } from "../kit.ts";

const head = (e) => all(e).find((x) => x.tagName === "BUTTON" && x.classList.contains("toh"));
const inside = (e) => all(part(e, "tov")).map((x) => x.dataset?.block ?? x.className).filter(Boolean);

test("a tool with a body and blocks opens to its body, then its blocks, inside its own box", () => {
  const e = render(fixture("tool-tool-edit"), ctx());
  deepStrictEqual([head(e).getAttribute("aria-expanded"), part(e, "tov"), part(e, "toc").textContent], ["false", undefined, "›"]);
  head(e).onclick();
  strictEqual(head(e).getAttribute("aria-expanded"), "true");
  deepStrictEqual(inside(e).filter((c) => c === "tov" || c === "tob-box" || c === "tob b-tool__body" || c === "diff"), ["tov", "tob-box", "tob b-tool__body", "diff"]);
  head(e).onclick();
  deepStrictEqual([head(e).getAttribute("aria-expanded"), part(e, "tov")], ["false", undefined]);
});

test("a tool with blocks and no body still opens, to its blocks alone", () => {
  const b = { ...fixture("tool-tool-edit"), body: undefined };
  const e = render(b, ctx());
  head(e).onclick();
  strictEqual(part(e, "tob"), undefined);
  strictEqual(inside(e)[1], "diff");
});

test("a tool with neither body nor blocks draws its row alone, with no button", () => {
  const e = render(fixture("tool"), ctx());
  deepStrictEqual([head(e), part(e, "tov"), part(e, "toc")], [undefined, undefined, undefined]);
});

test("two stacked tool rows in a message, closed and opened, do not overlap at 390 or 1440 in WebKit", async () => {
  const tool = (id) => ({ type: "tool", id, name: id, state: "done", summary: "src/run.rs", body: "The file has been updated." });
  const screen = { type: "message", id: "chat", role: "agent", name: "Scout", blocks: [tool("t1"), tool("t2")] };
  const steps = [{ shot: { name: "closed" } }, { tap: { id: "t1" } }, { shot: { name: "opened" } }];
  const browser = await webkit.launch();
  const seen = [];
  for (const size of ["390x844", "1440x900"]) seen.push(...(await shot({ browser, screen, steps, size, probes: true })).seen.map((s) => ({ size, ...s })));
  await browser.close();
  deepStrictEqual(seen.filter((s) => s.rule === "render/overlap").map((s) => [s.size, s.shot, s.at, s.detail]), []);
});
