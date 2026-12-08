import { deepStrictEqual, ok, strictEqual } from "node:assert/strict";
import { test } from "node:test";
import { webkit } from "playwright";
import { fixture, paired } from "./pair.ts";

const screen = fixture("row-bar");

const measure = (root) => {
  const colour = (at, v) => {
    const probe = document.createElement("i");
    probe.style.color = v;
    at.append(probe);
    const c = getComputedStyle(probe).color;
    probe.remove();
    return c;
  };
  const tick = (bar) => {
    const v = getComputedStyle(bar).getPropertyValue("--tk").trim();
    return v === "transparent" ? "none" : colour(bar, v);
  };
  const one = (id) => {
    const row = document.querySelector(`${root} [data-id="${id}"]`);
    const main = row.querySelector(".rm");
    const bar = main.querySelector(":scope > .rpg");
    if (!bar) return { id, bar: false, count: row.querySelectorAll('[role="progressbar"]').length };
    const r = bar.getBoundingClientRect();
    const above = bar.previousElementSibling.getBoundingClientRect();
    const value = row.querySelector(".rv")?.getBoundingClientRect();
    return {
      id,
      bar: true,
      last: main.lastElementChild === bar,
      text: bar.textContent,
      h: r.height,
      gap: Math.round(r.top - above.bottom),
      left: Math.round(r.left - main.querySelector(".rt").getBoundingClientRect().left),
      right: Math.round(main.getBoundingClientRect().right - r.right),
      clear: value ? r.right <= value.left : true,
      fill: Math.round((bar.firstElementChild.getBoundingClientRect().width / r.width) * 100),
      now: bar.getAttribute("aria-valuenow"),
      name: bar.getAttribute("aria-label"),
      tick: tick(bar),
      focus: bar.tabIndex,
    };
  };
  const ids = ["plain", "done", "warn", "idle", "over", "bare", "fit", "long", "none"];
  return {
    cases: ids.map(one),
    many: document.querySelectorAll(`${root} [data-id="many"] .rpg`).length,
    tones: { g: colour(document.body, "var(--g)"), a: colour(document.body, "var(--a)"), r: colour(document.body, "var(--r)") },
  };
};

const check = (root, seen) => {
  const by = Object.fromEntries(seen.cases.map((c) => [c.id, c]));
  for (const c of seen.cases.filter((c) => c.bar)) {
    ok(c.last, `${root} ${c.id}: the bar is the text column's last part`);
    strictEqual(c.text, "", `${root} ${c.id}: the bar draws no text`);
    strictEqual(c.h, 4, `${root} ${c.id}: a 4px track`);
    strictEqual(c.gap, 6, `${root} ${c.id}: 6px under the line above it`);
    strictEqual(c.left, 0, `${root} ${c.id}: starts at the title`);
    strictEqual(c.right, 0, `${root} ${c.id}: runs to the text column's end`);
    ok(c.clear, `${root} ${c.id}: ends before the value`);
    strictEqual(c.focus, -1, `${root} ${c.id}: takes no focus`);
  }
  deepStrictEqual(
    ["plain", "done", "warn", "idle", "over", "bare"].map((id) => [id, by[id].fill, by[id].now, by[id].tick]),
    [
      ["plain", 40, "40", "none"],
      ["done", 100, "100", seen.tones.g],
      ["warn", 28, "28", seen.tones.a],
      ["idle", 0, "0", "none"],
      ["over", 100, "100", seen.tones.g],
      ["bare", 62, "62", "none"],
    ],
    `${root}: fill by value clamped to 100, a tick only in a tone and above 0`,
  );
  strictEqual(by.fit.tick, seen.tones.r, root);
  strictEqual(by.long.name, "Long progress", root);
  deepStrictEqual([by.none.bar, by.none.count], [false, 0], `${root}: no bar without one`);
  strictEqual(seen.many, 8, `${root}: eight bars in one list`);
};

test("a row's bar draws a 4px textless progressbar 6px under its title and subtitle across its text column, its fill by value and a tick only in a tone, in HTML and React", async () => {
  const browser = await webkit.launch();
  try {
    const p = await paired(browser);
    await p.evaluate((s) => {
      const ctx = { screen: s.id, act: async () => true, tap: () => {}, open: new Set(), theme: window.H.plain, store: { get: () => null, put: () => {} }, held: new Map() };
      document.getElementById("html").replaceChildren(window.H.render(s, ctx));
      window.R.boot(document.getElementById("react"), s, { sent: () => true, dropped: () => {} });
    }, screen);
    await p.waitForFunction(() => document.querySelector('#react [data-id="epic-8"] .rpg'));
    for (const root of ["#html", "#react"]) check(root, await p.evaluate(measure, root));
  } finally {
    await browser.close();
  }
});
