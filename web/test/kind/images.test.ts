import { deepStrictEqual } from "node:assert/strict";
import { test } from "node:test";
import { all, ctx, fixture, render } from "../kit.ts";

test("images draws each item's caption under its picture and its badge with its tone; an item with neither draws only the picture", () => {
  const b = fixture("images");
  const e = render({ ...b, items: [...b.items, { src: "/media/b.png", alt: "b" }] }, ctx());
  const items = all(e).filter((x) => x.classList.contains("b-images__item"));
  const seen = items.map((f) => all(f).map((x) => [x.tagName, x.className, x.children.length ? "" : x.textContent]));
  deepStrictEqual(seen, [
    [
      ["FIGURE", "b-images__item", ""],
      ["A", "", ""],
      ["IMG", "", ""],
      ["SPAN", "tag b-images__badge warn", ""],
      ["I", "tgg", "!"],
      ["FIGCAPTION", "m b-images__caption", "before"],
    ],
    [
      ["FIGURE", "b-images__item", ""],
      ["A", "", ""],
      ["IMG", "", ""],
    ],
  ]);
  deepStrictEqual(items.map((f) => f.textContent.replace(/\s+/g, " ").trim()), ["!✎ 4before", ""]);
});
