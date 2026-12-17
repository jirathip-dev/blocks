import { deepStrictEqual, ok } from "node:assert/strict";
import { mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { webkit } from "playwright";
import { shot } from "../shot/shot.ts";

const at = (p) => fileURLToPath(new URL(p, import.meta.url));
const out = mkdtempSync(join(process.env.DROVER_SCRATCH_TARGET ?? tmpdir(), "render-guards-"));
const NEW_RULES = new Set([
  "render/sibling-alignment",
  "render/fixed-escape",
  "render/code-overflow",
  "render/sticky-budget",
]);
const writeCss = (name, css) => {
  const file = join(out, `${name}.css`);
  writeFileSync(file, css);
  return file;
};
const rulesOf = (seen) => [...new Set(seen.map((s) => s.rule))];

let browser;
before(async () => {
  browser = await webkit.launch();
});
after(async () => {
  await browser?.close();
});

const measurePcode = async (longLine) => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  try {
    const css = readFileSync(at("../dist/blocks.css"), "utf8");
    const html = `<!doctype html><meta charset=utf-8><style>${css}</style><body><div id=root><div class="scr"><div class="card"><div class="prose"><div class="pcode" id="c1"><div class="pcode-h"><span class="pcode-l">sh</span></div><pre><code>${longLine}</code></pre></div><div class="pcode pfolded" id="c2"><div class="pcode-h"><span class="pcode-l">sh</span></div><pre><code>short</code></pre><details open><summary class="pfold">Show all</summary><pre><code>${longLine}</code></pre></details></div></div></div></div></div></body>`;
    await page.setContent(html);
    return await page.evaluate(() => {
      const measure = (id, preSel) => {
        const box = document.getElementById(id);
        const pre = box.querySelector(preSel);
        const bs = getComputedStyle(box);
        const ps = getComputedStyle(pre);
        const br = box.getBoundingClientRect();
        const pr = pre.getBoundingClientRect();
        return {
          boxOverflowX: bs.overflowX,
          boxMinWidth: bs.minWidth,
          preOverflowX: ps.overflowX,
          boxRight: br.right,
          preRight: pr.right,
          preScrollW: pre.scrollWidth,
          preClientW: pre.clientWidth,
        };
      };
      return {
        pageScrollW: document.documentElement.scrollWidth,
        c1: measure("c1", ":scope > pre"),
        c2: measure("c2", ":scope > details > pre"),
      };
    });
  } finally {
    await page.close();
  }
};

const assertPcodeMetrics = (metrics) => {
  ok(metrics.pageScrollW <= 390, `page overflowed: ${metrics.pageScrollW}`);
  for (const m of [metrics.c1, metrics.c2]) {
    ok(m.boxOverflowX === "hidden", `expected overflow-x hidden, got ${m.boxOverflowX}`);
    ok(m.boxMinWidth === "0px", `expected min-width 0px, got ${m.boxMinWidth}`);
    ok(m.preOverflowX === "auto", `expected pre overflow-x auto, got ${m.preOverflowX}`);
    ok(m.boxRight <= 390.5, `pcode right ${m.boxRight} exceeded 390`);
    ok(m.preRight <= m.boxRight + 0.5, `pre right ${m.preRight} exceeded pcode right ${m.boxRight}`);
    ok(m.preScrollW > m.preClientW + 20, `expected long line to scroll inside pre (${m.preScrollW} vs ${m.preClientW})`);
  }
};

test("core .pcode CSS contains long unbroken code lines on 390 px viewports with horizontal scroll and zero bleed", async () => {
  const longLine = "https://example.invalid/a/very/long/unbroken/code/identifier/that/exceeds/a/390px/mobile/viewport/width/completely";
  const foldedLines = [
    ...Array.from({ length: 12 }, (_, i) => `line_${i}_short`),
    longLine,
  ].join("\n");
  const screen = {
    type: "screen",
    id: "code-box",
    title: "Code",
    blocks: [
      {
        type: "card",
        id: "wrap",
        title: "Example",
        blocks: [
          {
            type: "text",
            id: "code",
            parts: [
              { part: "code", lang: "sh", text: longLine },
              { part: "code", lang: "sh", fold: 3, text: foldedLines },
            ],
          },
        ],
      },
    ],
  };

  const good = await shot({ screen, size: "390x844", probes: true, browser });
  deepStrictEqual(
    good.seen.filter((s) => ["render/code-overflow", "render/overflow", "render/clipped-text"].includes(s.rule)),
    [],
  );

  assertPcodeMetrics(await measurePcode(longLine));

  const brokenCss = writeCss("broken-pcode", ".b-text div, .b-text pre { overflow: visible; }");
  const bad = await shot({ screen, size: "390x844", css: [brokenCss], probes: true, browser });
  ok(rulesOf(bad.seen).includes("render/code-overflow"), `expected render/code-overflow, got ${JSON.stringify(bad.seen)}`);
});

test("render/sibling-alignment catches flush-left vs inset drift and uneven right gutters, and passes aligned and column layouts", async () => {
  const stacked = {
    type: "screen",
    id: "align",
    title: "Align",
    blocks: [
      { type: "card", id: "c1", title: "Panel one", blocks: [{ type: "text", id: "t1", markdown: "First" }] },
      { type: "card", id: "c2", title: "Panel two", blocks: [{ type: "text", id: "t2", markdown: "Second" }] },
    ],
  };
  const pass = await shot({ screen: stacked, size: "390x844", probes: true, browser });
  deepStrictEqual(pass.seen.filter((s) => s.rule === "render/sibling-alignment"), []);

  const flushCss = writeCss("flush-drift", ".b-card + .b-card { margin-left: 16px; }");
  const flush = await shot({ screen: stacked, size: "390x844", css: [flushCss], probes: true, browser });
  ok(rulesOf(flush.seen).includes("render/sibling-alignment"), JSON.stringify(flush.seen));

  const rightCss = writeCss("right-drift", ".b-card + .b-card { margin-right: 20px; }");
  const uneven = await shot({ screen: stacked, size: "390x844", css: [rightCss], probes: true, browser });
  ok(rulesOf(uneven.seen).includes("render/sibling-alignment"), JSON.stringify(uneven.seen));

  const cols = {
    type: "screen",
    id: "cols-scr",
    title: "Columns",
    blocks: [
      {
        type: "section",
        id: "wrap",
        columns: true,
        blocks: [
          { type: "section", id: "left", header: "Left", blocks: [{ type: "text", id: "lt", markdown: "Left col" }] },
          { type: "section", id: "right", header: "Right", blocks: [{ type: "text", id: "rt", markdown: "Right col" }] },
        ],
      },
    ],
  };
  const wide = await shot({ screen: cols, size: "1440x900", probes: true, browser });
  deepStrictEqual(wide.seen.filter((s) => s.rule === "render/sibling-alignment"), []);
});

test("render/fixed-escape catches fixed overlays inside non-overlay containers and allows legitimate top-level modals and sidebars", async () => {
  const escaped = {
    type: "screen",
    id: "gal",
    title: "Gallery",
    blocks: [
      { type: "section", id: "intro", header: "Intro", blocks: [{ type: "text", id: "n", markdown: "Flow content" }] },
      {
        type: "section",
        id: "sample",
        header: "Sample",
        blocks: [{ type: "modal", id: "m", title: "Escaped", variant: "alert", message: "Covers page", blocks: [] }],
      },
    ],
  };
  const bad = await shot({ screen: escaped, size: "390x844", probes: true, browser });
  ok(rulesOf(bad.seen).includes("render/fixed-escape"), JSON.stringify(bad.seen));

  const fixedCardCss = writeCss("fixed-card", ".b-section + .b-section .b-text { position: fixed; inset: 0; z-index: 6; }");
  const escapedFlow = {
    type: "screen",
    id: "gal2",
    title: "Gallery",
    blocks: [
      { type: "section", id: "intro", header: "Intro", blocks: [{ type: "text", id: "n", markdown: "Flow content" }] },
      { type: "section", id: "sample", header: "Sample", blocks: [{ type: "text", id: "f", markdown: "Overlay" }] },
    ],
  };
  const badFixed = await shot({ screen: escapedFlow, size: "390x844", css: [fixedCardCss], probes: true, browser });
  ok(rulesOf(badFixed.seen).includes("render/fixed-escape"), JSON.stringify(badFixed.seen));

  for (const fixture of ["modal.json", "screen-call-sheet.json", "nav.json"]) {
    const screen = JSON.parse(readFileSync(at(`../../fixtures/blocks/${fixture}`), "utf8"));
    const okRun = await shot({ screen, size: "390x844", probes: true, browser });
    deepStrictEqual(okRun.seen.filter((s) => s.rule === "render/fixed-escape"), [], fixture);
  }
});

test("render/sticky-budget flags bloated sticky/fixed top headers on 390 px phone and passes compact headers and desktop viewports", async () => {
  const screen = {
    type: "screen",
    id: "dash",
    title: "Overview",
    blocks: [
      {
        type: "nav",
        id: "sub",
        label: "Sections",
        variant: "bar",
        groups: [{ links: [{ label: "One", href: "#one" }, { label: "Two", href: "#two" }] }],
      },
      { type: "text", id: "body", markdown: "Main content" },
    ],
  };

  const compact = await shot({ screen, size: "390x844", probes: true, browser });
  deepStrictEqual(compact.seen.filter((s) => s.rule === "render/sticky-budget"), []);

  const tallHeaderCss = writeCss("tall-sticky", ".b-screen > p { min-height: 180px; }");
  const phoneFail = await shot({ screen, size: "390x844", css: [tallHeaderCss], probes: true, browser });
  ok(rulesOf(phoneFail.seen).includes("render/sticky-budget"), JSON.stringify(phoneFail.seen));

  const deskPass = await shot({ screen, size: "1440x900", css: [tallHeaderCss], probes: true, browser });
  deepStrictEqual(deskPass.seen.filter((s) => s.rule === "render/sticky-budget"), []);

  const stackedCss = writeCss("stacked-sticky", ".b-screen > p { min-height: 96px; } .b-nav { position: sticky; top: 96px; min-height: 96px; }");
  const stackedFail = await shot({ screen, size: "390x844", css: [stackedCss], probes: true, browser });
  ok(rulesOf(stackedFail.seen).includes("render/sticky-budget"), JSON.stringify(stackedFail.seen));

  const stackedCustomCss = writeCss("stacked-custom-sticky", ".b-screen > p { min-height: 85px; } .b-text { position: sticky; top: 85px; min-height: 85px; }");
  const stackedCustomFail = await shot({ screen, size: "390x844", css: [stackedCustomCss], probes: true, browser });
  ok(rulesOf(stackedCustomFail.seen).includes("render/sticky-budget"), JSON.stringify(stackedCustomFail.seen));
});

const screenFixtures = () => {
  const dirs = [
    at("../../fixtures/guard/ok/"),
    at("../../fixtures/blocks/"),
    ...readdirSync(at("../../fixtures/screens/"))
      .filter((d) => d.startsWith("sample-"))
      .sort()
      .map((d) => at(`../../fixtures/screens/${d}/`)),
  ];
  const items = [];
  for (const dir of dirs) {
    for (const f of readdirSync(dir).filter((n) => n.endsWith(".json")).sort()) {
      const file = join(dir, f);
      const parsed = JSON.parse(readFileSync(file, "utf8"));
      if (parsed.type === "screen") items.push({ label: `${dir.split("/").slice(-2, -1)[0]}/${f}`, screen: parsed });
    }
  }
  return items;
};

test("existing blocks repo fixtures pass all 4 new render guard rules with zero false positives", async () => {
  for (const { label, screen } of screenFixtures()) {
    for (const size of ["390x844", "1440x900"]) {
      const res = await shot({ screen, size, probes: true, browser });
      deepStrictEqual(res.seen.filter((s) => NEW_RULES.has(s.rule)), [], `${label} ${size}`);
    }
  }
});

test("every fixtures/guard/ok screen draws at 390 and 1440 over no sibling", async () => {
  const dir = at("../../fixtures/guard/ok/");
  const names = readdirSync(dir).filter((n) => n.endsWith(".json")).sort();
  ok(names.includes("ok-choice-question.json"));
  for (const f of names)
    for (const size of ["390x844", "1440x900"]) {
      const res = await shot({ screen: JSON.parse(readFileSync(join(dir, f), "utf8")), size, probes: true, browser });
      deepStrictEqual(res.seen.filter((s) => s.rule === "render/overlap").map((s) => s.at), [], `${f} ${size}`);
    }
});
