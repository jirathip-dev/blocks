import { deepStrictEqual, ok } from "node:assert/strict";
import { test } from "node:test";
import { webkit } from "playwright";
import { drawn } from "./pair.ts";

for (const adapter of ["html", "react"]) {
  test(adapter + " keeps pictures, glyphs and plain labels in the chip row", async (t) => {
    const browser = await webkit.launch();
    t.after(() => browser.close());
    const options = [{ label: "A", value: "a", image: "/media/a.png" }, { label: "B", value: "b", icon: "★" }, { label: "C", value: "c" }];
    for (const width of [390, 1440]) {
      const p = await drawn(browser, adapter, { type: "choice", layout: "chips", name: "agent", id: "pick", action: "pick", options }, { width, height: 844 });
      const marks = await p.locator(".chips button").evaluateAll((items) => items.map((e) => e.querySelector(".chip-icon")?.tagName ?? ""));
      deepStrictEqual(marks, ["IMG", "I", ""]);
      ok(await p.locator(".chips button").evaluateAll((items) => items.every((e) => (window.innerWidth > 600 || (e.offsetHeight >= 44 && e.offsetWidth >= 44)) && e.querySelector(".as-chip-label").getBoundingClientRect().right <= e.getBoundingClientRect().right)));
      await p.close();
    }
  });
}
