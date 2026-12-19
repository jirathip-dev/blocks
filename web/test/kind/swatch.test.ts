import { deepStrictEqual } from "node:assert/strict";
import { test } from "node:test";
import { open } from "./webkit.ts";

const web = open({ width: 390, height: 900 });

test("a row's swatch is a 28 px chip filled with its token or hex, ringed 1 px in --edge and named by its token and value", async () => {
  const got = await web.page.evaluate(() => {
    const B = window.B;
    const ctx = { screen: "s", act: async () => true, tap: () => {}, open: new Set(), theme: B.plain, store: { get: () => null, put: () => {} } };
    const row = (id, swatch) => ({ type: "row", id, title: id, figure: { swatch } });
    const blocks = [row("tok", { colour: "--bg", value: "#161618" }), row("hex", { colour: "#C0FFEE" }), row("bad", { colour: "red" })];
    document.getElementById("root").replaceChildren(B.render({ type: "screen", id: "s", blocks }, ctx));
    const probe = document.createElement("i");
    document.getElementById("root").append(probe);
    const colour = (v) => ((probe.style.color = v), getComputedStyle(probe).color);
    return ["tok", "hex", "bad"].map((id) => {
      const c = document.querySelector(`[data-id=${id}] .rsw`);
      if (!c) return null;
      const s = getComputedStyle(c);
      const r = c.getBoundingClientRect();
      return { role: c.getAttribute("role"), name: c.getAttribute("aria-label"), size: [r.width, r.height], ring: [s.borderTopWidth, s.borderTopColor === colour("var(--edge)")], fill: s.backgroundColor === colour(id === "tok" ? "var(--bg)" : "#c0ffee") };
    });
  });
  const chip = (name) => ({ role: "img", name, size: [28, 28], ring: ["1px", true], fill: true });
  deepStrictEqual(got, [chip("--bg, #161618"), chip("#C0FFEE"), null]);
});
