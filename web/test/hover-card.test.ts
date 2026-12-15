import { deepStrictEqual, ok, strictEqual } from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { webkit } from "playwright";
import { served } from "./served.ts";
import { placed } from "../src/hover.ts";

const at = (p) => fileURLToPath(new URL(p, import.meta.url));
const read = (p) => readFileSync(at(p), "utf8");
const CARD = JSON.parse(read("../../fixtures/blocks/hover_card.json"));
const card = (id, title, trigger = { type: "row", id: `${id}-t`, title }) => ({ ...CARD, id, title, trigger, blocks: [{ type: "text", id: `${id}-b`, markdown: `About ${title}` }] });
const NAV = card("nav", "Lane 7", { type: "row", id: "nav-t", title: "Lane 7", tap: { action: "open-lane" } });

let browser;
before(async () => (browser = await webkit.launch()));
after(() => browser.close());

async function page(how, cards, o = {}) {
  const size = o.phone ? { width: 390, height: 844 } : { width: 1440, height: 900 };
  const body = how === "site" ? read("../../fixtures/html/hover_card.html") : "";
  const root = `<div id=root style="padding-top:${o.top ?? 40}px">${body}</div>`;
  const p = await served(browser, { viewport: size, hasTouch: !!o.phone, root, ready: (p) => p.clock.install({ time: 0 }) });
  await p.evaluate(() => (window.taps = []));
  if (how === "html")
    await p.evaluate(async (bs) => {
      const url = "/blocks.js";
      const B = await import(url);
      const ctx = { screen: "s", act: async (a) => (window.taps.push(a.action), true), tap: (t) => t.action && window.taps.push(t.action), open: new Set(), theme: B.plain, store: { get: () => null, put: () => {} } };
      for (const b of bs) document.getElementById("root").append(B.render(b, ctx));
    }, cards);
  if (how === "react") {
    await p.addScriptTag({ url: "/react.js" });
    await p.evaluate((bs) => window.R.boot(document.getElementById("root"), { type: "screen", id: "s", title: "Queue", bar: false, blocks: bs }, { sent: (a) => (window.taps.push(a.action), true), dropped: () => {} }), cards);
  }
  if (how !== "site") await p.waitForSelector(".hvt");
  await p.clock.pauseAt(60_000);
  return p;
}

const open = (p) => p.evaluate(() => [...document.querySelectorAll(".hvc")].filter((e) => e.matches(":popover-open")).map((e) => e.getAttribute("aria-label")));
const box = (p, sel) => p.evaluate((sel) => JSON.parse(JSON.stringify(document.querySelector(sel).getBoundingClientRect())), sel);

for (const how of ["html", "react"]) {
  test(`${how}: a hover card opens 300 ms after the pointer rests, stays open across the bridge and closes 150 ms after it leaves`, async () => {
    const p = await page(how, [card("a", "PR #1148")]);
    await p.hover(".hvt");
    await p.clock.runFor(299);
    deepStrictEqual(await open(p), []);
    await p.clock.runFor(2);
    deepStrictEqual(await open(p), ["PR #1148"]);
    strictEqual(await p.getAttribute(".hvt", "aria-expanded"), "true");
    await p.hover(".hvc");
    await p.clock.runFor(1000);
    deepStrictEqual(await open(p), ["PR #1148"]);
    await p.mouse.move(1400, 880);
    await p.clock.runFor(149);
    deepStrictEqual(await open(p), ["PR #1148"]);
    await p.clock.runFor(2);
    deepStrictEqual(await open(p), []);
    strictEqual(await p.getAttribute(".hvt", "aria-expanded"), "false");
    await p.close();
  });

  test(`${how}: a pointer that passes over a trigger in under 300 ms opens nothing, and the next card opens at once while one is open`, async () => {
    const p = await page(how, [card("a", "PR #1148"), card("b", "Issue #1025")]);
    await p.hover(".b-hover_card[data-id=a] .hvt");
    await p.clock.runFor(200);
    await p.mouse.move(1400, 880);
    await p.clock.runFor(1000);
    deepStrictEqual(await open(p), []);
    await p.hover(".b-hover_card[data-id=a] .hvt");
    await p.clock.runFor(300);
    deepStrictEqual(await open(p), ["PR #1148"]);
    await p.hover(".b-hover_card[data-id=b] .hvt");
    await p.clock.runFor(1);
    deepStrictEqual(await open(p), ["Issue #1025"]);
    await p.close();
  });

  test(`${how}: keyboard focus opens a hover card, Tab walks into it and Escape closes it with the focus back on the trigger`, async () => {
    const p = await page(how, [card("a", "PR #1148")]);
    await p.keyboard.press("Tab");
    strictEqual(await p.evaluate(() => document.activeElement.closest(".hvt") !== null), true);
    await p.clock.runFor(300);
    deepStrictEqual(await open(p), ["PR #1148"]);
    await p.keyboard.press("Alt+Tab");
    strictEqual(await p.evaluate(() => document.activeElement.closest(".hvc") !== null), true);
    deepStrictEqual(await open(p), ["PR #1148"]);
    await p.keyboard.press("Escape");
    deepStrictEqual(await open(p), []);
    strictEqual(await p.evaluate(() => document.activeElement.closest(".hvt") !== null), true);
    await p.close();
  });

  test(`${how}: a hover card flips above a trigger at the viewport's bottom edge and stays inside it`, async () => {
    const p = await page(how, [card("a", "PR #1148")], { top: 840 });
    await p.hover(".hvt");
    await p.clock.runFor(300);
    const [t, c] = [await box(p, ".hvt"), await box(p, ".hvc")];
    strictEqual(await p.getAttribute(".hvc", "data-side"), "top");
    ok(c.bottom <= t.top, `card ${c.bottom} over trigger ${t.top}`);
    ok(c.top >= 0 && c.bottom <= 900 && c.left >= 0 && c.right <= 1440, JSON.stringify(c));
    await p.evaluate(() => dispatchEvent(new Event("scroll")));
    deepStrictEqual(await open(p), []);
    await p.close();
  });

  test(`${how}: on a phone a tap opens a bottom sheet, and a trigger that taps through keeps its tap with a preview button beside it`, async () => {
    const p = await page(how, [card("a", "PR #1148"), NAV], { phone: true });
    await p.tap(".b-hover_card[data-id=a] .hvt");
    deepStrictEqual(await open(p), ["PR #1148"]);
    const sheet = await box(p, ".b-hover_card[data-id=a] .hvc");
    ok(Math.abs(sheet.bottom - 844) <= 1 && Math.abs(sheet.width - 390) <= 1, JSON.stringify(sheet));
    await p.tap(".b-hover_card[data-id=a] .hvx");
    deepStrictEqual(await open(p), []);
    strictEqual(await p.locator(".b-hover_card[data-id=a] .hvp").count(), 0);
    await p.tap(".b-hover_card[data-id=nav] .hvt");
    deepStrictEqual(await open(p), []);
    deepStrictEqual([...new Set(await p.evaluate(() => window.taps))], ["open-lane"]);
    const pv = await box(p, ".b-hover_card[data-id=nav] .hvp");
    ok(pv.width >= 44 && pv.height >= 44, JSON.stringify(pv));
    strictEqual(await p.getAttribute(".b-hover_card[data-id=nav] .hvp", "aria-label"), "Preview Lane 7");
    await p.tap(".b-hover_card[data-id=nav] .hvp");
    deepStrictEqual(await open(p), ["Lane 7"]);
    await p.close();
  });
}

test("site: the static hover card is a closed dialog popover after its trigger, with no preview button for a trigger that does not tap through", async () => {
  const p = await page("site", [], { phone: true });
  strictEqual(await p.getAttribute(".hvc", "role"), "dialog");
  strictEqual(await p.getAttribute(".hvt", "aria-haspopup"), "dialog");
  deepStrictEqual(await open(p), []);
  strictEqual(await p.locator(".hvp").count(), 0);
  await p.close();
});

test("placed flips each side that does not fit and keeps the card inside the viewport", () => {
  const t = { x: 100, y: 850, w: 80, h: 20 };
  deepStrictEqual(placed(t, 300, 200, 1440, 900, "auto", false, 8, 12), { x: 100, y: 642, side: "top" });
  deepStrictEqual(placed({ ...t, y: 10 }, 300, 200, 1440, 900, "top", false, 8, 12), { x: 100, y: 38, side: "bottom" });
  deepStrictEqual(placed({ ...t, x: 1400 }, 300, 200, 1440, 900, "end", false, 8, 12), { x: 1092, y: 688, side: "start" });
  deepStrictEqual(placed({ ...t, x: 1400 }, 300, 200, 1440, 900, "auto", true, 8, 12), { x: 1128, y: 642, side: "top" });
  deepStrictEqual(placed({ x: 10, y: 10, w: 40, h: 20 }, 300, 200, 390, 844, "auto", false, 8, 12), { x: 12, y: 38, side: "bottom" });
});
