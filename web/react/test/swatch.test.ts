import { deepStrictEqual } from "node:assert/strict";
import { test } from "node:test";
import { webkit } from "playwright";
import { defaultPair } from "../../src/gen/schemes.ts";
import { css as look } from "../../src/theme.ts";
import { drawn } from "./pair.ts";

for (const adapter of ["html", "react"]) {
  test(adapter + " draws a row's swatch as a 28 px chip ringed 1 px in --edge, named by its token and value", async (t) => {
    const browser = await webkit.launch();
    t.after(() => browser.close());
    const p = await drawn(browser, adapter, { type: "row", id: "tok", title: "--bg", figure: { swatch: { colour: "--bg", value: "#161618" } } }, { width: 390, height: 844 });
    await p.addStyleTag({ content: look(defaultPair.dark) });
    const got = await p.locator(".rsw").evaluate((c) => {
      const probe = document.createElement("i");
      c.after(probe);
      const colour = (v) => ((probe.style.color = v), getComputedStyle(probe).color);
      const s = getComputedStyle(c);
      const r = c.getBoundingClientRect();
      return { role: c.getAttribute("role"), name: c.getAttribute("aria-label"), size: [r.width, r.height], ring: [s.borderTopWidth, s.borderTopColor === colour("var(--edge)")], fill: s.backgroundColor === colour("var(--bg)") };
    });
    deepStrictEqual(got, { role: "img", name: "--bg, #161618", size: [28, 28], ring: ["1px", true], fill: true });
    await p.close();
  });
}
