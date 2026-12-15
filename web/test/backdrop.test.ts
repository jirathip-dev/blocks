import { deepStrictEqual, ok, strictEqual } from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { webkit } from "playwright";
import { shot } from "../shot/shot.ts";
import { served } from "./served.ts";

const fixture = (n) => JSON.parse(readFileSync(fileURLToPath(new URL(`../../fixtures/blocks/${n}.json`, import.meta.url)), "utf8"));
const FLOCK = fixture("section-backdrop");
const SCREEN = { type: "screen", id: "s", blocks: [FLOCK] };

let browser;
before(async () => (browser = await webkit.launch()));
after(() => browser.close());

async function open(reduced: boolean) {
  const p = await served(browser, { viewport: { width: 1440, height: 900 }, reducedMotion: reduced ? "reduce" : "no-preference", root: '<div id=root style="padding-bottom:200vh"></div>', ready: (p) => p.clock.install({ time: 0 }) });
  await p.evaluate(async (s) => {
    const url = "/blocks.js";
    const B = await import(url);
    const ctx = { screen: "s", act: async () => true, tap: () => {}, open: new Set(), theme: B.plain, store: { get: () => null, put: () => {} } };
    document.getElementById("root").append(B.render(s, ctx));
  }, SCREEN);
  await p.waitForFunction(() => Array.from(document.images).every((i) => i.complete && i.naturalWidth > 0));
  await p.clock.runFor(100);
  return p;
}

const where = (p) =>
  p.evaluate(() => {
    const holder = document.querySelector("#backdrop-hero").getBoundingClientRect();
    const box = (e) => e.getBoundingClientRect();
    const resting = Array.from(document.querySelectorAll("#backdrop-hero > .bd > .bd-i:not([data-land])"), (e) => {
      const r = box(e);
      const at = (k) => Number(getComputedStyle(e).getPropertyValue(k));
      return { dx: r.left + r.width / 2 - holder.left - (at("--x") / 100) * holder.width, dy: r.top + r.height / 2 - holder.top - (at("--y") / 100) * holder.height };
    });
    const landed = Array.from(document.querySelectorAll(".bd-perch > .bd-f"), (f) => {
      const t = f.closest("[data-id]");
      const turned = f.style.transform;
      f.style.transform = "none";
      const [r, tr] = [box(f), box(t)];
      f.style.transform = turned;
      const lx = Number(getComputedStyle(f).getPropertyValue("--lx"));
      let clip = null;
      for (let a = f.parentElement; a && a !== document.documentElement && !clip; a = a.parentElement) {
        const s = getComputedStyle(a);
        const c = box(a);
        if ((s.overflowX !== "visible" || s.overflowY !== "visible") && (r.top < c.top || r.left < c.left || r.right > c.right || r.bottom > c.bottom)) clip = a.className;
      }
      return { on: t.dataset.id, dx: r.left + r.width / 2 - tr.left - (lx / 100) * tr.width, dy: r.bottom - tr.top, clip };
    });
    const frames = Array.from(document.querySelectorAll(".bd-i img:not([hidden]), .bd-f img:not([hidden])"), (i) => i.dataset.frame);
    const moved = Array.from(document.querySelectorAll(".bd-i, .bd-f"), (e) => e.style.transform).filter(Boolean);
    return { resting, landed, frames, moved };
  });

const scroll = (p, sel) =>
  p.evaluate((sel) => {
    scrollTo(0, sel ? document.querySelector(sel).getBoundingClientRect().bottom + scrollY : 0);
    dispatchEvent(new Event("scroll"));
  }, sel);

const near = (xs, what) => xs.forEach((x) => ok(Math.abs(x.dx) <= 1 && Math.abs(x.dy) <= 1 && !x.clip, `${what}: ${JSON.stringify(x)}`));

test("with Reduce Motion each item rests at its spot, landed items sit on their target, and pointer or scroll moves nothing", async () => {
  const p = await open(true);
  const still = await where(p);
  strictEqual(still.resting.length, 19);
  near(still.resting, "resting");
  deepStrictEqual(still.landed.map((l) => l.on).sort(), ["mac", "mac", "phone"]);
  near(still.landed, "landed");
  ok(still.frames.every((f) => f === "rest"));
  deepStrictEqual(still.moved, []);
  await p.mouse.move(10, 10);
  await p.mouse.move(700, 300);
  await scroll(p, '[data-id="mac"]');
  await p.clock.runFor(8000);
  await scroll(p, null);
  await p.clock.runFor(100);
  deepStrictEqual(await where(p), still);
  await p.close();
});

test("in motion items turn toward the pointer, drift up on scroll and three land on the devices, then lift off on the way back", async () => {
  const p = await open(false);
  const rest = await where(p);
  deepStrictEqual(rest.landed, []);
  const centre = (sel) =>
    p.evaluate((sel) => {
      const r = document.querySelector(sel).getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    }, sel);
  const low = "#backdrop-hero > .bd > .bd-i:nth-child(4)";
  const right = "#backdrop-hero > .bd > .bd-i:nth-child(13)";
  const a = await centre(low);
  await p.mouse.move(a.x, a.y - 300);
  await p.clock.runFor(50);
  strictEqual(await p.evaluate((sel) => document.querySelector(`${sel} img:not([hidden])`).dataset.frame, low), "up");
  const b = await centre(right);
  await p.mouse.move(b.x - 400, b.y);
  await p.clock.runFor(50);
  const turned = await p.evaluate((sel) => document.querySelector(sel).style.transform, right);
  ok(/scale\(-/.test(turned), turned);
  await scroll(p, "#backdrop-hero");
  await p.clock.runFor(50);
  const flown = await where(p);
  deepStrictEqual(flown.landed.map((l) => l.on).sort(), ["mac", "mac", "phone"]);
  near(flown.landed, "landed");
  await scroll(p, null);
  await p.clock.runFor(50);
  strictEqual(await p.locator(".bd-perch > .bd-f").count(), 0);
  strictEqual(await p.locator("#backdrop-hero .bd-i > .bd-f").count(), 3);
  await p.close();
});

const SQUARE = `data:image/svg+xml,${encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' width='10' height='10'><rect width='10' height='10'/></svg>")}`;
const spot = (x, y) => ({ image: { rest: SQUARE }, at: { x, y }, compact: { x, y }, depth: 100 });
const overlaps = async (screen, size) => (await shot({ screen, size, probes: true })).seen.filter((s) => s.rule === "render/overlap").map((s) => [s.at, s.detail]);

test("render/overlap flags a backdrop item over its hero's words or buttons, and none on the samples at 1440 or 390", async () => {
  const hero = { type: "hero", id: "top", title: "Blocks", subtitle: "One shape, three renderers", layout: "center", actions: [{ label: "Start", action: "start" }], backdrop: { label: "Shapes", items: [spot(4, 6), spot(50, 50), spot(96, 94)] } };
  const bad = await overlaps({ type: "screen", id: "s", blocks: [hero] }, "1440x900");
  deepStrictEqual(bad.map(([at]) => at), ["screen#s/hero#top"]);
  ok(/^backdrop item 1 covers its hero's (words|buttons)/.test(bad[0][1]), bad[0][1]);
  const samples = [SCREEN, { type: "screen", id: "s", blocks: [fixture("hero-backdrop")] }];
  for (const size of ["1440x900", "390x844"]) for (const s of samples) deepStrictEqual(await overlaps(s, size), [], size);
});
