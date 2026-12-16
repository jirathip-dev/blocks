import { deepStrictEqual, ok, strictEqual } from "node:assert/strict";
import { after, before, test } from "node:test";
import { webkit } from "playwright";
import { served } from "./served.ts";

const at = (compact, wide = compact) => ({ compact, wide });
const scr = (id, place) => ({ type: "screen", id, source: "core", path: `/screens/${id}`, label: id, place, transition: "push" });
const layout = {
  format: 1,
  root: {
    type: "nav",
    id: "root",
    place: at("inline"),
    transition: "push",
    config: { home: "work" },
    slots: {
      side: [scr("side", at("menu", "column"))],
      main: [scr("inbox", at("panel")), scr("work", at("panel"))],
      detail: [scr("detail", at("push", "panel"))],
    },
  },
};

function app(l) {
  const link = (label, href, icon) => ({ label, href, icon });
  const rows = Array.from({ length: 40 }, (_, i) => ({ type: "row", id: `r${i}`, title: `Item ${i}`, tap: { sheet: i % 2 ? "/screens/pr" : "/screens/thread" } }));
  const lines = Array.from({ length: 40 }, (_, i) => ({ type: "text", id: `t${i}`, markdown: `Line ${i} of the conversation.` }));
  const nav = {
    type: "nav",
    id: "nav",
    label: "desk",
    pinned: true,
    phone: "labelled",
    groups: [{ links: [link("Inbox", "#inbox", "✉"), link("Work", "#work", "◈")] }, { title: "Recent threads", links: [link("Fix it", "#inbox~/screens/thread", "✉")] }],
  };
  const screens = {
    "/screens/side": { type: "screen", id: "side", title: "Side", bar: false, blocks: [nav] },
    "/screens/inbox": { type: "screen", id: "inbox", title: "Inbox", blocks: rows },
    "/screens/work": { type: "screen", id: "work", title: "Work", blocks: rows },
    "/screens/thread": {
      type: "screen",
      id: "thread",
      title: "Thread",
      blocks: [
        ...lines,
        {
          type: "composer",
          id: "say",
          action: "say",
          placeholder: "message",
          chips: [
            { name: "model", cur: "opus", all: ["opus", "sonnet"] },
            { name: "effort", cur: "high", all: ["low", "high"] },
          ],
        },
      ],
    },
    "/screens/pr": { type: "screen", id: "pr", title: "PR", blocks: lines, footer: { title: "3 files", actions: [{ label: "Close", action: "close" }], primary: { label: "Merge", action: "merge" } } },
  };
  const core = { open: (path, f) => f(screens[path]), close() {}, act: async () => ({}) };
  window.B.mount({ root: document.getElementById("root"), layout: l, sources: { core }, store: { get: () => null, put: () => {} } });
}

let browser;
before(async () => (browser = await webkit.launch()));
after(() => browser.close());

async function open(width, height, hash) {
  const p = await served(browser, { viewport: { width, height }, ready: (p) => p.addInitScript((h) => (location.hash = h), hash) });
  await p.evaluate(async () => {
    const url = "/blocks.js";
    window.B = await import(url);
  });
  await p.evaluate(app, layout);
  return p;
}

const box = (p, q) =>
  p.$eval(q, (e) => {
    const r = e.getBoundingClientRect();
    return { top: Math.round(r.top), bottom: Math.round(r.bottom), height: Math.round(r.height) };
  });
const current = (p) => p.$$eval('.b-split>.b-part a[aria-current="page"]', (as) => as.filter((a) => a.checkVisibility()).map((a) => a.querySelector(".sdl")?.textContent));

test("with a detail in the hash the side nav still marks the matching link current, wide in its panel and compact in its tab bar", async () => {
  for (const [w, h] of [
    [1440, 900],
    [390, 844],
  ]) {
    for (const hash of ["#work", "#work~/screens/thread", "#inbox~/screens/pr"]) {
      const p = await open(w, h, hash);
      deepStrictEqual(await current(p), [hash.startsWith("#work") ? "Work" : "Inbox"], `${w} ${hash}`);
      await p.close();
    }
  }
});

test("at 390 a side screen holding only the labelled tab bar takes no height: the list starts where the side screen does", async () => {
  const p = await open(390, 844, "#work");
  const side = await box(p, ".b-split>.b-part");
  strictEqual(side.height, 0);
  strictEqual((await box(p, ".b-split>.b-main")).top, side.top);
  await p.close();
});

test("at 390 a pushed detail's trailing composer and its screen footer sit wholly above the bottom nav, scrolled to the top and to the end", async () => {
  for (const [hash, q] of [
    ["#work~/screens/thread", ".b-detail .cmp"],
    ["#work~/screens/pr", ".b-detail .scr-foot"],
  ]) {
    const p = await open(390, 844, hash);
    strictEqual(await p.$eval(".b-split", (e) => e.dataset.detail), "push");
    for (const y of [0, 1e6]) {
      await p.evaluate((y) => scrollTo(0, y), y);
      const [bar, it] = [await box(p, ".sdtb"), await box(p, q)];
      ok(it.bottom <= bar.top && it.top < bar.top && it.height > 0, `${hash} at ${y}: ${JSON.stringify({ bar, it })}`);
    }
    await p.close();
  }
});

test("at 1440 the page is 900 px tall, the detail panel and the list each scroll on their own, and the composer and footer sit at the panel's foot", async () => {
  for (const [hash, q] of [
    ["#work~/screens/thread", ".b-detail .cmp"],
    ["#work~/screens/pr", ".b-detail .scr-foot"],
  ]) {
    const p = await open(1440, 900, hash);
    strictEqual(await p.$eval(".b-split", (e) => e.dataset.detail), "panel");
    strictEqual(await p.evaluate(() => document.documentElement.scrollHeight), 900, hash);
    strictEqual((await box(p, q)).bottom, 900, `${hash} pinned at the foot`);
    const first = () => Promise.all([box(p, '.b-main [data-id="r0"]'), box(p, '.b-detail [data-id="t0"]')]);
    const [row, line] = await first();
    await p.mouse.move(1200, 450);
    await p.mouse.wheel(0, 600);
    await p.waitForFunction((t) => document.querySelector('.b-detail [data-id="t0"]').getBoundingClientRect().top < t, line.top);
    deepStrictEqual((await first())[0], row, `${hash}: the list stays where it was while the detail scrolls`);
    strictEqual((await box(p, q)).bottom, 900, `${hash} still at the foot`);
    const moved = (await first())[1];
    await p.mouse.move(400, 450);
    await p.mouse.wheel(0, 600);
    await p.waitForFunction((t) => document.querySelector('.b-main [data-id="r0"]').getBoundingClientRect().top < t, row.top);
    deepStrictEqual((await first())[1], moved, `${hash}: the detail stays where it was while the list scrolls`);
    const [bar, top] = await Promise.all([box(p, ".b-main .tabh"), box(p, ".b-main")]);
    strictEqual(bar.top, top.top, `${hash}: the list's sticky bar sits at the list's top`);
    await p.close();
  }
});
