import { deepStrictEqual, ok } from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { webkit } from "playwright";
import { served } from "./served.ts";

const read = (p) => readFileSync(fileURLToPath(new URL(p, import.meta.url)), "utf8");
const fixture = (k) => JSON.parse(read(`../../fixtures/blocks/${k}.json`));
const HOWS = ["site", "html", "react"];
const SPLIT = (body) => `<div class="b-split" data-detail="panel"><div class="b-part" style="width:64px"></div><div class="b-main"></div><div class="b-detail" id=root>${body}</div></div>`;

let browser;
before(async () => (browser = await webkit.launch()));
after(() => browser.close());

async function page(kind, how, width, wrap = (body) => `<div id=root>${body}</div>`) {
  const b = fixture(kind);
  const p = await served(browser, { viewport: { width, height: 900 }, root: wrap(how === "site" ? read(`../../fixtures/html/${kind}.html`) : "") });
  if (how === "html")
    await p.evaluate(async (b) => {
      const url = "/blocks.js";
      const B = await import(url);
      const memory = new Map();
      const store = { get: (k) => memory.get(k) ?? null, put: (k, v) => void (v === null ? memory.delete(k) : memory.set(k, v)) };
      window.again = () => document.getElementById("root").replaceChildren(B.render(b, { screen: "s", act: async () => true, tap: () => {}, open: new Set(), theme: B.plain, store }));
      window.again();
    }, b);
  if (how === "react") {
    await p.addScriptTag({ url: "/react.js" });
    await p.evaluate((b) => {
      const out = { sent: () => true, dropped: () => {} };
      window.again = () => {
        const root = document.getElementById("root");
        const fresh = document.createElement("div");
        root.replaceChildren(fresh);
        window.R.boot(fresh, b, out);
      };
      window.again();
    }, b);
    await p.waitForSelector(".scr-cols");
  }
  return p;
}

const seen = (p) =>
  p.evaluate(() => {
    const row = document.querySelector(".scr-tabs");
    const main = document.querySelector(".scr-main");
    const side = document.querySelector(".scr-side:not(.start)");
    const [m, s] = [main, side].map((e) => e.getBoundingClientRect());
    return {
      tabs: row?.checkVisibility() ? [...row.querySelectorAll(".scr-tab")].map((t) => [t.textContent, t.querySelector("input").checked, t.getBoundingClientRect().height >= 44]) : null,
      main: main.checkVisibility(),
      side: [...side.children].map((e) => [e.dataset.id, e.checkVisibility()]),
      beside: main.checkVisibility() && side.checkVisibility() && s.left >= m.right,
    };
  });

test("a phone draws a screen's side sections as tabs over it, the main blocks first, one shown at a time, in the site page, HTML and React", async () => {
  for (const how of HOWS) {
    const p = await page("screen-side", how, 390);
    deepStrictEqual(
      await seen(p),
      {
        tabs: [
          ["Lines · 4 of 6", true, true],
          ["Trip", false, true],
          ["Customer", false, true],
        ],
        main: true,
        side: [
          ["trip", false],
          ["customer", false],
        ],
        beside: false,
      },
      how,
    );
    await p.click(".scr-tab:nth-child(3)");
    const picked = await seen(p);
    deepStrictEqual([picked.tabs.map((t) => t[1]), picked.main, picked.side], [[false, false, true], false, [["trip", false], ["customer", true]]], how);
    await p.click(".scr-tab:nth-child(2)");
    deepStrictEqual((await seen(p)).side, [["trip", true], ["customer", false]], how);
    await p.close();
  }
});

test("the picked tab is kept like a fold: drawn again, the screen opens on it in HTML and React", async () => {
  for (const how of ["html", "react"]) {
    const p = await page("screen-side", how, 390);
    await p.click(".scr-tab:nth-child(3)");
    await p.evaluate(() => window.again());
    const again = await seen(p);
    deepStrictEqual([again.tabs.map((t) => t[1]), again.main, again.side], [[false, false, true], false, [["trip", false], ["customer", true]]], how);
    await p.close();
  }
});

test("a wide screen draws no tabs and its side column beside the main blocks, as before", async () => {
  for (const how of HOWS) {
    const p = await page("screen-side", how, 1440);
    deepStrictEqual(await seen(p), { tabs: null, main: true, side: [["trip", true], ["customer", true]], beside: true }, how);
    await p.close();
  }
});

test("side_stack keeps a phone's side sections stacked under the main blocks with no tabs", async () => {
  for (const how of HOWS) {
    const p = await page("screen-rail", how, 390);
    deepStrictEqual(await seen(p), { tabs: null, main: true, side: [["rail-trip", true]], beside: false }, how);
    await p.close();
  }
});

test("in a split's detail panel a 1024 px window draws the side column beside the main blocks, where a standalone screen that narrow draws tabs", async () => {
  for (const how of HOWS) {
    const p = await page("screen-side", how, 1024, SPLIT);
    const width = await p.$eval(".b-detail", (e) => Math.round(e.getBoundingClientRect().width));
    ok(width <= 1024 - 64 - 352 && width >= 560, `${how} ${width}`);
    deepStrictEqual(await seen(p), { tabs: null, main: true, side: [["trip", true], ["customer", true]], beside: true }, how);
    await p.close();
    const alone = await page("screen-side", how, width);
    ok((await seen(alone)).tabs, how);
    await alone.close();
  }
});
