import { ok } from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { webkit } from "playwright";
import { css, defaultPair } from "../src/core/index.ts";

const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
const sheet = read("../dist/blocks.css");
const body = read("../../fixtures/html/section-nested.html") + read("../../fixtures/html/section.html");
const clean = JSON.parse(read("../../site/looks.json")).clean;

let browser;
before(async () => (browser = await webkit.launch()));
after(() => browser.close());

const heads = (page) =>
  page.evaluate(() =>
    Object.fromEntries(
      ["nested", "nested-generator", "today"].map((id) => {
        const s = getComputedStyle(document.querySelector(`#${id}>.sh .as-header-label`) ?? document.querySelector(`#${id}>.sh`));
        return [id, { size: parseFloat(s.fontSize), weight: Number(s.fontWeight), color: s.color }];
      }),
    ),
  );

test("a section holding sections draws its header one step larger or bolder than the nested one, which matches a lone section, in each look and scheme", async () => {
  for (const [name, schemes, style, scheme] of [
    ["default-light", defaultPair, {}, "light"],
    ["default-dark", defaultPair, {}, "dark"],
    ["line", defaultPair, { frames: "line" }, "light"],
    ["clean", clean.schemes, clean.style, "light"],
  ])
    for (const width of [390, 1440]) {
      const page = await browser.newPage({ viewport: { width, height: 600 }, colorScheme: scheme });
      await page.setContent(`<!doctype html><meta charset=utf-8><style>${sheet}</style><style>${css(schemes, style)}</style><body><main>${body}</main>`);
      const h = await heads(page), at = `${name} ${width}`;
      const outer = h["nested"], inner = h["nested-generator"], lone = h["today"];
      ok(outer.weight >= inner.weight && outer.size >= inner.size && (outer.weight > inner.weight || outer.size > inner.size), `${at}: outer ${JSON.stringify(outer)} not stronger than nested ${JSON.stringify(inner)}`);
      ok(inner.weight === lone.weight && inner.size === lone.size && inner.color === lone.color, `${at}: the nested header ${JSON.stringify(inner)} differs from a lone section's ${JSON.stringify(lone)}`);
      await page.close();
    }
});
