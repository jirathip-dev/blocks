import { deepStrictEqual, ok } from "node:assert/strict";
import { after, before, test } from "node:test";
import { webkit } from "playwright";
import { defaultPair } from "../../src/gen/schemes.ts";
import { css as look } from "../../src/theme.ts";
import { drawn } from "./pair.ts";

const text = "🚗 Cafe\u0301 note: got the driveway quote from Somchai today, it covers the drive, the gate and the drainage along the side path";
const row = (subtitle) => ({ type: "row", id: "hit", title: "Somchai", value: "2m", subtitle });
let browser;
before(async () => (browser = await webkit.launch()));
after(() => browser.close());

for (const r of ["html", "react"] as const) {
  test(`${r}: a subtitle's hits are semibold runs in the text colour, merged, sorted and counted in Unicode characters, read out as the plain sentence`, async () => {
    const p = await drawn(browser, r, row({ text, hits: [[42, 49], [22, 30], [22, 27], [31, 36], [6, 7], [30, 31]] }), { width: 390, height: 844 });
    await p.addStyleTag({ content: look(defaultPair.light) });
    const seen = await p.evaluate(() => {
      const s = document.querySelector(".b-row__subtitle");
      const b = [...s.querySelectorAll("b")];
      const lh = parseFloat(getComputedStyle(s).lineHeight) || parseFloat(getComputedStyle(s).fontSize) * 1.2;
      return {
        marks: b.map((x) => x.textContent),
        weight: b.map((x) => getComputedStyle(x).fontWeight),
        fg: getComputedStyle(b[0]).color !== getComputedStyle(s).color,
        aria: b.some((x) => x.getAttributeNames().some((n) => n === "role" || n.startsWith("aria-"))),
        plain: s.textContent,
        lines: Math.round(s.getBoundingClientRect().height / lh),
      };
    });
    deepStrictEqual(seen.marks, ["e\u0301", "driveway quote", "Somchai"]);
    deepStrictEqual(seen.weight, ["600", "600", "600"]);
    ok(seen.fg, "a mark is drawn in the text colour, not the subtitle's grey");
    ok(!seen.aria, "a mark carries no role or aria");
    deepStrictEqual(seen.plain, text);
    deepStrictEqual(seen.lines, 2);
    await p.close();
  });

  test(`${r}: a toned subtitle's mark keeps the tone's colour, and a subtitle with no hits stays one plain line`, async () => {
    const p = await drawn(browser, r, row({ text: "Quote failed to send to Somchai", tone: "bad", hits: [[0, 5]] }));
    await p.addStyleTag({ content: look(defaultPair.light) });
    const toned = await p.evaluate(() => {
      const s = document.querySelector(".b-row__subtitle");
      return getComputedStyle(s.querySelector("b")).color === getComputedStyle(s).color;
    });
    ok(toned);
    await p.close();
    const q = await drawn(browser, r, row(text), { width: 390, height: 844 });
    const plain = await q.evaluate(() => {
      const s = document.querySelector(".b-row__subtitle");
      return { b: s.querySelectorAll("b").length, wrap: getComputedStyle(s).whiteSpace };
    });
    deepStrictEqual(plain, { b: 0, wrap: "nowrap" });
    await q.close();
  });
}

for (const r of ["html", "react"] as const) {
  test(r + ": read-only chips lead the subtitle and stay readable at phone width", async () => {
    const p = await drawn(browser, r, { ...row(text), badges: [{ text: "impl", tone: "ok" }, { text: "mini", tone: "warn" }] }, { width: 390, height: 844 });
    const fits = await p.evaluate(() => {
      const sub = document.querySelector(".rs");
      const chips = [...document.querySelectorAll(".rcp .tag")];
      const rect = sub.getBoundingClientRect();
      return chips.length === 2 && sub.scrollWidth > sub.clientWidth && chips.every((chip) => {
        const b = chip.getBoundingClientRect();
        return b.right <= rect.left && b.bottom > rect.top && b.top < rect.bottom && chip.scrollWidth <= chip.clientWidth;
      });
    });
    await p.close();
    ok(fits);
  });
}
