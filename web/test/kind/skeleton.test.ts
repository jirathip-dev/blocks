import { deepStrictEqual, ok, strictEqual } from "node:assert/strict";
import { test } from "node:test";
import { fixture, open } from "./webkit.ts";

const wide = open({ width: 1440, height: 900 });
const phone = open({ width: 390, height: 844 });

const draw = (held, blocks, motion = null) =>
  held.page.evaluate(
    ([blocks, motion]) => {
      const B = window.B;
      const ctx = { screen: "s", act: async () => true, tap: () => {}, open: new Set(), theme: B.plain, store: { get: () => null, put: () => {} } };
      const root = document.getElementById("root");
      root.style.setProperty("--enter", "160ms");
      root.style.removeProperty("--motion");
      if (motion !== null) root.style.setProperty("--motion", motion);
      root.replaceChildren(B.render({ type: "screen", id: "s", blocks }, ctx));
      return [...document.querySelectorAll(".b-skeleton")].map((s) => {
        const bone = s.querySelector(".skb");
        const sheen = getComputedStyle(bone, "::after");
        const shown = (e) => getComputedStyle(e).display !== "none";
        return {
          role: s.getAttribute("role"),
          name: s.getAttribute("aria-label"),
          busy: s.getAttribute("aria-busy"),
          hidden: s.querySelector(".skw").getAttribute("aria-hidden"),
          rows: [...s.querySelectorAll(".skr")].map((r) => [...r.children].filter(shown).length),
          lines: s.querySelectorAll(".skt").length,
          sheen: { display: sheen.display, animation: sheen.animationName, opacity: sheen.opacity },
          fits: s.scrollWidth <= s.clientWidth,
        };
      });
    },
    [blocks, motion],
  );

test("a skeleton is a busy status named Loading… unless labelled, its bones hidden from screen readers", async () => {
  const [text, card, list] = await draw(wide, [fixture("skeleton"), fixture("skeleton-card"), fixture("skeleton-lanes")]);
  deepStrictEqual([text.role, text.name, text.busy, text.hidden], ["status", "Loading…", "true", "true"]);
  strictEqual(card.name, "Loading the build");
  strictEqual(list.name, "Loading lanes");
  deepStrictEqual([text.lines, card.lines, list.rows], [3, 2, [3, 3, 3]]);
});

test("a table skeleton draws a header band and its rows of columns at 1440 px, two columns at 390 px, never overflowing", async () => {
  const [w] = await draw(wide, [fixture("skeleton-runs")]);
  deepStrictEqual(w.rows, [4, 4, 4, 4]);
  const [p] = await draw(phone, [fixture("skeleton-runs")]);
  deepStrictEqual(p.rows, [2, 2, 2, 2]);
  ok(w.fits && p.fits);
});

test("the shimmer sweeps by default, and stops under a still look (motion 0) and under Reduce Motion", async () => {
  const [moving] = await draw(wide, [fixture("skeleton")]);
  deepStrictEqual([moving.sheen.display, moving.sheen.animation, moving.sheen.opacity], ["block", "sk-sweep", "1"]);
  const [still] = await draw(wide, [fixture("skeleton")], "0");
  strictEqual(still.sheen.opacity, "0");
  await wide.page.emulateMedia({ reducedMotion: "reduce" });
  const [reduced] = await draw(wide, [fixture("skeleton")]);
  await wide.page.emulateMedia({ reducedMotion: "no-preference" });
  deepStrictEqual([reduced.sheen.display, reduced.sheen.animation], ["none", "none"]);
});
