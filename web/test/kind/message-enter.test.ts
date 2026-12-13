import { deepStrictEqual, ok } from "node:assert/strict";
import { test } from "node:test";
import { defaultStyle } from "../../src/gen/schemes.ts";
import { open } from "./webkit.ts";

const web = open({ width: 390, height: 844 });

const arrive = () =>
  web.page.evaluate(async (style) => {
    for (const [k, v] of Object.entries(style)) document.documentElement.style.setProperty(k, v);
    const B = window.B;
    const store = { get: () => null, put: () => {} };
    const ctx = { screen: "s", act: async () => true, tap: () => {}, open: new Set(), theme: B.plain, store };
    const msg = (id, role, said) => ({ type: "message", id, role, name: role, blocks: [{ type: "text", id: `${id}-t`, markdown: said }] });
    let model = { type: "screen", id: "s", blocks: [msg("m1", "owner", "Ship it?")] };
    const root = document.getElementById("root");
    root.replaceChildren(B.render(model, ctx));
    const p = B.patcher({ root, model: () => model, draw: (b) => B.render(b, ctx) });
    const ops = [{ op: "insert", into: "s", block: msg("m2", "agent", "Shipping now.") }];
    model = B.apply(model, ops);
    p.queue(ops);
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    return ["m1", "m2"].map((id) => {
      const e = root.querySelector(`.msg[data-id="${id}"]`);
      const [a] = e.getAnimations();
      if (a) {
        a.pause();
        a.currentTime = 0;
      }
      const s = getComputedStyle(e);
      return { name: s.animationName, opacity: s.opacity, y: new DOMMatrix(s.transform === "none" ? undefined : s.transform).m42 };
    });
  }, defaultStyle);

test("a message inserted after the first draw fades and slides up from below; the first draw's message does not move", async () => {
  await web.page.emulateMedia({ reducedMotion: "no-preference" });
  const [first, late] = await arrive();
  deepStrictEqual(first, { name: "none", opacity: "1", y: 0 });
  deepStrictEqual([late.name, late.opacity], ["msg-in", "0"]);
  ok(late.y > 0, `starts below its place: ${late.y}`);
});

test("reduced motion: the new message fades in with no slide", async () => {
  await web.page.emulateMedia({ reducedMotion: "reduce" });
  const [first, late] = await arrive();
  deepStrictEqual(first, { name: "none", opacity: "1", y: 0 });
  deepStrictEqual(late, { name: "b-enter", opacity: "0", y: 0 });
});
