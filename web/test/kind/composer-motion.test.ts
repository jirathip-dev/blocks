import { deepStrictEqual, ok, strictEqual } from "node:assert/strict";
import { test } from "node:test";
import { defaultStyle } from "../../src/gen/schemes.ts";
import { fixture, open } from "./webkit.ts";

const web = open({ width: 390, height: 844 });

const draw = (block) =>
  web.page.evaluate(([block, style]) => {
    for (const [k, v] of Object.entries(style)) document.documentElement.style.setProperty(k, v);
    const B = window.B;
    const store = { get: () => null, put: () => {} };
    const ctx = { screen: "s", act: async () => true, tap: () => {}, open: new Set(), theme: B.plain, store, file: async () => ({ id: "f" }) };
    document.getElementById("root").replaceChildren(B.render({ type: "screen", id: "s", blocks: [block] }, ctx));
  }, [block, defaultStyle]);

const look = () =>
  web.page.evaluate(() => {
    const q = (s) => document.querySelector(s);
    const size = (e) => [Math.round(e.getBoundingClientRect().width), Math.round(e.getBoundingClientRect().height)];
    const go = q(".cpg");
    return {
      targets: [...document.querySelectorAll(".cpr>button")].map(size),
      pill: Math.round(q(".cpr").getBoundingClientRect().height),
      go: [...go.children].map((s) => ({ moves: getComputedStyle(s).transitionProperty, secs: getComputedStyle(s).transitionDuration })),
    };
  });

const menu = () =>
  web.page.evaluate(async () => {
    const more = document.querySelector(".cpa.mnb");
    const pop = document.querySelector(".mnu");
    const toggled = () => new Promise((r) => pop.addEventListener("toggle", r, { once: true }));
    const opening = toggled();
    more.click();
    await opening;
    const opened = { open: pop.matches(":popover-open"), expanded: more.getAttribute("aria-expanded"), name: more.getAttribute("aria-label"), focus: document.activeElement.textContent, grow: getComputedStyle(pop).animationName, origin: getComputedStyle(pop).transformOrigin, plus: getComputedStyle(more.firstElementChild).transitionProperty };
    const closing = toggled();
    pop.hidePopover();
    await closing;
    return { ...opened, closed: more.getAttribute("aria-label") };
  });

test("at 390 the pill's +, mic and call are 44 px targets in a pill about 52 px tall", async () => {
  await web.page.emulateMedia({ reducedMotion: "no-preference" });
  await draw(fixture("composer-pill"));
  const l = await look();
  strictEqual(l.targets.length, 3);
  for (const [w, h] of l.targets) ok(w >= 44 && h >= 44, JSON.stringify(l.targets));
  ok(l.pill >= 52 && l.pill <= 56, String(l.pill));
});

test("call and send cross-fade and scale on one button, and reduced motion swaps them with no movement", async () => {
  await web.page.emulateMedia({ reducedMotion: "no-preference" });
  await draw(fixture("composer-pill"));
  deepStrictEqual((await look()).go.map((g) => g.moves), ["transform, opacity", "transform, opacity"]);
  await web.page.emulateMedia({ reducedMotion: "reduce" });
  await draw(fixture("composer-pill"));
  deepStrictEqual((await look()).go.map((g) => g.moves), ["none", "none"]);
});

test("+ grows its menu from its own corner and turns into close; reduced motion fades it at full size", async () => {
  await web.page.emulateMedia({ reducedMotion: "no-preference" });
  await draw(fixture("composer-pill"));
  const m = await menu();
  deepStrictEqual([m.open, m.expanded, m.name, m.focus, m.grow, m.plus, m.closed], [true, "true", "Close", "Photo", "cpm-grow", "transform", "More"]);
  ok(m.origin.startsWith("0px"), m.origin);
  await web.page.emulateMedia({ reducedMotion: "reduce" });
  await draw(fixture("composer-pill"));
  const r = await menu();
  deepStrictEqual([r.open, r.grow, r.plus], [true, "b-enter", "none"]);
});

test("with no room above the lone pill, + opens its menu below with every item on screen", async () => {
  await web.page.emulateMedia({ reducedMotion: "reduce" });
  await draw(fixture("composer-pill"));
  const items = await web.page.evaluate(async () => {
    const pop = document.querySelector(".mnu");
    const opened = new Promise((r) => pop.addEventListener("toggle", r, { once: true }));
    document.querySelector(".cpa.mnb").click();
    await opened;
    const pill = document.querySelector(".cpr").getBoundingClientRect().bottom;
    return [...pop.querySelectorAll(".mni")].map((i) => {
      const b = i.getBoundingClientRect();
      return { name: i.textContent, h: Math.round(b.height), below: b.top >= pill, onScreen: b.bottom <= innerHeight };
    });
  });
  deepStrictEqual(items.map((i) => i.name), ["Photo", "File", "Poll"]);
  for (const i of items) ok(i.h >= 44 && i.below && i.onScreen, JSON.stringify(items));
});
