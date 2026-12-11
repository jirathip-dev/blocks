import { deepStrictEqual, notStrictEqual, strictEqual } from "node:assert/strict";
import { test } from "node:test";
import { fixture, open } from "./webkit.ts";

for (const width of [390, 1440]) {
  const web = open({ width, height: 844 });

  const caret = (block, scheme) =>
    web.page.evaluate(
      ([block, scheme]) => {
        const B = window.B;
        document.documentElement.style.colorScheme = scheme;
        const store = { get: () => null, put: () => {} };
        const ctx = { screen: "s", act: async () => true, tap: () => {}, open: new Set(), theme: B.plain, store, file: async () => ({ id: "f" }) };
        document.getElementById("root").replaceChildren(B.render({ type: "screen", id: "s", blocks: [block] }, ctx));
        const ta = document.querySelector(".cmp textarea");
        ta.focus();
        const hue = (k) => {
          const i = document.createElement("i");
          i.style.color = `var(--cat-${k})`;
          document.body.append(i);
          const c = getComputedStyle(i).color;
          i.remove();
          return c;
        };
        return { focused: document.activeElement === ta, caret: getComputedStyle(ta).caretColor, teal: hue(1), rose: hue(7), text: getComputedStyle(ta).color };
      },
      [block, scheme],
    );

  test(`${width}: a focused composer's caret takes its thread's series colour in light and dark, and none keeps the theme's`, async () => {
    const teal = fixture("composer-pill-caret");
    const rose = { ...teal, caret: "rose" };
    const plain = fixture("composer-pill");
    const seen = {};
    for (const scheme of ["light", "dark"]) {
      const t = await caret(teal, scheme);
      const r = await caret(rose, scheme);
      const p = await caret(plain, scheme);
      deepStrictEqual([t.focused, t.caret, r.caret], [true, t.teal, r.rose], scheme);
      notStrictEqual(t.caret, r.caret, `${scheme}: two threads, two carets`);
      strictEqual(p.caret, p.text, `${scheme}: no caret field keeps the theme's caret`);
      seen[scheme] = t.caret;
    }
    notStrictEqual(seen.light, seen.dark, "each palette its own contrast-safe value");
  });
}
