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
