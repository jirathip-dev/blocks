import { deepStrictEqual, ok } from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { webkit } from "playwright";
import { box } from "./box.ts";
import { defaultPair } from "../../src/gen/schemes.ts";
import { css as look } from "../../src/core/look.ts";
import { css } from "../../src/theme.ts";

const BASE = "http://blocks.test/";
const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
const fixture = (n) => JSON.parse(read(`../../../fixtures/blocks/${n}.json`));
const clean = JSON.parse(read("../../../site/looks.json")).clean;

let browser;
before(async () => (browser = await webkit.launch()));
after(() => browser.close());

async function drawn(name, width, { motion = "no-preference", theme = css(defaultPair), clock = false } = {}) {
  const page = await browser.newPage({ viewport: { width, height: 844 }, reducedMotion: motion });
  if (clock) await page.clock.install({ time: 0 });
  const html = `<!doctype html><meta charset=utf-8><style>${read("../../dist/blocks.css")}</style><style>${theme}</style><body><div id=root></div><script type=module>import * as B from "./blocks.js"; window.B = B;</script>`;
  await page.route("**/*", (r) => (r.request().url().endsWith("/blocks.js") ? r.fulfill({ body: read("../../dist/blocks.js"), contentType: "text/javascript" }) : r.fulfill({ body: html, contentType: "text/html" })));
  await page.goto(BASE);
  await page.waitForFunction(() => window.B);
  await page.evaluate((screen) => {
    const B = window.B;
    window.sent = [];
    const ctx = { screen: screen.id, act: async (a) => (window.sent.push(a.action), true), tap: (t) => window.sent.push(t.action ?? t.sheet ?? t.open), open: new Set(), theme: B.plain, store: { get: () => null, put: () => {} } };
    document.getElementById("root").replaceChildren(B.render(screen, ctx));
  }, fixture(name));
  return page;
}

const hit = (page) => page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--hit")));


for (const width of [390, 1440])
  test(`at ${width} a titleless screen has no bar, a round Settings corner button at the top end and a search pill at the bottom that filters the list`, async () => {
    const page = await drawn("screen-chats", width);
    deepStrictEqual(await box(page, ".tabh"), null);
    const corner = await box(page, ".scr-corner>.scr-rnd");
    ok(corner.width === 36 && corner.width === corner.height && corner.right >= width - 24 && corner.top <= 16, JSON.stringify(corner));
    deepStrictEqual(await page.locator(".scr-corner>.scr-rnd").getAttribute("aria-label"), "Settings");
    const find = await box(page, ".scr-find .sb");
    ok(find.bottom >= 844 - 40 && find.height >= (await hit(page)), JSON.stringify(find));
    const first = await box(page, '[data-id="home-c1"]');
    ok(first.top >= corner.bottom - 8, JSON.stringify({ first, corner }));
    await page.locator(".scr-corner>.scr-rnd").click();
    await page.locator(".scr-find input").fill("bird");
    deepStrictEqual(await page.locator('[data-id="home-chats"]>[data-block]:not([data-miss])').allTextContents().then((t) => t.length), 1);
    deepStrictEqual(await page.evaluate(() => window.sent), ["settings"]);
    await page.close();
  });

test("at 1440 the start column has a round icon bar, a pinned footer and a pill for its current row; the header pill sits centred over the main column", async () => {
  const page = await drawn("screen-inspector", 1440);
  deepStrictEqual(await page.locator("aside.start .sbar>.scr-rnd").evaluateAll((b) => b.map((x) => x.getAttribute("aria-label"))), ["Search", "New chat"]);
  const foot = await box(page, "aside.start .sfoot");
  const quick = await box(page, "aside.start .sfoot>.scr-rnd");
  const profile = await box(page, "aside.start .sfoot>.sfp");
  ok(profile.left < quick.left && quick.right >= foot.right - 2, JSON.stringify({ foot, quick, profile }));
  ok(foot.bottom >= 844 - 60, JSON.stringify(foot));
  const radius = await page.evaluate(() => getComputedStyle(document.querySelector('aside.start .row[aria-current="page"]')).borderTopLeftRadius);
  ok(Number.parseFloat(radius) >= 20, radius);
  const pill = await box(page, ".scr-pill");
  const main = await box(page, ".scr-main");
  ok(Math.abs(pill.left + pill.width / 2 - (main.left + main.width / 2)) <= 2, JSON.stringify({ pill, main }));
  await page.close();
});

test("at 1440 the header pill shows and hides the inspector column: the main column narrows and widens, focus moves in and back", async () => {
  const page = await drawn("screen-inspector-shut", 1440);
  const pill = page.locator(".scr-pill");
  deepStrictEqual([await pill.getAttribute("aria-label"), await pill.getAttribute("aria-expanded")], ["Scout", "false"]);
  deepStrictEqual((await box(page, "aside.insp")).width, 0);
  deepStrictEqual(await box(page, '.scr-open[popovertarget$="-end"]'), null);
  const wide = (await box(page, ".scr-main")).width;
  await pill.click();
  const side = await box(page, "aside.insp");
  const narrow = (await box(page, ".scr-main")).width;
  ok(side.width >= 300 && !side.open && narrow < wide - 200, JSON.stringify({ side, narrow, wide }));
  deepStrictEqual(await pill.getAttribute("aria-expanded"), "true");
  ok(await page.evaluate(() => document.activeElement?.matches("aside.insp")));
  await pill.click();
  deepStrictEqual([(await box(page, "aside.insp")).width, (await box(page, ".scr-main")).width, await pill.getAttribute("aria-expanded")], [0, wide, "false"]);
  await page.close();
});

test("at 390 the inspector leaves the page and the header pill opens it as a bottom sheet that Escape closes", async () => {
  const page = await drawn("screen-inspector", 390);
  deepStrictEqual((await box(page, "aside.insp")).width, 0);
  await page.locator(".scr-pill").click();
  const sheet = await box(page, "aside.insp");
  ok(sheet.open && sheet.left === 0 && sheet.width === 390 && sheet.bottom === 844 && sheet.top > 0, JSON.stringify(sheet));
  ok(await page.getByText("Your crew's assistant").isVisible());
  deepStrictEqual(await page.locator(".scr-pill").getAttribute("aria-expanded"), "true");
  await page.keyboard.press("Escape");
  deepStrictEqual([(await box(page, "aside.insp")).open, await page.locator(".scr-pill").getAttribute("aria-expanded")], [false, "false"]);
  await page.close();
});

for (const width of [390, 1440])
  test(`at ${width} the call pill floats under the header, counts its time, and its tap and End post their own actions from the keyboard`, async () => {
    const page = await drawn("screen-call", width, { clock: true });
    const head = await box(page, ".tabh");
    const call = await box(page, ".scr-call");
    ok(call.top >= head.bottom - 4 && call.height >= (await hit(page)) && call.width < 320, JSON.stringify({ head, call }));
    const tap = page.locator(".scr-ctap");
    deepStrictEqual(await tap.getAttribute("aria-label"), "Call with Scout, 02:14, Call settings");
    await page.clock.runFor(3000);
    deepStrictEqual([await page.locator(".scr-time").textContent(), await tap.getAttribute("aria-label")], ["02:17", "Call with Scout, 02:17, Call settings"]);
    deepStrictEqual(await page.locator(".scr-call button").evaluateAll((b) => b.map((x) => [x.tabIndex, x.getAttribute("aria-label") ?? x.textContent])), [[0, "Call with Scout, 02:17, Call settings"], [0, "End"]]);
    await tap.focus();
    await page.keyboard.press("Enter");
    await page.locator(".scr-end").focus();
    await page.keyboard.press("Enter");
    deepStrictEqual(await page.evaluate(() => window.sent), ["call-settings", "end-call"]);
    const moving = await page.evaluate(() => [...document.querySelectorAll(".scr-wave>i")].map((i) => [getComputedStyle(i).animationName, getComputedStyle(i).display]));
    deepStrictEqual(moving, Array(4).fill(["scr-wave", "block"]));
    deepStrictEqual(await page.evaluate(() => getComputedStyle(document.querySelector(".scr-dot")).display), "none");
    await page.close();
  });

for (const width of [390, 1440])
  test(`at ${width} under reduced motion the waveform is a steady dot and the time still counts`, async () => {
    const page = await drawn("screen-call", width, { motion: "reduce", clock: true });
    deepStrictEqual(await page.evaluate(() => [getComputedStyle(document.querySelector(".scr-wave")).display, getComputedStyle(document.querySelector(".scr-dot")).display]), ["none", "block"]);
    await page.clock.runFor(1000);
    deepStrictEqual(await page.locator(".scr-time").textContent(), "02:15");
    await page.close();
  });

test("the call settings sheet opens over the chat as a bottom sheet at 390 and a side sheet at 1440", async () => {
  for (const [width, edge] of [[390, "bottom"], [1440, "right"]]) {
    const page = await drawn("screen-call-sheet", width);
    const sheet = await box(page, "dialog.md[open]");
    ok(sheet && (edge === "bottom" ? sheet.bottom === 844 && sheet.width === 390 : sheet.right === 1440 && sheet.width < 720), JSON.stringify({ width, sheet }));
    ok(await page.getByRole("button", { name: "End call" }).isVisible());
    for (const header of ["Microphone", "Audio output", "Noise isolation"]) ok(await page.getByText(header, { exact: true }).isVisible(), header);
    for (const [name, on] of [["On", "true"], ["AirPods", "false"], ["Speaker", "true"], ["Voice isolation", "true"]]) deepStrictEqual(await page.locator("dialog button", { hasText: new RegExp(`^${name}$`) }).getAttribute("aria-pressed"), on, name);
    await page.close();
  }
});

test("in clean the corner button, header pill and call pill wear glass: blur, a translucent tint, a light edge", async () => {
  for (const [name, sel] of [["screen-chats", ".scr-rnd"], ["screen-inspector", ".scr-pill"], ["screen-call", ".scr-call"]]) {
    const page = await drawn(name, 390, { theme: look(clean.schemes, clean.style) });
    const s = await page.evaluate((sel) => {
      const c = getComputedStyle(document.querySelector(sel));
      return { blur: c.backdropFilter || c.webkitBackdropFilter, bg: c.backgroundColor, edge: c.borderTopWidth };
    }, sel);
    ok(s.blur.includes("blur") && /rgba|color\(|oklab/.test(s.bg) && s.edge === "1px", `${name} ${JSON.stringify(s)}`);
    await page.close();
  }
});

test("in clean the header pill, its avatar, the footer's profile and the call's End keep their label case", async () => {
  for (const [name, width, sel, want] of [["screen-inspector", 1440, ".scr-pill", "Scout"], ["screen-inspector", 1440, ".scr-pill>.scr-av", "S"], ["screen-inspector", 1440, ".sfp", "Ana Marlow"], ["screen-call", 390, ".scr-end", "End"]]) {
    const page = await drawn(name, width, { theme: look(clean.schemes, clean.style) });
    ok((await page.locator(sel).first().innerText()).includes(want), `${name} ${sel}`);
    await page.close();
  }
});
