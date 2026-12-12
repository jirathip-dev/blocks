import { ok, strictEqual } from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import fc from "fast-check";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { install } from "../../test/dom.ts";
import { BlocksView } from "../src/index.ts";

install();
document.documentElement = { lang: "en" };

const blocksDir = new URL("../../../fixtures/blocks/", import.meta.url);
const render = (screen) => renderToStaticMarkup(createElement(BlocksView, { screen, onAction: () => true }));
const idArb = fc.stringMatching(/^[a-z][a-z0-9-]{0,7}$/);

test("law: BlocksView renders arbitrary screens deterministically, escapes HTML safely and falls back on unknown kinds", () => {
  const leafArb = fc.oneof(
    fc.record({ type: fc.constant("row"), id: idArb, title: fc.string({ minLength: 1, maxLength: 32 }) }),
    fc.record({ type: fc.constant("button"), id: idArb, label: fc.string({ minLength: 1, maxLength: 24 }), action: idArb }),
    fc.record({ type: fc.constant("text"), id: idArb, text: fc.string({ maxLength: 32 }) }),
    fc.record({ type: fc.constant("card"), id: idArb, title: fc.string({ minLength: 1, maxLength: 24 }) }),
    fc.record({ type: fc.constant("future_unknown"), id: idArb, fallback: fc.record({ title: fc.string({ minLength: 1, maxLength: 24 }) }) }),
  );
  fc.assert(
    fc.property(fc.array(leafArb, { minLength: 1, maxLength: 5 }), (blocks) => {
      const seen = new Set();
      const unique = blocks.filter((b) => (seen.has(b.id) ? false : (seen.add(b.id), true)));
      const screen = { type: "screen", id: "prop-s", title: "Prop", blocks: unique };
      const first = render(screen);
      strictEqual(first, render(screen));
      ok(!first.includes("<script>"), "user text must never inject raw script tags");
      for (const b of unique) {
        ok(first.includes(`data-id="${b.id}"`), `missing data-id for ${b.id}`);
        if (b.type === "future_unknown") ok(first.includes("data-fallback"), "unknown kind must render fallback");
      }
    }),
    { numRuns: 150 },
  );
});

test("BlocksView renders every fixtures/blocks/*.json file cleanly via renderToStaticMarkup with deterministic output", () => {
  const files = readdirSync(blocksDir).filter((f) => f.endsWith(".json")).sort();
  ok(files.length > 50, `expected >50 block fixtures, got ${files.length}`);
  for (const file of files) {
    const screen = JSON.parse(readFileSync(new URL(file, blocksDir), "utf8"));
    const html = render(screen);
    ok(html.length > 0, `${file} rendered empty`);
    strictEqual(html, render(screen), `${file} render not deterministic`);
  }
});

test("BlocksView draws tel: and sms: rows from fixtures/links/screen.json as links and drops unsafe schemes", () => {
  const f = JSON.parse(readFileSync(new URL("../../../fixtures/links/screen.json", import.meta.url), "utf8"));
  const html = render(f.screen);
  for (const u of ["https://example.org/a", "mailto:ops@example.org", "/docs", "/about", "tel:+66812345678", "sms:+66812345678"]) {
    ok(html.includes(`href="${u}"`), `${u} not linked in React output`);
  }
  ok(!html.toLowerCase().includes("javascript:"), "unsafe javascript: href leaked");
  ok(!html.toLowerCase().includes('href="data:'), "unsafe data: href leaked");
});
