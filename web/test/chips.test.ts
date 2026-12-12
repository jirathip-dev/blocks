import { deepStrictEqual, ok, strictEqual } from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { webkit } from "playwright";
import { reactJs } from "../shot/shot.ts";

const read = (p) => readFileSync(fileURLToPath(new URL(p, import.meta.url)), "utf8");
const ROW = JSON.parse(read("../../fixtures/blocks/row-chips.json"));
const BASE = "http://blocks.test/";

let browser;
before(async () => (browser = await webkit.launch()));
after(() => browser.close());

async function page(size, how, scheme = "light") {
  const [width, height] = size.split("x").map(Number);
  const p = await browser.newPage({ viewport: { width, height }, colorScheme: scheme });
  await p.route("**/*", (r) => {
    const f = r.request().url().slice(BASE.length);
    if (f === "") return r.fulfill({ body: "<!doctype html><meta charset=utf-8><link rel=stylesheet href=/blocks.css><link rel=stylesheet href=/default.css><body><div id=root></div>", contentType: "text/html" });
    if (f === "default.css") return r.fulfill({ body: read("../../fixtures/css/default.css"), contentType: "text/css" });
    if (f === "react.js") return r.fulfill({ body: reactJs(), contentType: "text/javascript" });
    return r.fulfill({ body: read(`../dist/${f}`), contentType: f.endsWith(".css") ? "text/css" : "text/javascript" });
  });
  await p.goto(BASE);
  await p.evaluate(() => (window.sent = []));
  if (how === "html")
    await p.evaluate(async (b) => {
      const url = "/blocks.js";
      const B = await import(url);
      const tap = (t) => window.sent.push(t.action ?? t.url);
      const ctx = { screen: "s", act: async () => true, tap, open: new Set(), theme: B.plain, store: { get: () => null, put: () => {} } };
      document.getElementById("root").append(B.render(b, ctx));
    }, ROW);
  else {
    await p.addScriptTag({ url: "/react.js" });
    await p.evaluate((b) => window.R.boot(document.getElementById("root"), b, { sent: (a) => (window.sent.push(a.action), true), dropped: () => {} }), ROW);
    await p.waitForSelector(".tgp");
  }
  return p;
}

const chips = (p) =>
  p.$$eval(".b-row__chip", (all) => {
    const rgb = (s) => (s.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number);
    const lum = (c) => c.map((v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
    const sub = document.querySelector(".b-row__subtitle").getBoundingClientRect();
    return all.map((e) => {
      const r = e.getBoundingClientRect();
      const s = getComputedStyle(e);
      const [a, b] = [lum(rgb(s.color)), lum(rgb(s.backgroundColor))];
      const hits = [-21, 0, 21].map((dy) => document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2 + dy)?.closest(".b-row__chip") === e);
      return { text: e.textContent, tag: e.tagName, under: r.top >= sub.bottom - 1, ratio: (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05), filled: s.backgroundColor, hits };
    });
  });

test("a row's chips wrap under its subtitle, a tap on one runs that chip's tap and not the row's, and a tap on the row still runs the row's, in HTML and React at 390 and 1440", async () => {
  for (const how of ["html", "react"])
    for (const size of ["390x844", "1440x900"]) {
      const at = `${how} ${size}`;
      const p = await page(size, how);
      const seen = await chips(p);
      deepStrictEqual(
        seen.map((c) => [c.text, c.tag, c.under]),
        [
          ["⛓#49", "A", true],
          ["⛓shop-api#12", "A", true],
          ["bug", "BUTTON", true],
          ["ui", "BUTTON", true],
        ],
        at,
      );
      await p.click("text=bug");
      await p.click("text=ui");
      deepStrictEqual(await p.evaluate(() => window.sent.splice(0)), ["filter-bug", "filter-ui"], at);
      await p.click(".b-row__title");
      deepStrictEqual(await p.evaluate(() => window.sent.splice(0)), ["open-issue"], at);
      await p.close();
    }
});

test("a chip's hex colour fills it with its text in the scheme's light or dark end, whichever reads, in light and dark", async () => {
  for (const how of ["html", "react"])
    for (const scheme of ["light", "dark"]) {
      const p = await page("390x844", how, scheme);
      const [bug, ui] = (await chips(p)).slice(2);
      deepStrictEqual([bug.filled, ui.filled], ["rgb(215, 58, 74)", "rgb(83, 25, 231)"], `${how} ${scheme}`);
      ok(bug.ratio >= 3.8 && ui.ratio >= 4.5, `${how} ${scheme}: ${bug.ratio} ${ui.ratio}`);
      await p.close();
    }
});

test("a tappable chip on a phone answers a tap 44 px tall though it draws smaller", async () => {
  for (const how of ["html", "react"]) {
    const p = await page("390x844", how);
    for (const c of await chips(p)) deepStrictEqual(c.hits, [true, true, true], `${how} ${c.text}`);
    strictEqual(await p.$eval(".b-row__chip", (e) => e.getBoundingClientRect().height < 44), true, how);
    await p.close();
  }
});
