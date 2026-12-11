import { deepStrictEqual, ok } from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { webkit } from "playwright";
import { defaultPair } from "../../src/gen/schemes.ts";
import { css } from "../../src/theme.ts";

const BASE = "http://blocks.test/";
const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
const fixture = (n) => JSON.parse(read(`../../../fixtures/blocks/${n}.json`));

let browser;
before(async () => (browser = await webkit.launch()));
after(() => browser.close());

async function drawn(name, width) {
  const page = await browser.newPage({ viewport: { width, height: 844 } });
  const html = `<!doctype html><meta charset=utf-8><style>${read("../../dist/blocks.css")}</style><style>${css(defaultPair)}</style><body><div id=root></div><script type=module>import * as B from "./blocks.js"; window.B = B;</script>`;
  await page.route("**/*", (r) => (r.request().url().endsWith("/blocks.js") ? r.fulfill({ body: read("../../dist/blocks.js"), contentType: "text/javascript" }) : r.fulfill({ body: html, contentType: "text/html" })));
  await page.goto(BASE);
  await page.waitForFunction(() => window.B);
  await page.evaluate((screen) => {
    const B = window.B;
    const ctx = { screen: screen.id, act: async () => true, tap: () => {}, open: new Set(), theme: B.plain, store: { get: () => null, put: () => {} } };
    document.getElementById("root").replaceChildren(B.render(screen, ctx));
  }, fixture(name));
  return page;
}

const box = (page, sel) =>
  page.evaluate((sel) => {
    const e = document.querySelector(sel);
    if (!e) return null;
    const r = e.getBoundingClientRect();
    return { left: Math.round(r.left), right: Math.round(r.right), width: Math.round(r.width), height: Math.round(r.height), open: e.matches(":popover-open") };
  }, sel);

test("at 1440 a start-side column sits left of the main one at its width, its title rows keep to two lines, and no drawer buttons show", async () => {
  const page = await drawn("screen-projects", 1440);
  const side = await box(page, "aside.scr-side.start");
  const main = await box(page, ".scr-main");
  ok(side && main && side.right <= main.left, JSON.stringify({ side, main }));
  ok(side.width >= 300, JSON.stringify(side));
  deepStrictEqual([await box(page, ".scr-open"), await box(page, ".tabh>.sdo")].map((b) => b?.width), [0, 0]);
  deepStrictEqual(await box(page, ".sdtb"), null);
  const lines = await page.evaluate(() =>
    [...document.querySelectorAll("aside.scr-side .row .rt")].map((t) => {
      const r = document.createRange();
      r.selectNodeContents(t);
      return new Set([...r.getClientRects()].map((x) => Math.round(x.top))).size;
    }),
  );
  deepStrictEqual(lines.length, 3);
  ok(lines.every((n) => n >= 1 && n <= 2), JSON.stringify(lines));
  await page.close();
});

test("at 1440 a start column whose every section is shut folds to a rail with its header drawn upright", async () => {
  const page = await drawn("screen-projects-rail", 1440);
  const side = await box(page, "aside.scr-side.start.rail");
  ok(side && side.width > 0 && side.width < 60, JSON.stringify(side));
  const mode = await page.evaluate(() => getComputedStyle(document.querySelector("aside.scr-side>.sec>h3")).writingMode);
  deepStrictEqual(mode, "vertical-rl");
  await page.close();
});

test("at 390 the side column leaves the page and its labelled button opens it as a left drawer", async () => {
  const page = await drawn("screen-projects", 390);
  deepStrictEqual((await box(page, "aside.scr-side")).width, 0);
  const opener = page.locator(".scr-open");
  deepStrictEqual(await opener.textContent(), "☰ 3 projects");
  await opener.click();
  const side = await box(page, "aside.scr-side");
  ok(side.open && side.left === 0 && side.width > 200 && side.width < 390, JSON.stringify(side));
  ok(await page.getByText("Dock Street lighting").isVisible());
  await page.keyboard.press("Escape");
  deepStrictEqual((await box(page, "aside.scr-side")).open, false);
  await page.close();
});

test("at 390 a drawer nav draws no tab bar but a ☰ in the top bar that opens its groups and footer from the left", async () => {
  const page = await drawn("screen-projects", 390);
  deepStrictEqual(await box(page, ".sdtb"), null);
  const menu = page.locator(".tabh>.sdo");
  ok(await menu.isVisible());
  deepStrictEqual(await menu.getAttribute("aria-label"), "main");
  deepStrictEqual((await box(page, ".sdp")).width, 0);
  await menu.click();
  const panel = await box(page, ".sdp");
  ok(panel.open && panel.left === 0 && panel.width > 200, JSON.stringify(panel));
  for (const label of ["Inbox", "Alerts", "Settings"]) ok(await page.locator(".sdp").getByText(label, { exact: true }).isVisible(), label);
  await page.close();
});

test("at 1440 a drawer nav is the usual rail and its ☰ is hidden", async () => {
  const page = await drawn("screen-projects", 1440);
  const panel = await box(page, ".sdp");
  ok(panel && panel.left === 0 && panel.width > 0 && !panel.open, JSON.stringify(panel));
  await page.close();
});
