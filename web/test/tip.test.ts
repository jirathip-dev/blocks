import { deepStrictEqual, ok, strictEqual } from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { webkit } from "playwright";
import { served } from "./served.ts";

const TIP = JSON.parse(readFileSync(fileURLToPath(new URL("../../fixtures/blocks/hover_card-kook-tip.json", import.meta.url)), "utf8"));
const step = (n) => ({ type: "tool", id: `step-${n}`, name: "Terminal", state: "running", summary: `step ${n} of 5` });
const tip = (o = {}) => ({ ...TIP, ...o });

let browser;
before(async () => (browser = await webkit.launch()));
after(() => browser.close());

async function page(how, b, o = {}) {
  const size = o.phone ? { width: 390, height: 844 } : { width: 1440, height: 900 };
  const root = `<div id=root style="padding-top:${o.top ?? 40}px;padding-inline:${o.left ?? 40}px;--enter:200ms;--ease:ease"></div><button id=elsewhere style="position:fixed;inset:auto 0 0 auto">elsewhere</button>`;
  const p = await served(browser, { viewport: size, hasTouch: !!o.phone, reducedMotion: o.still ? "reduce" : "no-preference", root, ready: (p) => p.clock.install({ time: 0 }) });
  if (how === "html")
    await p.evaluate(async (b) => {
      const url = "/blocks.js";
      const B = await import(url);
      const ctx = { screen: "s", act: async () => true, tap: () => {}, open: new Set(), theme: B.plain, store: { get: () => null, put: () => {} } };
      document.getElementById("root").append(B.render(b, ctx));
    }, b);
  if (how === "react") {
    await p.addScriptTag({ url: "/react.js" });
    await p.evaluate((b) => (window.app = window.R.boot(document.getElementById("root"), { type: "screen", id: "s", title: "Birds", bar: false, blocks: [b] }, { sent: () => true, dropped: () => {} })), b);
  }
  await p.waitForSelector(".hvt");
  await p.clock.pauseAt(60_000);
  return p;
}

const open = (p) => p.evaluate(() => [...document.querySelectorAll(".tpc")].filter((e) => e.matches(":popover-open")).map((e) => e.getAttribute("aria-label")));
const box = (p, sel) => p.evaluate((sel) => JSON.parse(JSON.stringify(document.querySelector(sel).getBoundingClientRect())), sel);
const tap = async (p, sel, phone) => (phone ? p.tap(sel) : p.click(sel));

for (const how of ["html", "react"]) {
  for (const phone of [false, true]) {
    test(`${how}${phone ? " at 390" : ""}: a tap on the anchor springs the tip out under it with its arrow at the anchor, a second tap folds it`, async () => {
      const p = await page(how, tip(), { phone });
      deepStrictEqual(await open(p), []);
      strictEqual(await p.getAttribute(".hvt", "aria-expanded"), "false");
      await tap(p, ".hvt", phone);
      deepStrictEqual(await open(p), ["What Kook is doing"]);
      strictEqual(await p.getAttribute(".hvt", "aria-expanded"), "true");
      strictEqual(await p.getAttribute(".tpc", "data-side"), "bottom");
      const a = await box(p, ".hvt"), c = await box(p, ".tpc"), w = await box(p, ".tpw");
      ok(c.top >= a.bottom, `the tip ${c.top} sits under its anchor ${a.bottom}`);
      ok(c.left >= 0 && c.right <= (phone ? 390 : 1440), "the tip stays on screen");
      ok(Math.abs(w.left + w.width / 2 - (a.left + a.width / 2)) <= 1, `the arrow ${w.left + w.width / 2} points at the anchor's middle ${a.left + a.width / 2}`);
      ok(w.top < c.top, "the arrow sticks out of the tip's top toward the anchor");
      ok(await p.isVisible(".tpc [data-id=kook-step]"), "the tip holds its tool card");
      await tap(p, ".hvt", phone);
      deepStrictEqual(await open(p), []);
      strictEqual(await p.getAttribute(".hvt", "aria-expanded"), "false");
      await p.close();
    });
  }

  test(`${how}: the tip folds away dismiss.after_ms after it opens`, async () => {
    const p = await page(how, tip({ dismiss: { after_ms: 3000 } }));
    await p.click(".hvt");
    await p.clock.runFor(2999);
    deepStrictEqual(await open(p), ["What Kook is doing"]);
    await p.clock.runFor(2);
    deepStrictEqual(await open(p), []);
    await p.close();
  });

  test(`${how}: a tap elsewhere folds the tip, unless dismiss.tap_outside is false`, async () => {
    const p = await page(how, tip());
    await p.click(".hvt");
    await p.click("#elsewhere");
    deepStrictEqual(await open(p), []);
    await p.close();
    const q = await page(how, tip({ dismiss: { tap_outside: false } }));
    await q.click(".hvt");
    await q.click("#elsewhere");
    deepStrictEqual(await open(q), ["What Kook is doing"]);
    await q.click(".hvt");
    deepStrictEqual(await open(q), []);
    await q.close();
  });

  test(`${how}: an anchor near the foot of the screen gets the tip over it, its arrow pointing down`, async () => {
    const p = await page(how, tip(), { top: 820 });
    await p.click(".hvt");
    strictEqual(await p.getAttribute(".tpc", "data-side"), "top");
    const a = await box(p, ".hvt"), c = await box(p, ".tpc"), w = await box(p, ".tpw");
    ok(c.bottom <= a.top, `the tip ${c.bottom} sits over its anchor ${a.top}`);
    ok(w.bottom > c.bottom, "the arrow sticks out of the tip's foot toward the anchor");
    await p.close();
  });

  test(`${how}: under reduced motion the tip fades in with no scale`, async () => {
    const p = await page(how, tip(), { still: true });
    await p.click(".hvt");
    strictEqual(await p.evaluate(() => getComputedStyle(document.querySelector(".tpc")).animationName), "tp-fade");
    await p.close();
    const q = await page(how, tip());
    await q.click(".hvt");
    strictEqual(await q.evaluate(() => getComputedStyle(document.querySelector(".tpc")).animationName), "tp-in");
    await q.close();
  });
}

test("react: an open tip follows its content: new blocks land in it and it stays over its anchor as it grows", async () => {
  const p = await page("react", tip(), { top: 820 });
  await p.click(".hvt");
  const before = await box(p, ".tpc");
  await p.evaluate((b) => window.app.set({ type: "screen", id: "s", title: "Birds", bar: false, blocks: [b] }), tip({ blocks: [1, 2, 3, 4].map(step) }));
  await p.waitForSelector(".tpc [data-id=step-4]");
  await p.clock.runFor(100);
  deepStrictEqual(await open(p), ["What Kook is doing"]);
  const a = await box(p, ".hvt"), c = await box(p, ".tpc");
  ok(c.height > before.height, "the tip grew with its blocks");
  ok(c.bottom <= a.top, `the grown tip ${c.bottom} still sits over its anchor ${a.top}`);
  await p.close();
});
