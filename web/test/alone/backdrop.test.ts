import { ok, strictEqual } from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { webkit } from "playwright";
import { served } from "../served.ts";

const FLOCK = JSON.parse(readFileSync(fileURLToPath(new URL("../../../fixtures/blocks/section-backdrop.json", import.meta.url)), "utf8"));

test("the section-backdrop sample at 1440, 120 pointer moves and a scroll over the first screen, drops no frame at 60 fps", async () => {
  const browser = await webkit.launch();
  const p = await served(browser, { viewport: { width: 1440, height: 900 }, root: '<div id=root style="padding-bottom:200vh"></div>' });
  await p.evaluate(async (s) => {
    const url = "/blocks.js";
    const B = await import(url);
    const ctx = { screen: "s", act: async () => true, tap: () => {}, open: new Set(), theme: B.plain, store: { get: () => null, put: () => {} } };
    document.getElementById("root").append(B.render(s, ctx));
    window.starts = [];
    window.metering = true;
    const tick = (t) => {
      window.starts.push(t);
      if (window.metering) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, { type: "screen", id: "s", blocks: [FLOCK] });
  await p.waitForFunction(() => Array.from(document.images).every((i) => i.complete) && document.querySelector(".bd[data-live]"));
  for (let i = 0; i < 120; i++) await p.mouse.move(100 + ((i * 37) % 1240), 100 + ((i * 53) % 700));
  await p.evaluate(() => scrollTo({ top: 900, behavior: "smooth" }));
  await p.waitForFunction(() => scrollY >= 900);
  const starts = await p.evaluate(() => ((window.metering = false), window.starts));
  const frames = starts.slice(1).map((t, i) => t - starts[i]);
  await browser.close();
  const t = { frames: frames.length, longest_frame_ms: Math.max(...frames), frames_dropped: frames.filter((f) => f > 1.5 * 16.7).length };
  process.stdout.write(`backdrop frame budget: ${JSON.stringify(t)}\n`);
  ok(t.frames > 30, `${t.frames} frames`);
  if (process.env.GATEKEEPER_HOST === "ci") {
    strictEqual(t.frames_dropped, 0, `longest frame ${t.longest_frame_ms} ms`);
  }
});
