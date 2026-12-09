import { deepStrictEqual, ok, strictEqual } from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { buildSync } from "esbuild";
import { webkit } from "playwright";
import { shot } from "../shot/shot.ts";

const at = (p) => fileURLToPath(new URL(p, import.meta.url));
const BASE = "http://sign.test/";
const required = [{ ok: { is: { pattern: "filled", value: { get: "sign" } } }, say: "Sign here before you confirm" }];
const SCREEN = { type: "screen", id: "s", blocks: [{ type: "form", id: "f", submit: { action: "send", label: "send" }, fields: [{ type: "signature", name: "sign", label: "Received by", checks: required }] }] };
const html = (screen) => `<!doctype html><meta charset=utf-8><link rel=stylesheet href=blocks.css><body><div id=root></div>
<script type=module>
import * as B from "./blocks.js";
const h = (window.h = { sent: [], files: [] });
const file = async (blob, a) => {
  const head = [...new Uint8Array(await blob.slice(0, 8).arrayBuffer())];
  const img = await createImageBitmap(blob), c = new OffscreenCanvas(img.width, img.height), x = c.getContext("2d");
  x.drawImage(img, 0, 0);
  const px = x.getImageData(0, 0, img.width, img.height).data;
  let ink = 0, other = 0;
  for (let i = 0; i < px.length; i += 4) if (px[i + 3] > 200) px[i] + px[i + 1] + px[i + 2] < 30 ? ink++ : other++;
  h.files.push({ name: a.name, mime: a.mime, type: blob.type, head, w: img.width, h: img.height, corner: px[3], ink, other });
  return { id: "png-" + h.files.length, name: a.name };
};
const root = document.getElementById("root"), screen = ${JSON.stringify(screen)};
if (location.search === "?react") {
  const R = await import("./react.js");
  R.boot(root, screen, { sent: (a) => (h.sent.push(a), true), dropped: () => {}, file });
} else {
  const ctx = { file, screen: "s", act: async (a) => (h.sent.push(a), true), open: new Set(), theme: B.plain, store: { get: () => null, put: () => {} }, drop: () => {}, held: new Map() };
  root.replaceChildren(B.render(screen, ctx));
  B.behave(root, () => screen);
}
h.ready = true;
</script>`;
let react;
const reactJs = () => (react ??= buildSync({ entryPoints: [at("../shot/react.ts")], bundle: true, format: "esm", write: false, define: { "process.env.NODE_ENV": '"production"' } }).outputFiles[0].text);

async function open(adapter, viewport, screen = SCREEN) {
  const browser = await webkit.launch(), page = await (await browser.newContext({ viewport, hasTouch: true })).newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route((u) => u.href.startsWith(BASE), (r) => {
    const p = r.request().url().slice(BASE.length).replace(/\?.*/, "");
    if (p === "") return r.fulfill({ body: html(screen), contentType: "text/html" });
    if (p === "react.js") return r.fulfill({ body: reactJs(), contentType: "text/javascript" });
    if (["blocks.js", "blocks.css"].includes(p)) return r.fulfill({ body: readFileSync(at(`../dist/${p}`)), contentType: p.endsWith(".css") ? "text/css" : "text/javascript" });
    return r.fulfill({ status: 404 });
  });
  await page.goto(`${BASE}?${adapter}`);
  await page.waitForFunction(() => window.h?.ready);
  return { browser, page, errors };
}

async function scrawl(page, pad) {
  const b = await pad.boundingBox();
  const y = b.y + b.height * 0.6;
  await page.mouse.move(b.x + b.width * 0.2, y);
  await page.mouse.down();
  for (let i = 1; i <= 12; i++) await page.mouse.move(b.x + b.width * (0.2 + i * 0.05), y - Math.sin(i) * b.height * 0.2);
  await page.mouse.up();
}

const sends = (page) => page.evaluate(() => window.h.sent.map((a) => a.values));

test("the signature field in WebKit, HTML and React, at 1440: required refuses the empty pad, a mouse stroke in place sends a black-ink transparent PNG, clear empties it", { timeout: 60000 }, async () => {
  for (const adapter of ["html", "react"]) {
    const { browser, page, errors } = await open(adapter, { width: 1440, height: 900 });
    try {
      const field = page.locator('[data-field="sign"]'), pad = field.getByRole("img", { name: "signature pad: empty" });
      await pad.waitFor();
      ok((await pad.boundingBox()).width >= 600, adapter);
      const send = page.getByRole("button", { name: "send" });
      const off = () => page.waitForFunction(() => document.querySelector("[data-submit]").disabled);
      await scrawl(page, pad);
      await field.getByRole("img", { name: "signature pad: signed" }).waitFor();
      await page.waitForFunction(() => window.h.files.length === 1);
      const [f] = await page.evaluate(() => window.h.files);
      deepStrictEqual([f.name, f.mime, f.type, f.head, f.corner], ["received-by.png", "image/png", "image/png", [137, 80, 78, 71, 13, 10, 26, 10], 0], adapter);
      ok(f.ink > 50 && f.other === 0 && f.w <= 1200 && f.h <= 400, `${adapter}: black ink only, within 1200 × 400: ${JSON.stringify(f)}`);
      await page.waitForFunction(() => !document.querySelector("[data-submit]").disabled);
      await field.getByRole("button", { name: "clear: Received by" }).click();
      await field.getByRole("img", { name: "signature pad: empty" }).waitFor();
      await off();
      await page.getByText("Sign here before you confirm").waitFor();
      deepStrictEqual(await sends(page), [], `${adapter}: required refuses the cleared pad`);
      await scrawl(page, pad);
      await page.waitForFunction(() => window.h.files.length === 2);
      await send.click();
      await page.waitForFunction(() => window.h.sent.length);
      deepStrictEqual(await sends(page), [{ sign: ["png-2"] }], `${adapter}: one id, never bytes`);
      deepStrictEqual(errors, [], adapter);
    } finally {
      await browser.close();
    }
  }
});

test("the signature field in WebKit, HTML and React, at 390: a tap opens the full-screen pad, done sends the PNG and shows it small with change, cancel keeps it", { timeout: 60000 }, async () => {
  for (const adapter of ["html", "react"]) {
    const { browser, page, errors } = await open(adapter, { width: 390, height: 844 });
    try {
      const field = page.locator('[data-field="sign"]');
      await field.getByRole("img", { name: "signature pad: empty" }).tap();
      const dlg = page.getByRole("dialog", { name: "Received by" });
      await dlg.waitFor();
      const box = await dlg.boundingBox();
      deepStrictEqual([box.width, box.height], [390, 844], `${adapter}: full screen`);
      ok(await dlg.getByText("turn your phone sideways for more room").isVisible(), adapter);
      ok(await dlg.getByRole("button", { name: "done" }).isDisabled(), `${adapter}: nothing to send yet`);
      await scrawl(page, dlg.getByRole("img", { name: "signature pad: empty" }));
      await page.setViewportSize({ width: 844, height: 390 });
      ok(!(await dlg.getByText("turn your phone sideways for more room").isVisible()), `${adapter}: landscape drops the hint`);
      ok((await dlg.getByRole("img", { name: "signature pad: signed" }).boundingBox()).width > 780, `${adapter}: the pad fills the width`);
      await page.setViewportSize({ width: 390, height: 844 });
      await dlg.getByRole("button", { name: "done" }).tap();
      await dlg.waitFor({ state: "detached" });
      await page.waitForFunction(() => window.h.files.length === 1);
      const [f] = await page.evaluate(() => window.h.files);
      deepStrictEqual([f.name, f.type, f.corner, f.other], ["received-by.png", "image/png", 0, 0], adapter);
      const shown = field.getByRole("img", { name: "Received by" });
      await shown.waitFor();
      const [fill, mask, fg] = await shown.evaluate((e) => {
        const s = getComputedStyle(e);
        return [s.backgroundColor, s.webkitMaskImage || s.maskImage, getComputedStyle(e.closest(".fu")).color];
      });
      deepStrictEqual([fill, mask.startsWith('url("blob:')], [fg, true], `${adapter}: the signature is drawn in the text colour, the PNG its mask`);
      await field.getByRole("button", { name: "change: Received by" }).tap();
      await dlg.waitFor();
      await page.keyboard.press("Escape");
      await dlg.waitFor({ state: "detached" });
      strictEqual(await page.evaluate(() => window.h.files.length), 1, `${adapter}: cancel sends nothing new`);
      await page.getByRole("button", { name: "send" }).click();
      await page.waitForFunction(() => window.h.sent.length);
      deepStrictEqual(await sends(page), [{ sign: ["png-1"] }], adapter);
      deepStrictEqual(errors, [], adapter);
    } finally {
      await browser.close();
    }
  }
});

const TAB = process.platform === "darwin" ? "Alt+Tab" : "Tab";
const typedOff = { ...SCREEN, blocks: [{ ...SCREEN.blocks[0], fields: [{ ...SCREEN.blocks[0].fields[0], typed: false }] }] };

test("the signature field by keyboard alone, in WebKit, HTML and React, at 1440 and 390: tab to type your name instead, type, submit; the name is a black-ink PNG with the name as its alt, required passes; typed: false has no option", { timeout: 90000 }, async () => {
  for (const adapter of ["html", "react"])
    for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
      const who = `${adapter} ${viewport.width}`;
      const { browser, page, errors } = await open(adapter, viewport);
      try {
        const field = page.locator('[data-field="sign"]');
        await field.getByRole("img", { name: "signature pad: empty" }).waitFor();
        const focused = () => page.evaluate(() => document.activeElement?.getAttribute("aria-label"));
        for (let i = 0; i < 8 && (await focused()) !== "type your name instead: Received by"; i++) await page.keyboard.press(TAB);
        strictEqual(await focused(), "type your name instead: Received by", who);
        await page.keyboard.press("Enter");
        strictEqual(await focused(), "your name: Received by", `${who}: the name input takes focus`);
        await page.keyboard.type("Ada Lovelace");
        await page.keyboard.press(TAB);
        await field.getByRole("img", { name: "Ada Lovelace" }).waitFor();
        await page.waitForFunction(() => window.h.files.length === 1);
        const [f] = await page.evaluate(() => window.h.files);
        deepStrictEqual([f.name, f.type, f.head, f.corner], ["received-by.png", "image/png", [137, 80, 78, 71, 13, 10, 26, 10], 0], who);
        ok(f.ink > 50 && f.other === 0 && f.w <= 1200 && f.h <= 400, `${who}: black ink only, within 1200 × 400: ${JSON.stringify(f)}`);
        await page.waitForFunction(() => !document.querySelector("[data-submit]").disabled);
        for (let i = 0; i < 8 && (await focused()) !== "send" && !(await page.evaluate(() => document.activeElement?.hasAttribute("data-submit"))); i++) await page.keyboard.press(TAB);
        await page.keyboard.press("Enter");
        await page.waitForFunction(() => window.h.sent.length);
        deepStrictEqual(await sends(page), [{ sign: ["png-1"] }], `${who}: required passes on the typed name`);
        deepStrictEqual(errors, [], who);
      } finally {
        await browser.close();
      }
      const off = await open(adapter, viewport, typedOff);
      try {
        await off.page.getByRole("img", { name: "signature pad: empty" }).waitFor();
        strictEqual(await off.page.getByRole("button", { name: "type your name instead: Received by" }).count(), 0, `${who}: typed: false`);
      } finally {
        await off.browser.close();
      }
    }
});

const fixture = JSON.parse(readFileSync(at("../../fixtures/fields/signature.json"), "utf8"));
const script = JSON.parse(readFileSync(at("../../fixtures/fields/steps/signature.json"), "utf8"));

test("the signature fixture's shots, with its script, in HTML and React: the pad form-wide in place at 1440, full screen at 390 × 844 and 844 × 390, done signs it", { timeout: 120000 }, async () => {
  const browser = await webkit.launch();
  try {
    for (const adapter of ["html", "react"])
      for (const size of ["1440x900", "390x844", "844x390"]) {
        const run = await shot({ browser, adapter, size, screen: fixture, steps: script, check: true });
        const who = `${adapter} ${size}`;
        deepStrictEqual([run.faults, run.report.dropped, run.report.files], [[], [], ["received-by.png"]], who);
        const [{ pad, full }] = run.report.signs;
        const changes = (n) => run.trees[n].text.split("change").length - 1;
        if (size === "1440x900") ok(pad[2] >= 600 && full === null && changes("signed") === changes("empty"), `${who}: in place, ${pad}`);
        else deepStrictEqual([full, changes("signed") - changes("empty")], [[0, 0, ...size.split("x").map(Number)], 1], `${who}: full screen, then shown small with change`);
      }
  } finally {
    await browser.close();
  }
});
