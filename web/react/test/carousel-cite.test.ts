import { ok, strictEqual } from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { install } from "../../test/dom.ts";
import { BlocksView } from "../src/index.ts";

install();
document.documentElement = { lang: "en" };

const fixture = (k) => JSON.parse(readFileSync(new URL(`../../../fixtures/${k}.json`, import.meta.url), "utf8"));
const screen = (...blocks) => ({ type: "screen", id: "s", title: "S", blocks });
const draw = (...blocks) => renderToStaticMarkup(createElement(BlocksView, { screen: screen(...blocks), onAction: () => true }));
const has = (html, ...parts) => parts.forEach((p) => ok(html.includes(p), `missing ${p} in ${html}`));

test("React draws a carousel as the DOM renderer does: a labelled region, header buttons, one wrapper per slide, dots and a live line", () => {
  const html = draw(fixture("blocks/carousel"));
  has(html, 'role="region"', 'aria-roledescription="carousel"', 'aria-label="Regional deployments"', 'data-width="medium"', 'data-peek=""');
  has(html, '<div class="car-h"><span class="car-l">Regional deployments</span><button type="button" data-dir="prev" aria-label="Previous item" class="car-b">‹</button><button type="button" data-dir="next" aria-label="Next item" class="car-b">›</button></div>');
  has(html, '<div tabindex="0" class="car-track"><div class="car-item">');
  strictEqual(html.match(/class="car-item"/g).length, 4);
  has(html, '<div aria-hidden="true" class="car-ind"><i class="on"></i><i></i><i></i><i></i></div><span aria-live="polite" class="b-sr">Item 1 of 4</span>');
  has(draw(fixture("stress/carousel-many")), '<div class="car-ind ct">1 / 200</div>');
  const none = draw(fixture("stress/carousel-empty"));
  has(none, '<p class="empty">No items</p>');
  ok(!none.includes("car-track") && !none.includes("car-b"));
});

test("React draws citation pills linked to their source rows, plain without sources, and a sources list as anchored numbered entries", () => {
  const open = fixture("blocks/message-cited");
  open.blocks[1].fold = { open: true };
  const html = draw(open);
  has(html, '<a href="#cited-sources-1" role="doc-noteref" aria-label="Source 1" class="pcite">1</a>', '<a href="#cited-sources-3" role="doc-noteref" aria-label="Source 3" class="pcite">3</a>');
  ok(!html.includes("[1]"));
  has(html, '<ol class="srcl"><li id="cited-sources-1" class="srci"><span aria-hidden="true" class="srcn">1</span><div class="srcm"><a href="https://blocks.dev/docs/prose" target="_blank" rel="noopener" class="srct tap">Prose rhythm<span aria-hidden="true" class="srcx">↗</span></a><span class="srcs">prose.rs:42–68</span><span class="srcb">Three knobs set size, leading and flow.</span></div></li>');
  has(html, 'data-id="cited-sources"', "srcw");
  has(draw({ type: "text", id: "t", parts: [{ part: "para", spans: [{ text: "Hi" }, { text: "[4]", cite: 4 }] }] }), '<span role="doc-noteref" aria-label="Source 4" class="pcite">4</span>');
  has(draw({ type: "list", style: "sources", rows: [{ type: "row", title: "Run", tap: { action: "rerun" } }, { type: "row", title: "Plain" }] }), '<li class="srci"><span aria-hidden="true" class="srcn">1</span><div class="srcm"><button type="button" data-action="rerun" class="srct tap">Run<span aria-hidden="true" class="srcx">›</span></button></div></li>', '<span class="srct">Plain</span>');
});
