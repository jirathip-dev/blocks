import { deepStrictEqual, ok, strictEqual } from "node:assert/strict";
import { test } from "node:test";
import { all, ctx, fixture, render } from "../kit.ts";

const pills = (e) => all(e).filter((x) => x.tagName === "BUTTON" && x.parentNode?.classList?.contains("fup"));
const flush = () => new Promise((r) => setImmediate(r));

test("a follow-up choice is a strip of pills, each its icon then its label, wrapping unless across", () => {
  const e = render(fixture("choice-follow-up"), ctx());
  const strip = all(e).find((x) => x.classList.contains("fup"));
  ok(strip && !strip.classList.contains("across"));
  const p = pills(e);
  deepStrictEqual(p.map((x) => x.textContent), ["Explain the diff", "▶Run tests", "Compare options"]);
  deepStrictEqual(p.map((x) => x.children.map((k) => k.tagName)), [["SVG", "SPAN"], ["I", "SPAN"], ["SPAN"]]);
  deepStrictEqual(p.map((x) => x.dataset.action), ["ask", "ask", "ask"]);
  ok(all(render({ ...fixture("choice-follow-up"), across: true }, ctx())).some((x) => x.classList.contains("fup") && x.classList.contains("across")));
});

test("a tap on a sending prompt runs the action with the prompt as the pick", async () => {
  const posts = [];
  pills(render(fixture("choice-follow-up"), ctx({ act: async (a) => (posts.push(a), true) })))[1].onclick();
  await flush();
  deepStrictEqual(posts.map((p) => [p.action, p.block, p.values]), [["ask", "follow-up", { choice: "Run tests" }]]);
});

test("a filling prompt puts its text in the screen's composer and focuses it, sending nothing; with no composer it sends its action", async () => {
  const posts = [];
  const puts = [];
  const c = ctx({ screen: `s-${Math.random()}`, act: async (a) => (posts.push(a), true), store: { get: () => null, put: (k, v) => puts.push([k, v]) } });
  const fills = { ...fixture("choice-follow-up"), mode: "fill" };
  const e = render({ type: "screen", id: "s", blocks: [fills, fixture("composer")] }, c);
  const ta = all(e).find((x) => x.tagName === "TEXTAREA");
  deepStrictEqual(pills(e).map((x) => x.dataset.action), [undefined, undefined, undefined]);
  pills(e)[0].onclick();
  await flush();
  deepStrictEqual([ta.value, document.activeElement === ta, ta.selection, posts], ["Explain the diff", true, [16, 16], []]);
  ok(puts.some(([, v]) => v === "Explain the diff"));
  pills(render(fills, c))[2].onclick();
  await flush();
  deepStrictEqual(posts.map((p) => p.values), [{ choice: "Compare options" }]);
});

test("arrow keys move focus along the strip, Left and Right swapped right to left", () => {
  const e = render(fixture("choice-follow-up"), ctx());
  const strip = all(e).find((x) => x.classList.contains("fup"));
  const p = pills(e);
  strip.onkeydown({ key: "ArrowLeft", target: p[0], preventDefault() {} });
  strictEqual(document.activeElement, p[2]);
  strip.onkeydown({ key: "End", target: p[0], preventDefault() {} });
  strictEqual(document.activeElement, p[2]);
  strip.closest = (s) => (s === "[dir=rtl]" ? strip : null);
  strip.onkeydown({ key: "ArrowLeft", target: p[0], preventDefault() {} });
  strictEqual(document.activeElement, p[1]);
});
