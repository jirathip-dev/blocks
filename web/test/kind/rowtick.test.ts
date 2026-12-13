import { deepStrictEqual, ok, strictEqual } from "node:assert/strict";
import { test } from "node:test";
import { fixture, open } from "./webkit.ts";

const web = open({ width: 390, height: 900 });

const draw = (block, answer = true) =>
  web.page.evaluate(
    ([block, answer]) => {
      const B = window.B;
      window.sent = [];
      const act = async (a) => (window.sent.push({ action: a.action, block: a.block, values: a.values }), answer);
      const ctx = { screen: "s", act, tap: () => window.sent.push("tap"), open: new Set(), theme: B.plain, store: { get: () => null, put: () => {} } };
      document.getElementById("root").replaceChildren(B.render({ type: "screen", id: "s", blocks: [block] }, ctx));
      const row = document.querySelector(".b-row");
      const tick = row.querySelector(".b-row__tick");
      const box = tick.getBoundingClientRect();
      const input = tick.querySelector("input");
      return {
        first: row.firstElementChild === tick,
        beforeTitle: !!(tick.compareDocumentPosition(row.querySelector(".b-row__title")) & Node.DOCUMENT_POSITION_FOLLOWING),
        size: [box.width, box.height],
        name: input.getAttribute("aria-label"),
        checked: input.checked,
        disabled: input.disabled,
        kept: ["badge", "subtitle", "trail"].map((c) => !!row.querySelector(`.b-row__${c}`)),
        button: row.querySelector(".b-row__trail button:not(.mnb)")?.textContent,
        menu: !!row.querySelector(".b-row__trail .mnb"),
      };
    },
    [block, answer],
  );

const after = () => web.page.evaluate(() => ({ sent: window.sent, checked: document.querySelector(".b-row__tick input").checked }));

test("a row's tick draws first, before its title, beside its badge, subtitle, button and menu, at least 44 by 44 px at 390", async () => {
  const r = await draw(fixture("row-tick"));
  ok(r.first && r.beforeTitle, "the tick leads the row");
  ok(r.size[0] >= 44 && r.size[1] >= 44, `tap target ${r.size}`);
  strictEqual(r.name, "Technical");
  strictEqual(r.checked, true);
  strictEqual(r.disabled, false);
  deepStrictEqual(r.kept, [true, true, true]);
  strictEqual(r.button, "Attach");
  ok(r.menu, "the ⋯ menu is still drawn");
});

test("tapping a ticked row's tick sends its action with its values and checked false, and the row's own tap does not fire", async () => {
  const row = { ...fixture("row-tick"), tap: { action: "open-doc" } };
  row.tick = { ...row.tick, values: { doc: "technical" } };
  await draw(row);
  await web.page.click(".b-row__tick");
  const r = await after();
  deepStrictEqual(r.sent, [{ action: "tick-doc", block: "tick", values: { doc: "technical", checked: false } }]);
  strictEqual(r.checked, false);
});

test("an unticked tick sends checked true, and a refused send puts the box back", async () => {
  const row = { ...fixture("row-tick"), tick: { action: "tick-doc" } };
  await draw(row, false);
  await web.page.click(".b-row__tick");
  const r = await after();
  deepStrictEqual(r.sent, [{ action: "tick-doc", block: "tick", values: { checked: true } }]);
  strictEqual(r.checked, false, "back to unticked once the send fails");
});

test("a disabled tick, or one with no action, is read-only: drawn in its state and sends nothing", async () => {
  for (const tick of [
    { checked: true, action: "tick-doc", disabled: true },
    { checked: true },
  ]) {
    const r = await draw({ ...fixture("row-tick"), tick });
    strictEqual(r.disabled, true);
    await web.page.click(".b-row__tick", { force: true });
    const a = await after();
    deepStrictEqual(a.sent, []);
    strictEqual(a.checked, true);
  }
});
