import { ok, strictEqual } from "node:assert/strict";
import { after, before, test } from "node:test";
import { webkit } from "playwright";
import { css } from "../src/core/look.ts";
import { defaultPair } from "../src/gen/schemes.ts";
import { served } from "./served.ts";

const SCREEN = {
  type: "screen",
  id: "s",
  blocks: [
    { type: "island", id: "head", name: "x-head-bird", fallback: { title: "bird" } },
    { type: "modal", id: "profile", title: "Bot", blocks: [{ type: "island", id: "hero", name: "x-hero-bird", fallback: { title: "bird" } }] },
  ],
};

let browser;
before(async () => (browser = await webkit.launch()));
after(() => browser.close());

async function open(reduced: boolean) {
  const p = await served(browser, { viewport: { width: 390, height: 844 }, reducedMotion: reduced ? "reduce" : "no-preference", root: `<style>${css(defaultPair)}</style><div id=root></div>` });
  await p.evaluate(async (s) => {
    const bird = (px) =>
      class extends HTMLElement {
        connectedCallback() {
          this.dataset.share = "bird";
          Object.assign(this.style, { display: "block", width: `${px}px`, height: `${px}px` });
          this.addEventListener("blocks-landed", () => window.landed.push(this.localName));
        }
      };
    window.landed = [];
    customElements.define("x-head-bird", bird(40));
    customElements.define("x-hero-bird", bird(160));
    window.box = (e) => {
      const r = e.getBoundingClientRect();
      return { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) };
    };
    const url = "/blocks.js";
    const B = await import(url);
    const ctx = { screen: "s", act: async () => true, tap: () => {}, open: new Set(), theme: B.plain, store: { get: () => null, put: () => {} } };
    document.getElementById("root").append(B.render(s, ctx));
  }, SCREEN);
  await p.waitForFunction(() => document.querySelector("dialog")?.open);
  return p;
}

test("the sheet's shared element grows out of its twin on the page, then lands", async () => {
  const p = await open(false);
  const at = await p.evaluate(() => {
    const hero = document.querySelector("x-hero-bird");
    const head = document.querySelector("x-head-bird");
    const [a] = hero.getAnimations();
    a.pause();
    a.currentTime = 0;
    const start = box(hero);
    const hidden = getComputedStyle(head).visibility;
    a.currentTime = a.effect.getComputedTiming().endTime;
    const end = box(hero);
    const early = [...window.landed];
    a.finish();
    return { start, head: box(head), end, hidden, early };
  });
  strictEqual(at.hidden, "hidden");
  ok(Math.abs(at.start.x - at.head.x) <= 1 && Math.abs(at.start.y - at.head.y) <= 1, JSON.stringify(at));
  strictEqual(at.start.w, 40);
  strictEqual(at.end.w, 160);
  strictEqual(at.early.length, 0);
  await p.waitForFunction(() => window.landed.includes("x-hero-bird"));
  strictEqual(await p.evaluate(() => getComputedStyle(document.querySelector("x-head-bird")).visibility), "visible");
  await p.close();
});

test("closing runs the move back into the page's twin", async () => {
  const p = await open(false);
  await p.evaluate(() => document.querySelector("x-hero-bird").getAnimations().forEach((a) => a.finish()));
  const before = await p.evaluate(() => box(document.querySelector("x-hero-bird")));
  const start = await p.evaluate(() => {
    document.querySelector("dialog .mdx").click();
    const head = document.querySelector("x-head-bird");
    const [a] = head.getAnimations();
    a.pause();
    a.currentTime = 0;
    return box(head);
  });
  strictEqual(await p.evaluate(() => document.querySelector("dialog").open), false);
  ok(Math.abs(start.x - before.x) <= 1 && Math.abs(start.y - before.y) <= 1 && start.w === 160, JSON.stringify({ start, before }));
  await p.close();
});

test("with Reduce Motion nothing moves: the target is in place and lands at once", async () => {
  const p = await open(true);
  const r = await p.evaluate(() => ({ moving: document.querySelector("x-hero-bird").getAnimations().length, landed: [...window.landed], head: getComputedStyle(document.querySelector("x-head-bird")).visibility }));
  strictEqual(r.moving, 0);
  strictEqual(r.head, "visible");
  strictEqual(r.landed.join(), "x-hero-bird");
  await p.close();
});
