import { deepStrictEqual, ok, strictEqual } from "node:assert/strict";
import { test } from "node:test";
import { fixture, open } from "./webkit.ts";

const web = open({ width: 1440, height: 900 });

const draw = (blocks, ops = []) =>
  web.page.evaluate(
    ([blocks, ops]) => {
      const B = window.B;
      const ctx = { screen: "s", act: async () => true, tap: () => {}, open: new Set(), theme: B.plain, store: { get: () => null, put: () => {} } };
      const screen = B.apply({ type: "screen", id: "s", blocks }, ops);
      document.getElementById("root").replaceChildren(B.render(screen, ctx));
      const faces = [...document.querySelectorAll(".as-gauge")].map((f) => ({
        cls: [...f.classList].sort().join(" "),
        fraction: f.parentElement.style.getPropertyValue("--fraction"),
        role: f.parentElement.getAttribute("role"),
        says: f.parentElement.getAttribute("aria-valuetext") ?? f.parentElement.getAttribute("aria-label"),
      }));
      const current = [...document.querySelectorAll("[aria-current]")].map((m) => m.textContent);
      const number = document.querySelector(".b-gauge__value")?.textContent;
      const empty = document.querySelector(".ge")?.textContent ?? null;
      return { faces, current, number, empty };
    },
    [blocks, ops],
  );

test("the fixture's main face is the primary gauge finish at 0.82, a meter reading its number and mark", async () => {
  const g = await draw([fixture("gauge")]);
  deepStrictEqual(g.faces, [
    { cls: "as-gauge gf primary", fraction: "0.82", role: "meter", says: "82, SEND" },
    { cls: "as-gauge gf", fraction: "0.72", role: "meter", says: "64 ms, +6" },
    { cls: "as-gauge gf", fraction: "0.86", role: "meter", says: "7h 40, 92%" },
  ]);
  deepStrictEqual(g.current, ["SEND"]);
  strictEqual(g.number, "82");
});

test("a merge of the value moves the face, the number and the current mark", async () => {
  const g = await draw([fixture("gauge")], [{ op: "merge", id: "ready", fields: { value: 30 } }]);
  deepStrictEqual(g.faces[0], { cls: "as-gauge gf primary", fraction: "0.3", role: "meter", says: "30, REST" });
  deepStrictEqual(g.current, ["REST"]);
  strictEqual(g.number, "30");
});

test("with no reading the face is empty, the number a dash and the empty text stands for the marks", async () => {
  const b = fixture("gauge-none");
  const g = await draw([b]);
  deepStrictEqual(g.faces[0], { cls: "as-gauge gf primary", fraction: "", role: "img", says: `${b.title}, ${b.empty}` });
  strictEqual(g.number, "–");
  strictEqual(g.empty, b.empty);
  deepStrictEqual(g.current, []);
  ok(g.faces[2].role === "img" && g.faces[2].fraction === "", "a side with no value has an empty face");
});

test("Blocks' ring fills the lead colour for the fraction, and an app's rule on the finish replaces it", async () => {
  await draw([fixture("gauge")]);
  const bg = () => web.page.$eval(".as-gauge.primary", (f) => getComputedStyle(f).backgroundImage);
  ok((await bg()).startsWith("conic-gradient"), await bg());
  await web.page.addStyleTag({ content: ".as-gauge{background:none}" });
  strictEqual(await bg(), "none");
});
