import { deepStrictEqual, ok, strictEqual } from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, test } from "node:test";
import { webkit } from "playwright";
import { shot } from "../../shot/shot.ts";
import { check } from "../../src/core/check.ts";

const at = (p) => new URL(p, import.meta.url);
const read = (p) => JSON.parse(readFileSync(at(p), "utf8"));
const clean = { css: at("../../../fixtures/theme-repo/gen/clean.neutral.css").pathname };
const attachmentScreen = read("../../../fixtures/screens/message-file-attachment.json");
const chatScreen = read("../../../fixtures/screens/composer-pill-queue.json");
const pairScreen = {
  type: "screen",
  id: "pair",
  title: "Pair with studio-mac",
  blocks: [
    { type: "button", id: "ask", label: "Ask to pair", action: "ask" },
    {
      type: "island",
      id: "key",
      name: "device-key",
      fallback: { title: "Sign in with this device's key", subtitle: "Face ID or Touch ID" },
      size: { height: 64 },
    },
  ],
};

let browser;
before(async () => (browser = await webkit.launch()));
after(() => browser.close());

const hard = (seen, size) => seen.filter((s) => s.rule !== "render/truncated" && !(size === "1440x900" && s.rule === "render/tap-target"));

test("attachment with no src draws its extension and name inside the attachment box with no tap-target, contrast or truncation faults", async () => {
  for (const scheme of ["light", "dark"]) {
    for (const size of ["390x844", "1440x900"]) {
      const r = await shot({ browser, screen: attachmentScreen, size, probes: true, scheme, theme: clean });
      deepStrictEqual(r.seen.filter((s) => !(size === "1440x900" && s.rule === "render/tap-target")), [], `${scheme} ${size}`);
    }
  }
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  try {
    await page.setContent(`<!doctype html><meta charset=utf-8><style>${readFileSync(at("../../dist/blocks.css"), "utf8")}${readFileSync(clean.css, "utf8")}</style><div id=root></div>`);
    await page.addScriptTag({ type: "module", content: `import * as B from "data:text/javascript;base64,${readFileSync(at("../../dist/blocks.js")).toString("base64")}"; window.B = B;` });
    await page.waitForFunction(() => window.B);
    const boxes = await page.evaluate((s) => {
      const ctx = { screen: s.id, act: async () => true, tap: () => {}, open: new Set(), theme: window.B.plain, store: { get: () => null, put: () => {} }, drop: () => {}, held: new Map() };
      document.getElementById("root").replaceChildren(window.B.render(s, ctx));
      return Array.from(document.querySelectorAll(".mff"), (box) => {
        const b = box.getBoundingClientRect();
        const ext = box.querySelector(".mfx").getBoundingClientRect();
        const name = box.querySelector(".mfn").getBoundingClientRect();
        const n = box.querySelector(".mfn");
        return {
          w: b.width,
          h: b.height,
          extInside: ext.left >= b.left - 1 && ext.right <= b.right + 1 && ext.top >= b.top - 1 && ext.bottom <= b.bottom + 1,
          nameInside: name.left >= b.left - 1 && name.right <= b.right + 1 && name.top >= b.top - 1 && name.bottom <= b.bottom + 1,
          truncated: n.scrollWidth > n.clientWidth + 1,
        };
      });
    }, attachmentScreen);
    strictEqual(boxes.length, 2);
    for (const box of boxes) ok(box.w >= 44 && box.h >= 44 && box.extInside && box.nameInside && !box.truncated, JSON.stringify(box));
  } finally {
    await page.close();
  }
});

for (const adapter of ["html", "react"])
  test(`${adapter}: clean theme plain chat with pill composer working and queued lines passes render probes at 390 and 1440 in light and dark`, async () => {
    for (const scheme of ["light", "dark"]) {
      for (const size of ["390x844", "1440x900"]) {
        const r = await shot({ browser, screen: chatScreen, size, probes: true, scheme, theme: clean, adapter });
        deepStrictEqual(hard(r.seen, size), [], `${adapter} ${scheme} ${size}`);
      }
    }
  });

for (const adapter of ["html", "react"])
  test(`${adapter}: a button above an island does not overlap it at 390 or 1440 in clean theme`, async () => {
    deepStrictEqual(check(pairScreen), []);
    for (const size of ["390x844", "1440x900"]) {
      const r = await shot({ browser, screen: pairScreen, size, probes: true, theme: clean, adapter });
      deepStrictEqual(hard(r.seen, size), [], `${adapter} ${size}`);
    }
  });

test("clean theme keeps screen title case as-is and formats a route-shaped back path as Back in HTML and React", async () => {
  deepStrictEqual(check(attachmentScreen), []);
  deepStrictEqual(check(chatScreen), []);
  for (const adapter of ["html", "react"]) {
    const r = await shot({ browser, screen: chatScreen, size: "390x844", probes: true, theme: clean, adapter });
    ok(r.trees["shot"].text.includes("‹ Back"), `${adapter}: ${r.trees["shot"].text}`);
    ok(!r.trees["shot"].text.includes("/screens/sessions"), `${adapter}: ${r.trees["shot"].text}`);
  }
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  try {
    await page.setContent(`<!doctype html><meta charset=utf-8><style>${readFileSync(at("../../dist/blocks.css"), "utf8")}${readFileSync(clean.css, "utf8")}</style><div id=root></div>`);
    await page.addScriptTag({ type: "module", content: `import * as B from "data:text/javascript;base64,${readFileSync(at("../../dist/blocks.js")).toString("base64")}"; window.B = B;` });
    await page.waitForFunction(() => window.B);
    const got = await page.evaluate((s) => {
      const ctx = { screen: s.id, act: async () => true, tap: () => {}, open: new Set(), theme: window.B.plain, store: { get: () => null, put: () => {} }, drop: () => {}, held: new Map() };
      document.getElementById("root").replaceChildren(window.B.render(s, ctx));
      return {
        title: document.querySelector(".b-screen__title").innerText,
        back: document.querySelector(".b-back").textContent,
        selects: Array.from(document.querySelectorAll(".cmp .pk select"), (el) => Math.round(el.getBoundingClientRect().height)),
      };
    }, chatScreen);
    strictEqual(got.title, "Flaky e2e on the look sheet");
    strictEqual(got.back, "‹ Back");
    for (const h of got.selects) ok(h >= 44, JSON.stringify(got.selects));
  } finally {
    await page.close();
  }
});

test("render/contrast still flags genuinely low-contrast text on oklab and color(srgb) backgrounds", async () => {
  const base = process.env["DROVER_SCRATCH_TARGET"] || tmpdir();
  mkdirSync(base, { recursive: true });
  const dir = mkdtempSync(join(base, "contrast-"));
  const bad = join(dir, "bad.css");
  try {
    writeFileSync(bad, ".b-text{background:color-mix(in oklab,#ffffff 78%,transparent);color:color(srgb 0.72 0.72 0.72)}\n");
    const r = await shot({
      browser,
      screen: { type: "screen", id: "low", title: "Low", blocks: [{ type: "text", id: "t", markdown: "Hard to read" }] },
      size: "390x844",
      probes: true,
      css: [bad],
      theme: clean,
    });
    const contrast = r.seen.filter((s) => s.rule === "render/contrast");
    strictEqual(contrast.length, 1, JSON.stringify(r.seen));
    strictEqual(contrast[0].at, "screen#low/text#t");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
