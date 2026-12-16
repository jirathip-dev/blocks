import { deepStrictEqual, ok, strictEqual } from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { webkit } from "playwright";
import { reactJs } from "../shot/shot.ts";

const BASE = "http://blocks.test/";
const at = (p) => new URL(p, import.meta.url);
const story = JSON.parse(readFileSync(fileURLToPath(at("../../fixtures/blocks/steps-story.json")), "utf8"));
const screen = { type: "screen", id: "site", title: "Site", follow: false, blocks: [story] };
let browser;
before(async () => (browser = await webkit.launch()));
after(() => browser.close());

async function open(reducedMotion, viewport = { width: 1440, height: 6000 }) {
  const page = await browser.newPage({ viewport, reducedMotion });
  await page.clock.install({ time: 0 });
  await page.clock.pauseAt(1000);
  const page0 = "<!doctype html><meta charset=utf-8><link rel=stylesheet href=blocks.css><body><main id=html></main><main id=react></main>";
  const files = { "": [page0, "text/html"], "blocks.js": [null, "text/javascript"], "core.js": [null, "text/javascript"], "blocks.css": [null, "text/css"] };
  await page.route("**/*", (r) => {
    const name = r.request().url().slice(BASE.length);
    const hit = files[name];
    return hit ? r.fulfill({ body: hit[0] ?? readFileSync(at(`../dist/${name}`)), contentType: hit[1] }) : r.fulfill({ status: 404 });
  });
  await page.goto(BASE);
  await page.addScriptTag({ content: reactJs() });
  await page.evaluate(async (screen) => {
    const load = (f) => import(new URL(f, location.href).href);
    const [B, C] = await Promise.all([load("blocks.js"), load("core.js")]);
    const style = document.createElement("style");
    style.textContent = C.css(C.defaultPair);
    document.head.append(style);
    const ctx = { screen: "site", act: async () => true, tap: () => {}, open: new Set(), theme: B.plain, store: { get: () => null, put: () => {} } };
    const host = document.getElementById("html");
    host.append(B.render(screen, ctx));
    B.behave(host, () => screen)();
    window.R.boot(document.getElementById("react"), screen, { sent: () => true, dropped: () => {} });
  }, screen);
  await page.waitForSelector("#react .sty-k");
  return page;
}

const seen = (page, side) =>
  page.evaluate((side) => {
    const root = document.getElementById(side);
    const box = root.querySelector("[data-block=steps]");
    const shown = (id) => !root.querySelector(`[data-id="${id}"]`).closest("[hidden]");
    return {
      line: box.querySelector(".sty-l").textContent,
      live: box.querySelector(".sty-l").getAttribute("aria-live"),
      chip: [...box.querySelectorAll("[role=radio]")].map((x) => x.getAttribute("aria-checked")),
      caption: [...box.querySelectorAll(".sty-k button")].findIndex((x) => x.getAttribute("aria-current") === "step"),
      shown: ["trip-ask", "trip-nod", "trip-sum", "dinner-ask", "dinner-nod", "gift-ask"].filter(shown),
    };
  }, side);

test("steps play: the first story's last step before it plays, then autoplay steps it in with the look's rise and its moods", async () => {
  const page = await open("no-preference");
  await page.clock.runFor(50);
  for (const side of ["html", "react"]) deepStrictEqual(await seen(page, side), { line: "Plan our Tassie trip, step 1 of 5: you ask", live: "off", chip: ["true", "false", "false"], caption: 0, shown: ["trip-ask"] }, side);
  await page.clock.runFor(1800);
  for (const side of ["html", "react"]) {
    const got = await seen(page, side);
    deepStrictEqual([got.line, got.caption, got.shown], ["Plan our Tassie trip, step 2 of 5: the bird reacts", 1, ["trip-ask", "trip-nod"]], side);
    const nod = await page.evaluate((side) => {
      const e = document.getElementById(side).querySelector('[data-id="trip-nod"]');
      return { rising: e.getAnimations().length, mood: e.dataset.mood };
    }, side);
    ok(nod.rising > 0, `${side}: the block a step adds rises in`);
    strictEqual(nod.mood, "curious", side);
  }
  for (const side of ["html", "react"]) await page.click(`#${side} .sty-p`);
  await page.clock.runFor(10000);
  for (const side of ["html", "react"]) strictEqual((await seen(page, side)).line, "Plan our Tassie trip, step 2 of 5: the bird reacts", `${side}: Pause stops it`);
  await page.close();
});

test("steps play: on a phone a block taller than the screen autoplays once it fills half the screen", async () => {
  const page = await open("no-preference", { width: 390, height: 844 });
  await page.clock.runFor(50);
  const tall = await page.evaluate(() => document.querySelector("#react [data-block=steps]").getBoundingClientRect().height);
  ok(tall > 844 * 2, `the block is ${tall}px, over twice the screen`);
  strictEqual((await seen(page, "html")).line, "Plan our Tassie trip, step 1 of 5: you ask", "html: playing at the top of the page");
  strictEqual((await seen(page, "react")).line, "Plan our Tassie trip, step 5 of 5: while you were away", "react: still below the screen");
  await page.evaluate(() => document.querySelector("#react [data-block=steps]").scrollIntoView({ block: "start" }));
  await page.waitForFunction(() => document.querySelector("#react .sty-l").textContent.includes("step 1 of 5"), null, { timeout: 2000 });
  strictEqual((await seen(page, "react")).line, "Plan our Tassie trip, step 1 of 5: you ask", "react: playing once scrolled to");
  await page.close();
});

test("steps play: chips are a radio group the arrows move, captions are buttons that jump, and a change is said politely", async () => {
  const page = await open("reduce");
  for (const side of ["html", "react"]) {
    deepStrictEqual(await seen(page, side), { line: "Plan our Tassie trip, step 5 of 5: while you were away", live: "off", chip: ["true", "false", "false"], caption: 3, shown: ["trip-ask", "trip-nod", "trip-sum"] }, side);
    const names = await page.evaluate((side) => {
      const box = document.getElementById(side).querySelector("[data-block=steps]");
      return [box.querySelector(":scope > .sh")?.textContent, box.getAttribute("role"), box.getAttribute("aria-label"), box.querySelector("[role=radiogroup]").getAttribute("aria-label"), box.querySelector(".sty-k").getAttribute("aria-label")];
    }, side);
    deepStrictEqual(names, ["Watch a bird at work", "region", "Watch a bird at work", "Story", "Captions"], side);
    await page.focus(`#${side} [role=radio][aria-checked=true]`);
    await page.keyboard.press("ArrowRight");
    deepStrictEqual(await seen(page, side), { line: "Plan this week's dinners, step 1 of 5: you ask", live: "polite", chip: ["false", "true", "false"], caption: 0, shown: ["dinner-ask"] }, side);
    strictEqual(await page.evaluate(() => document.activeElement.textContent), "Plan this week's dinners", side);
    await page.focus(`#${side} .sty-k li:nth-child(2) button`);
    await page.keyboard.press("Enter");
    const got = await seen(page, side);
    deepStrictEqual([got.line, got.caption, got.shown], ["Plan this week's dinners, step 2 of 5: the bird reacts", 1, ["dinner-ask", "dinner-nod"]], side);
    await page.focus(`#${side} [role=radio][aria-checked=true]`);
    await page.keyboard.press("ArrowLeft");
  }
  await page.close();
});

test("steps play: Reduce Motion opens on the last step, never plays, and a stage tap still steps with no animation", async () => {
  const page = await open("reduce");
  await page.clock.runFor(20000);
  for (const side of ["html", "react"]) {
    strictEqual((await seen(page, side)).line, "Plan our Tassie trip, step 5 of 5: while you were away", side);
    await page.click(`#${side} [data-id="story-side"] .sh`);
    deepStrictEqual((await seen(page, side)).shown, ["trip-ask"], `${side}: after the last step a tap goes back to step 1`);
    await page.click(`#${side} [data-id="story-side"] .sh`);
    const got = await seen(page, side);
    deepStrictEqual([got.line, got.shown, got.live], ["Plan our Tassie trip, step 2 of 5: the bird reacts", ["trip-ask", "trip-nod"], "polite"], side);
    strictEqual(await page.evaluate(() => document.getAnimations().length), 0, `${side}: no running animation after a step`);
  }
  await page.close();
});
