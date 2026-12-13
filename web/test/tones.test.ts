import { ok, strictEqual } from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { webkit } from "playwright";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { BlocksView } from "../react/src/index.ts";
import { built } from "../src/core/built.ts";
import { gate } from "../src/core/gate.ts";
import { gated } from "../src/core/look.ts";
import { defaultPair } from "../src/gen/schemes.ts";
import { css } from "../src/theme.ts";
import { reactJs } from "../shot/shot.ts";
import { install } from "./dom.ts";

install();
const read = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");
const LIGHT = { ...defaultPair.light, tones: { orange: "#c2410c" } };
const DARK = { ...defaultPair.dark, tones: { orange: "#fb923c" } };
const LIGHT_ORANGE = "rgb(194, 65, 12)";
const DARK_ORANGE = "rgb(251, 146, 60)";

const SCREEN = {
  type: "screen",
  id: "quotes",
  title: "Quotes",
  blocks: [
    { type: "card", id: "c1", title: "Quote", tone: "orange", dot: "orange", badge: { text: "Budgetary", tone: "orange" }, subtitle: { text: "Draft", tone: "orange" } },
    { type: "row", id: "r1", title: "Q-1042", subtitle: { text: "Budgetary", tone: "orange" }, badge: { text: "Budgetary", tone: "orange" } },
    { type: "stat", id: "s1", items: [{ label: "Budgetary", value: 4, tone: "orange" }] },
    { type: "chart", id: "ch1", chart: "bar", title: "Pipeline", x: ["Jan", "Feb"], series: [{ name: "Budgetary", values: [12, 18], tone: "orange" }] },
    { type: "media", id: "m1", src: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", alt: "Site", width: 200, height: 100, marks: [{ id: "k1", kind: "pin", at: [0.5, 0.5], tone: "orange" }] },
    { type: "text", id: "t1", markdown: "Budgetary estimate", tone: "orange" },
    { type: "table", id: "tb1", columns: [{ id: "st", label: "Status", kind: "tone" }, { id: "amt", label: "Amount", kind: "text" }], rows: [{ id: "tr1", tone: "orange", cells: { st: { text: "Budgetary", tone: "orange" }, amt: { value: "100", badge: { text: "AUTO", tone: "orange" } } } }] },
    { type: "chips", id: "cp1", action: "pick", options: [{ value: "b", label: "Budgetary", tone: "orange" }] },
    { type: "toast", id: "ts1", title: "Saved", tone: "orange" },
    { type: "steps", id: "sp1", bars: [{ label: "Quote", value: 50, tone: "orange" }] },
    { type: "timeline", id: "tl1", from: "2026-01-01", to: "2026-01-10", tracks: [{ id: "k", title: "Quotes", bars: [{ id: "i1", start: "2026-01-02", end: "2026-01-05", label: "Q-1", tone: "orange" }] }] },
  ],
};

const PARTS = [
  ["cardBadge", ".b-card__badge", "color", null],
  ["cardDot", ".b-card__dot", "backgroundColor", null],
  ["cardSub", ".b-card__subtitle", "color", null],
  ["rowBadge", '[data-id="r1"] .tag', "color", null],
  ["rowSub", '[data-id="r1"] .rs', "color", null],
  ["statVal", '[data-id="s1"] .st b', "color", null],
  ["chartKey", '[data-id="ch1"] .chk', "backgroundColor", null],
  ["chartBar", '[data-id="ch1"] rect.s', "fill", null],
  ["markPin", '[data-id="m1"] .mkpd', "backgroundColor", null],
  ["textColor", '[data-id="t1"]', "color", null],
  ["tableTag", '[data-id="tb1"] .tag:not(.tbdg)', "color", null],
  ["tableCellBadge", '[data-id="tb1"] .tbdg', "color", null],
  ["chipColor", '[data-id="cp1"] button', "color", null],
  ["toastStripe", '[data-id="ts1"]', "backgroundColor", "::before"],
  ["stepsVal", '[data-id="sp1"] .pgv', "color", null],
  ["timelineStripe", '[data-id="tl1"] .tmb', "backgroundColor", "::before"],
] as const;

let browser: Awaited<ReturnType<typeof webkit.launch>>;
before(async () => {
  browser = await webkit.launch();
});
after(() => browser.close());

async function readColors(page: Awaited<ReturnType<typeof browser.newPage>>, id: string): Promise<Record<string, string>> {
  return page.evaluate(
    ([rootId, parts]) => {
      const root = document.getElementById(rootId);
      if (!root) throw new Error(`missing #${rootId}`);
      return Object.fromEntries(
        parts.map(([name, sel, prop, pseudo]) => {
          const e = root.querySelector(sel);
          if (!e) throw new Error(`missing ${sel}`);
          return [name, getComputedStyle(e, pseudo)[prop]];
        }),
      );
    },
    [id, PARTS] as const,
  );
}

test("css emits custom --tone-<name> variables and gate rejects low-contrast custom tones", () => {
  const sheet = css({ light: LIGHT, dark: DARK });
  ok(sheet.includes("--tone-orange:#c2410c"), sheet);
  ok(sheet.includes("--tone-orange:#fb923c"), sheet);
  strictEqual(gate(LIGHT, "tint").length, 0);
  strictEqual(gate(DARK, "tint").length, 0);
  const weak = { ...defaultPair.light, tones: { pale: "#f5f5f5" } };
  ok(gate(weak, "tint").some((m) => m.what.includes("--tone-pale")));
  const mid = { ...defaultPair.light, tones: { soft: "#c96a12" } };
  strictEqual(gate(mid, "tint").length, 0);
  ok(gate(mid, "solid").some((m) => m.what === "--bg on --tone-soft"));
});

test("toned kinds draw declared custom tones in DOM and React", async () => {
  const page = await browser.newPage();
  const blocksCss = read("../dist/blocks.css");
  const blocksJs = read("../dist/blocks.js");
  await page.setContent(`<!doctype html><meta charset=utf-8><style>${blocksCss}</style><style>${css(LIGHT)}</style><div id=dom></div><div id=react></div>`);
  await page.addScriptTag({ content: reactJs() });
  await page.addScriptTag({
    type: "module",
    content: `import * as B from "data:text/javascript;base64,${Buffer.from(blocksJs).toString("base64")}"; window.B = B;`,
  });
  await page.waitForFunction(() => "B" in window);

  await page.evaluate(async (s) => {
    const dom = document.getElementById("dom");
    const react = document.getElementById("react");
    if (!dom || !react) throw new Error("missing roots");
    const ctx = { screen: "quotes", act: async () => true, tap: () => {}, open: new Set(), theme: window.B.plain, store: { get: () => null, put: () => {} }, held: new Map() };
    dom.replaceChildren(window.B.render(s, ctx));
    window.R.boot(react, s, { sent: () => true, dropped: () => {} });
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  }, SCREEN);

  for (const which of ["dom", "react"] as const) {
    for (const [part, color] of Object.entries(await readColors(page, which))) {
      strictEqual(color, LIGHT_ORANGE, `${which}.${part}`);
    }
  }
  await page.close();
});

test("BlocksView emits declared custom --tone-<name> variables from its look prop in light and dark modes", async () => {
  const look = gated({ light: LIGHT, dark: DARK });
  const screen = built(SCREEN);
  const lightHtml = renderToStaticMarkup(createElement(BlocksView, { screen, onAction: () => true, look, mode: "light" }));
  const darkHtml = renderToStaticMarkup(createElement(BlocksView, { screen, onAction: () => true, look, mode: "dark" }));
  ok(lightHtml.includes("--tone-orange:#c2410c"), lightHtml);
  ok(darkHtml.includes("--tone-orange:#fb923c"), darkHtml);

  const page = await browser.newPage();
  const blocksCss = read("../dist/blocks.css");
  await page.setContent(`<!doctype html><meta charset=utf-8><style>${blocksCss}</style><div id=light>${lightHtml}</div><div id=dark>${darkHtml}</div>`);
  for (const [part, color] of Object.entries(await readColors(page, "light"))) strictEqual(color, LIGHT_ORANGE, `light.${part}`);
  for (const [part, color] of Object.entries(await readColors(page, "dark"))) strictEqual(color, DARK_ORANGE, `dark.${part}`);
  await page.close();
});

