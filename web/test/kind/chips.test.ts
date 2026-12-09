import { deepStrictEqual } from "node:assert/strict";
import { test } from "node:test";
import { fixture, open } from "./webkit.ts";

const web = open({ width: 390, height: 844 });

const draw = (block) =>
  web.page.evaluate((block) => {
    const B = window.B;
    const ctx = { screen: "s", act: async () => true, tap: () => {}, open: new Set(), theme: B.plain, store: { get: () => null, put: () => {} } };
    document.getElementById("root").replaceChildren(B.render({ type: "screen", id: "s", blocks: [block] }, ctx));
    return [...document.querySelectorAll(".chips button")].map((x) => {
      const tick = getComputedStyle(x.firstElementChild, "::before");
      const shown = tick.content.includes("✓") && tick.visibility === "visible" && tick.display !== "none";
      return { label: x.textContent, pressed: x.getAttribute("aria-pressed"), tick: shown, width: x.getBoundingClientRect().width };
    });
  }, block);

const ticks = (chips) => chips.map((c) => [c.label, c.pressed, c.tick]);

test("a picked chip draws a tick before its label and an unpicked one none, in multi and single chips", async () => {
  deepStrictEqual(ticks(await draw(fixture("choice-multi"))), [["lint", "true", true], ["test", "true", true], ["bench", "false", false]]);
  deepStrictEqual(ticks(await draw(fixture("choice-chips"))), [["low", "true", true], ["high", "false", false]]);
});

test("a chip keeps its width whether picked or not, so a tap does not reflow the row", async () => {
  const b = fixture("choice-multi");
  const none = await draw({ ...b, selected: [] });
  const all = await draw({ ...b, selected: b.options.map((o) => o.value) });
  deepStrictEqual(ticks(none).map((t) => t[2]), [false, false, false]);
  deepStrictEqual(ticks(all).map((t) => t[2]), [true, true, true]);
  deepStrictEqual(all.map((c) => c.width), none.map((c) => c.width));
});
