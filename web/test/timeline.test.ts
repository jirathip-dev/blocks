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

test("categorical series bars draw distinct colours in light and dark modes and stack multi-group bands", async () => {
  const probe = async (scheme) => {
    const page = await browser.newPage({ viewport: { width: 1200, height: 600 }, colorScheme: scheme });
    await page.route("**/*", (r) => {
      const p = r.request().url().slice(BASE.length);
      if (p === "") return r.fulfill({ body: "<!doctype html><meta charset=utf-8><link rel=stylesheet href=blocks.css><body><main id=root></main>", contentType: "text/html" });
      if (p === "blocks.js" || p === "core.js" || p === "blocks.css") return r.fulfill({ body: readFileSync(at(`../dist/${p}`)), contentType: p.endsWith(".css") ? "text/css" : "text/javascript" });
      return r.fulfill({ status: 404 });
    });
    await page.goto(BASE);
    const res = await page.evaluate(async (mode) => {
      const [B, C] = await Promise.all([import(new URL("blocks.js", location.href).href), import(new URL("core.js", location.href).href)]);
      const style = document.createElement("style");
      style.textContent = C.css(C.defaultPair[mode]);
      document.head.append(style);
      const ctx = { screen: "s", act: async () => true, tap: () => {}, open: new Set(), theme: B.plain, store: { get: () => null, put: () => {} } };
      const block = {
        type: "timeline",
        id: "t",
        from: "2026-12-01",
        to: "2026-12-10",
        tracks: [
          { id: "r0", title: "By index", bars: [{ id: "b0", start: "2026-12-01", end: "2026-12-03", label: "Zero", series: 0 }, { id: "b1", start: "2026-12-04", end: "2026-12-06", label: "Wrap", series: 12 }] },
          { id: "r1", title: "By name", bars: [{ id: "b2", start: "2026-12-01", end: "2026-12-04", label: "Rose", series: "rose", tone: "bad" }, { id: "b3", start: "2026-12-05", end: "2026-12-08", label: "Fallback", series: "mystery", tone: "ok" }] },
          { id: "r2", title: "Stacked", bars: [{ id: "b4", start: "2026-12-01", end: "2026-12-08", label: "Multi", series: ["blue", 4, "purple"] }] },
        ],
      };
      document.getElementById("root").append(B.render(block, ctx));
      return [...document.querySelectorAll(".tmb")].map((el) => {
        const cs = getComputedStyle(el);
        const bands = [...el.querySelectorAll(".tmbg>i")].map((i) => {
          const s = getComputedStyle(i);
          return { border: s.borderLeftColor, bg: s.backgroundColor, h: i.getBoundingClientRect().height };
        });
        return { cls: el.className, border: cs.borderTopColor, bg: cs.backgroundColor, bands };
      });
    }, scheme);
    await page.close();
    return res;
  };
  const [light, dark] = [await probe("light"), await probe("dark")];
  for (const bars of [light, dark]) {
    deepStrictEqual(bars[0].cls, "tmb cat");
    deepStrictEqual(bars[0].border, bars[1].border);
    deepStrictEqual(bars[0].bg, bars[1].bg);
    deepStrictEqual(bars[2].cls, "tmb cat");
    deepStrictEqual(bars[2].border === bars[0].border, false);
    deepStrictEqual(bars[3].cls, "tmb ok");
    deepStrictEqual(bars[4].cls, "tmb cats");
    deepStrictEqual(bars[4].bands.length, 3);
    deepStrictEqual(new Set(bars[4].bands.map((b) => b.border)).size, 3);
    for (const band of bars[4].bands) deepStrictEqual(band.h > 4, true);
  }
  deepStrictEqual(light[0].border === dark[0].border, false);
  deepStrictEqual(light[2].border === dark[2].border, false);
  deepStrictEqual(light[4].bands[1].border === dark[4].bands[1].border, false);
});
