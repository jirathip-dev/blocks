import { deepStrictEqual, ok, strictEqual } from "node:assert/strict";
import { test } from "node:test";
import { all, ctx, fixture, render } from "../kit.ts";

const flip = (e) => all(e).find((x) => x.tagName === "BUTTON" && x.classList.contains("sf"));
const texts = (e) => all(e).filter((x) => x.dataset?.block === "text").map((x) => x.dataset.id);

test("a folding section's header is a button saying whether it is expanded, and a shut one draws its header alone", () => {
  const open = render(fixture("section-fold-open"), ctx());
  deepStrictEqual([flip(open).getAttribute("aria-expanded"), flip(open).dataset.action, flip(open).textContent], ["true", "fold", "Working"]);
  deepStrictEqual(texts(open), ["fold-open-note"]);
  const shut = render(fixture("section-fold-shut"), ctx());
  deepStrictEqual([flip(shut).getAttribute("aria-expanded"), shut.children.length], ["false", 1]);
  deepStrictEqual(texts(shut), []);
});

test("a tap on the header sends fold with the section's id and the other state, and the section stays as the screen says", async () => {
  const posts = [];
  const act = async (a) => (posts.push(a), true);
  const open = render(fixture("section-fold-open"), ctx({ act }));
  const shut = render(fixture("section-fold-shut"), ctx({ act }));
  flip(open).onclick();
  flip(shut).onclick();
  await new Promise((r) => setImmediate(r));
  deepStrictEqual(posts, [
    { action: "fold", block: "fold-open", values: { open: false } },
    { action: "fold", block: "fold-shut", values: { open: true } },
  ]);
  deepStrictEqual([flip(open).getAttribute("aria-expanded"), texts(open)], ["true", ["fold-open-note"]]);
});

test("a section without fold draws its header as text with no button, as before", () => {
  const e = render(fixture("section"), ctx());
  strictEqual(flip(e), undefined);
  const head = all(e).find((x) => x.tagName === "H3");
  ok(head && head.textContent === "Today");
  deepStrictEqual(texts(e), ["today-note"]);
});

test("a section's id is its HTML id, so a #id link lands on it after a render", () => {
  strictEqual(render(fixture("section"), ctx()).id, "today");
});
