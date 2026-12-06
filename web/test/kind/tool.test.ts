import { deepStrictEqual, strictEqual } from "node:assert/strict";
import { test } from "node:test";
import { all, ctx, fixture, part, render } from "../kit.ts";

const head = (e) => all(e).find((x) => x.tagName === "BUTTON" && x.classList.contains("toh"));
const inside = (e) => all(part(e, "tov")).map((x) => x.dataset?.block ?? x.className).filter(Boolean);

test("a tool with a body and blocks opens to its body, then its blocks, inside its own box", () => {
  const e = render(fixture("tool-tool-edit"), ctx());
  deepStrictEqual([head(e).getAttribute("aria-expanded"), part(e, "tov"), part(e, "toc").textContent], ["false", undefined, "›"]);
  head(e).onclick();
  strictEqual(head(e).getAttribute("aria-expanded"), "true");
  deepStrictEqual(inside(e).slice(0, 3), ["tov", "tob b-tool__body", "diff"]);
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
