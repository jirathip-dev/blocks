import { deepStrictEqual } from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { webkit } from "playwright";

const BASE = "http://blocks.test/";
const at = (p) => new URL(p, import.meta.url);
let browser;
before(async () => (browser = await webkit.launch()));
after(() => browser.close());

async function months(width, px, from, to) {
  const page = await browser.newPage({ viewport: { width, height: 800 } });
  await page.route("**/*", (r) => {
    const p = r.request().url().slice(BASE.length);
    if (p === "") return r.fulfill({ body: "<!doctype html><meta charset=utf-8><link rel=stylesheet href=blocks.css><body><main id=root></main>", contentType: "text/html" });
    if (p === "blocks.js" || p === "blocks.css") return r.fulfill({ body: readFileSync(at(`../dist/${p}`)), contentType: p.endsWith(".css") ? "text/css" : "text/javascript" });
    return r.fulfill({ status: 404 });
  });
  await page.goto(BASE);
  const out = await page.evaluate(
    async ([px, from, to]) => {
      const B = await import(new URL("blocks.js", location.href).href);
      const store = { get: () => (px === null ? null : String(px)), put: () => {} };
      const ctx = { screen: "s", act: async () => true, tap: () => {}, open: new Set(), theme: B.plain, store };
      document.getElementById("root").append(B.render({ type: "timeline", id: "t", from, to, tracks: [{ id: "r", title: "Row", bars: [] }] }, ctx));
      return [...document.querySelectorAll(".tmm>span")].map((s) => {
        const room = s.getBoundingClientRect().right;
        const forms = [...s.querySelectorAll("b>s>i")].map((i) => ({ text: i.textContent, r: i.getBoundingClientRect() }));
        const line = s.querySelector("b").getBoundingClientRect().top;
        const top = forms.findLast((f) => f.r.top === line);
        const fit = forms.filter((f) => f.r.width <= room - f.r.left).map((f) => f.text);
        return { shown: top?.text ?? "", clipped: top ? top.r.right > room : false, longest: fit.at(-1) ?? "" };
      });
    },
    [px, from, to],
  );
  await page.close();
  return out;
}

test("a month label shows its full name, the short name with the year, the short name or nothing, whichever fits, never clipped", async () => {
  for (const [w, px, from, to, want] of [
    [1440, 32, "2026-10-31", "2026-12-02", ["Oct", "November 2026", "Dec 2026"]],
    [1440, 16, "2026-11-27", "2027-01-01", ["Nov 2026", "December 2026", ""]],
    [1440, 4, "2026-09-15", "2027-01-03", ["Sep 2026", "October 2026", "November 2026", "December 2026", ""]],
    [390, null, "2026-11-01", "2026-12-03", ["November 2026", "Dec 2026"]],
  ]) {
    const got = await months(w, px, from, to);
    deepStrictEqual(got.map((m) => m.shown), want, `${w} ${px}`);
    for (const m of got) deepStrictEqual([m.clipped, m.shown], [false, m.longest], `${w} ${px}`);
  }
});
