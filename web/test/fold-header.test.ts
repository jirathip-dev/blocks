import { ok, strictEqual } from "node:assert/strict";
import { mkdirSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, test } from "node:test";
import { webkit } from "playwright";
import { css, defaultPair } from "../src/core/index.ts";

const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
const sheet = read("../dist/blocks.css");
const body = read("../../fixtures/html/section-fold-open.html") + read("../../fixtures/html/section-fold-shut.html");
const shots = join(process.env.DROVER_SCRATCH_TARGET ?? tmpdir(), "fold-header");

let browser;
before(async () => (browser = await webkit.launch()));
after(() => browser.close());

const header = (page, id) =>
  page.evaluate((id) => {
    const b = document.querySelector(`#${id} .sf`), label = b.querySelector("span");
    const [br, lr] = [b.getBoundingClientRect(), label.getBoundingClientRect()];
    return { chevron: getComputedStyle(b, "::before").content, inset: lr.left - br.left, slack: br.right - lr.right };
  }, id);

test("a folding section's header keeps its chevron and stays start-aligned under each buttons value, at 390 and 1440", async () => {
  mkdirSync(shots, { recursive: true });
  for (const buttons of ["plain", "filled", "pill"])
    for (const width of [390, 1440]) {
      const page = await browser.newPage({ viewport: { width, height: 400 } });
      await page.setContent(`<!doctype html><meta charset=utf-8><style>${sheet}</style><style>${css(defaultPair, { buttons })}</style><body>${body}`);
      await page.screenshot({ path: join(shots, `${buttons}-${width}.png`) });
      for (const [id, glyph] of [["fold-open", '"▾"'], ["fold-shut", '"▸"']]) {
        const h = await header(page, id), at = `${buttons} ${width} ${id}`;
        strictEqual(h.chevron, glyph, `${at}: chevron`);
        ok(h.inset > 0 && h.inset < 24, `${at}: the label starts ${h.inset}px in, past the chevron`);
        ok(h.slack > h.inset, `${at}: the label is not start-aligned (${h.inset}px in, ${h.slack}px spare after)`);
      }
      await page.close();
    }
});

const clean = JSON.parse(read("../../site/looks.json")).clean;
const stacked = read("../../fixtures/html/section-fold-shut.html").replace(' id="fold-shut"', ' id="fold-a"') + read("../../fixtures/html/section-fold-shut.html").replace(' id="fold-shut"', ' id="fold-b"');

test("stacked folding sections render with header padding, divider or quiet card surface, hover state and balanced rhythm at 390 and 1440", async () => {
  for (const [name, schemes, style, scheme] of [
    ["line-light", defaultPair, { frames: "line" }, "light"],
    ["clean-light", clean.schemes, clean.style, "light"],
    ["clean-dark", clean.schemes, clean.style, "dark"],
  ])
    for (const width of [390, 1440]) {
      const page = await browser.newPage({ viewport: { width, height: 600 }, colorScheme: scheme });
      await page.setContent(`<!doctype html><meta charset=utf-8><style>${sheet}</style><style>${css(schemes, style)}</style><body><main>${stacked}</main>`);
      const rest = await page.evaluate(() => {
        const a = document.querySelector("#fold-a .sf");
        const b = document.querySelector("#fold-b .sf");
        const ca = getComputedStyle(a);
        const ra = a.getBoundingClientRect();
        const rb = b.getBoundingClientRect();
        const p = document.createElement("i");
        p.style.color = "var(--card)";
        document.body.append(p);
        const card = getComputedStyle(p).color;
        p.style.color = "var(--fg)";
        const fg = getComputedStyle(p).color;
        const hit = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--hit"));
        return {
          padTop: parseFloat(ca.paddingTop),
          padLeft: parseFloat(ca.paddingLeft),
          height: ra.height,
          hit,
          bg: ca.backgroundColor,
          color: ca.color,
          borderBottom: ca.borderBottomWidth,
          gap: rb.top - ra.bottom,
          card,
          fg,
        };
      });
      await page.hover("#fold-a .sf");
      const hovered = await page.evaluate(() => getComputedStyle(document.querySelector("#fold-a .sf")).backgroundColor);
      await page.close();
      const at = `${name} ${width}: ${JSON.stringify({ rest, hovered })}`;
      ok(rest.padTop >= 6 && rest.padLeft >= 6, at);
      ok(rest.height >= (width < 600 ? 44 : rest.hit) - 1, at);
      strictEqual(rest.color, rest.fg, at);
      if (style.frames === "fill") {
        strictEqual(rest.bg, rest.card, at);
        strictEqual(rest.borderBottom, "0px", at);
        ok(rest.gap >= 4 && rest.gap <= 14, at);
      } else {
        strictEqual(rest.bg, "rgba(0, 0, 0, 0)", at);
        strictEqual(rest.borderBottom, "1px", at);
        ok(rest.gap >= -1 && rest.gap <= 2, at);
      }
      ok(hovered !== rest.bg, at);
    }
});
