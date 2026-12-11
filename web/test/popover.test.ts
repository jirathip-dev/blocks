import { deepStrictEqual, notDeepStrictEqual, ok, strictEqual } from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { webkit } from "playwright";
import { reactJs } from "../shot/shot.ts";

const at = (p) => fileURLToPath(new URL(p, import.meta.url));
const read = (p) => readFileSync(at(p), "utf8");
const out = mkdtempSync(join(process.env.DROVER_SCRATCH_TARGET ?? tmpdir(), "popover-"));
const SIZES = ["390x844", "1440x900"];
const CARD = JSON.parse(read("../../fixtures/blocks/card-docs.json"));
const BASE = "http://blocks.test/";

let browser;
before(async () => (browser = await webkit.launch()));
after(() => browser.close());

async function page(size, how) {
  const [width, height] = size.split("x").map(Number);
  const p = await browser.newPage({ viewport: { width, height } });
  const body = how === "site" ? read("../../fixtures/html/card-docs.html") : "";
  await p.route("**/*", (r) => {
    const f = r.request().url().slice(BASE.length);
    if (f === "") return r.fulfill({ body: `<!doctype html><meta charset=utf-8><link rel=stylesheet href=/blocks.css><body><div id=root>${body}</div>`, contentType: "text/html" });
    if (f === "react.js") return r.fulfill({ body: reactJs(), contentType: "text/javascript" });
    return r.fulfill({ body: read(`../dist/${f}`), contentType: f.endsWith(".css") ? "text/css" : "text/javascript" });
  });
  await p.goto(BASE);
  if (how === "html")
    await p.evaluate(async (b) => {
      const url = "/blocks.js";
      const B = await import(url);
      const ctx = { screen: "s", act: async () => true, tap: () => {}, open: new Set(), theme: B.plain, store: { get: () => null, put: () => {} } };
      document.getElementById("root").append(B.render(b, ctx));
    }, CARD);
  if (how === "react") {
    await p.addScriptTag({ url: "/react.js" });
    await p.evaluate((b) => window.R.boot(document.getElementById("root"), b, { sent: () => true, dropped: () => {} }), CARD);
    await p.waitForSelector(".pvo");
  }
  return p;
}

const state = (p) =>
  p.evaluate(() => {
    const b = document.querySelector(".pvo");
    const pop = document.querySelector(".pov");
    const [r, q] = [b.getBoundingClientRect(), pop.getBoundingClientRect()];
    return { open: pop.matches(":popover-open"), expanded: b.getAttribute("aria-expanded"), modal: !!document.querySelector(":modal"), gap: Math.round(q.top - r.bottom), start: Math.round(q.left - r.left), inside: q.left >= 0 && q.right <= innerWidth };
  });

test("a chip's popover opens anchored under it on a tap without dimming the screen, and Escape or a tap outside closes it, in the site page, HTML and React at 390 and 1440", async () => {
  for (const how of ["site", "html", "react"])
    for (const size of SIZES) {
      const p = await page(size, how);
      const at = `${how} ${size}`;
      strictEqual((await state(p)).open, false, at);
      await p.click(".pvo");
      const opened = await state(p);
      ok(opened.open && !opened.modal && opened.inside, `${at}: ${JSON.stringify(opened)}`);
      ok(Math.abs(opened.gap) <= 1, `${at}: ${JSON.stringify(opened)}`);
      ok(Math.abs(opened.start) <= 1 || !(await p.evaluate(() => CSS.supports("position-area", "block-end"))), `${at}: ${JSON.stringify(opened)}`);
      deepStrictEqual(await p.$eval(".pov", (e) => [e.getAttribute("role"), e.getAttribute("aria-label"), [...e.querySelectorAll(".pvi")].map((i) => i.textContent)]), ["dialog", "Docs", ["✓Quotation", "✓Company certificate", "Purchase order", "Tax invoice"]], at);
      if (how !== "site") strictEqual(opened.expanded, "true", at);
      await p.keyboard.press("Escape");
      strictEqual((await state(p)).open, false, `${at}: Escape`);
      await p.click(".pvo");
      strictEqual((await state(p)).open, true, at);
      await p.mouse.click(2, 2);
      const shut = await state(p);
      strictEqual(shut.open, false, `${at}: outside`);
      if (how !== "site") strictEqual(shut.expanded, "false", at);
      await p.close();
    }
});

test("a mouse resting on a chip opens its popover, moving into it keeps it, leaving both closes it, and a click while hovered pins it open, in HTML and React", async () => {
  for (const how of ["html", "react"]) {
    const p = await page("1440x900", how);
    await p.hover(".pvo");
    strictEqual((await state(p)).open, true, `${how}: hover`);
    await p.hover(".pvt");
    strictEqual((await state(p)).open, true, `${how}: into the popover`);
    await p.mouse.move(1400, 880);
    strictEqual((await state(p)).open, false, `${how}: left`);
    await p.hover(".pvo");
    await p.click(".pvo");
    await p.mouse.move(1400, 880);
    strictEqual((await state(p)).open, true, `${how}: pinned`);
    await p.close();
  }
});

test("blocks-shot taps the Docs chip and shoots the card closed and with its popover open, at 390 and 1440, in HTML and React", () => {
  const steps = join(out, "open.steps.json");
  writeFileSync(steps, JSON.stringify([{ shot: { name: "closed" } }, { tap: { id: "docs" } }, { shot: { name: "open" } }]));
  for (const adapter of ["html", "react"])
    for (const size of SIZES) {
      const dir = join(out, `${adapter}-${size}`);
      const r = spawnSync(process.execPath, ["--no-warnings", at("../shot/cli.ts"), "--screen", at("../../fixtures/blocks/card-docs.json"), "--script", steps, "--adapter", adapter, "--size", size, "--out", dir], { encoding: "utf8" });
      strictEqual(r.status, 0, r.stderr);
      const report = JSON.parse(readFileSync(join(dir, "report.json"), "utf8"));
      deepStrictEqual([report.shots, report.dropped], [["closed", "open"], []], `${adapter} ${size}`);
      notDeepStrictEqual(readFileSync(join(dir, "closed.png")), readFileSync(join(dir, "open.png")), `${adapter} ${size}`);
    }
});
