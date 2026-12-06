import { deepStrictEqual, ok, strictEqual } from "node:assert/strict";
import { test } from "node:test";
import { webkit } from "playwright";
import { fixture, paired } from "./pair.ts";

const screen = fixture("card-divider");

test("a card with divider draws one theme-border line its inner width between header and blocks; none without it or without blocks, in HTML and React", async () => {
  const browser = await webkit.launch();
  try {
    const p = await paired(browser);
    await p.evaluate((s) => {
      const ctx = { screen: s.id, act: async () => true, tap: () => {}, open: new Set(), theme: window.H.plain, store: { get: () => null, put: () => {} }, held: new Map() };
      document.getElementById("html").replaceChildren(window.H.render(s, ctx));
      window.R.boot(document.getElementById("react"), s, { sent: () => true, dropped: () => {} });
    }, screen);
    await p.waitForFunction(() => document.querySelector('#react [data-id="bare"]'));
    for (const root of ["#html", "#react"]) {
      const seen = await p.evaluate((root) => {
        const card = (id) => document.querySelector(`${root} .card[data-id="${id}"]`);
        const lined = card("lined");
        const rule = lined.querySelector(":scope > hr.b-card__divider");
        const kids = [...lined.children];
        const c = getComputedStyle(lined);
        const r = rule.getBoundingClientRect();
        const box = lined.getBoundingClientRect();
        const probe = document.createElement("i");
        probe.style.color = "var(--line)";
        lined.append(probe);
        const line = getComputedStyle(probe).color;
        probe.remove();
        return {
          at: kids.indexOf(rule),
          sub: kids.findIndex((k) => k.classList.contains("b-card__subtitle")),
          first: kids.findIndex((k) => k.getAttribute("data-id") === "lined-to"),
          width: r.width,
          inner: box.width - parseFloat(c.paddingLeft) - parseFloat(c.paddingRight) - parseFloat(c.borderLeftWidth) - parseFloat(c.borderRightWidth),
          top: getComputedStyle(rule).borderTopWidth,
          colour: getComputedStyle(rule).borderTopColor,
          line,
          plain: card("plain").querySelectorAll("hr").length,
          bare: card("bare").querySelectorAll("hr").length,
        };
      }, root);
      ok(seen.sub >= 0 && seen.at === seen.sub + 1 && seen.first === seen.at + 1, `${root}: the line sits between the header and the blocks: ${JSON.stringify(seen)}`);
      ok(seen.inner > 0 && Math.abs(seen.width - seen.inner) < 0.5, `${root}: the line runs the card's inner width: ${seen.width} vs ${seen.inner}`);
      strictEqual(seen.top, "1px", root);
      strictEqual(seen.colour, seen.line, `${root}: the line is the theme's border colour`);
      deepStrictEqual([seen.plain, seen.bare], [0, 0], `${root}: no line without divider or without blocks`);
    }
  } finally {
    await browser.close();
  }
});
