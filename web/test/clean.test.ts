import { deepStrictEqual, ok } from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { webkit } from "playwright";
import { css } from "../src/core/look.ts";

const BASE = "http://blocks.test/";
const at = (p) => new URL(p, import.meta.url);
const clean = JSON.parse(readFileSync(at("../../site/looks.json"), "utf8")).clean;
const side = readFileSync(at("../../fixtures/html/sidebar.html"), "utf8").replaceAll("sd-side", "sd-site");
const blocks = readdirSync(at("../../fixtures/blocks/")).map((f) => JSON.parse(readFileSync(at(`../../fixtures/blocks/${f}`), "utf8")));
let browser;
before(async () => (browser = await webkit.launch()));
after(() => browser.close());

async function measure(style, scheme) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, colorScheme: scheme });
  await page.route("**/*", (r) => {
    const p = r.request().url().slice(BASE.length);
    if (p === "") return r.fulfill({ body: `<!doctype html><meta charset=utf-8><link rel=stylesheet href=blocks.css><style>${css(clean.schemes, style)}</style><body><main id=root>${side}</main>`, contentType: "text/html" });
    if (p === "blocks.js" || p === "blocks.css") return r.fulfill({ body: readFileSync(at(`../dist/${p}`)), contentType: p.endsWith(".css") ? "text/css" : "text/javascript" });
    if (p === "InterVariable.woff2") return r.fulfill({ body: readFileSync(at("../dist/InterVariable.woff2")), contentType: "font/woff2" });
    return r.fulfill({ status: 404 });
  });
  await page.goto(`${BASE}#sd-site`);
  const out = await page.evaluate(async (all) => {
    const B = await import(new URL("blocks.js", location.href).href);
    const ctx = { screen: "clean", act: async () => true, tap: () => {}, open: new Set(), theme: B.plain, store: { get: () => null, put: () => {} } };
    const root = document.getElementById("root");
    for (const b of all) root.append(B.render(b, ctx));
    await document.fonts.load("16px Inter");
    const seen = (e) => {
      const r = e.getBoundingClientRect();
      const c = getComputedStyle(e);
      return r.width > 0 && r.height > 0 && c.visibility !== "hidden" && c.opacity !== "0" && !e.closest("[hidden], code, pre, svg, [aria-hidden=true], .rsg, .b-sr");
    };
    const name = (e) => `${e.closest("[data-block]")?.dataset.block ?? "?"} ${e.tagName.toLowerCase()}.${String(e.className).split(" ")[0]}`;
    const small = new Set();
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      const e = n.parentElement;
      if (e && n.textContent.trim() && seen(e) && parseFloat(getComputedStyle(e).fontSize) < 13) small.add(`${name(e)} ${getComputedStyle(e).fontSize}`);
    }
    const low = new Set();
    for (const e of root.querySelectorAll("a[href], button, [role=button], input:not([type=hidden]), select, summary, textarea")) {
      if (!seen(e) || (e.matches("a") && e.closest("p, li, td, .txr"))) continue;
      const tall = Math.max(e.getBoundingClientRect().height, e.closest("label")?.getBoundingClientRect().height ?? 0, parseFloat(getComputedStyle(e, "::after").height) || 0);
      if (tall < 44) low.add(`${name(e)} ${Math.round(tall)}px`);
    }
    const body = [root, ...root.querySelectorAll(".rt:not(.across .rt, .prs .rt)")].map((e) => [parseFloat(getComputedStyle(e).fontSize), name(e)]);
    const font = getComputedStyle(document.documentElement).fontFamily;
    const cut = [...root.querySelectorAll(".msg.dv>.dvt, .msg.dv>.dvt>span")].filter((e) => e.scrollWidth > e.clientWidth).map((e) => `${e.closest("[data-block]")?.dataset.id ?? "?"} ${e.textContent} ${e.scrollWidth}>${e.clientWidth}`);
    return { cut, small: [...small].sort(), low: [...low].sort(), body: body.filter(([f]) => f < 15).map(([f, n]) => `${n} ${f}`), font, inter: [...document.fonts].some((f) => f.family === "Inter" && f.status === "loaded") };
  }, blocks);
  await page.close();
  return out;
}

test("the clean look on a phone: text at least 13 px, body text at least 15 px and every tap target at least 44 px tall, divider labels uncut, light and dark, in Inter", async () => {
  for (const scheme of ["light", "dark"]) {
    const got = await measure(clean.style, scheme);
    deepStrictEqual({ small: got.small, low: got.low }, { small: [], low: [] }, scheme);
    deepStrictEqual(got.body, [], scheme);
    deepStrictEqual(got.cut, [], scheme);
    ok(got.font.startsWith("Inter,") && got.inter, `${scheme}: ${got.font}`);
  }
});

test("the phone check is real: the clean look with the renderer's own sizes fails it", async () => {
  const got = await measure({ ...clean.style, sizes: "fit" }, "light");
  ok(got.small.length > 0 && got.low.length > 0, JSON.stringify(got));
});
