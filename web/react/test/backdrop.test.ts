import { deepStrictEqual, strictEqual } from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { webkit } from "playwright";
import { served } from "../../test/served.ts";

const FLOCK = JSON.parse(readFileSync(fileURLToPath(new URL("../../../fixtures/blocks/section-backdrop.json", import.meta.url)), "utf8"));
const screen = (flock) => ({ type: "screen", id: "s", blocks: [flock] });
const withMac = (mac) => ({ ...FLOCK, blocks: FLOCK.blocks.map((b) => (b.id === "backdrop-stage" ? { ...b, blocks: b.blocks.map((d) => (d.id === "mac" ? mac : d)) } : b)) });

test("a target re-rendered while an item is perched gets its perch back and React logs no error", async () => {
  const browser = await webkit.launch();
  const p = await served(browser, { viewport: { width: 1440, height: 900 }, reducedMotion: "reduce", ready: (p) => p.clock.install({ time: 0 }) });
  const errors = [];
  p.on("console", (m) => m.type() === "error" && !m.text().startsWith("Failed to load resource") && errors.push(m.text())).on("pageerror", (e) => errors.push(e.message));
  await p.addScriptTag({ url: "/react.js" });
  await p.evaluate((s) => (window.view = window.R.boot(document.getElementById("root"), s, { sent: () => true, dropped: () => {} })), screen(FLOCK));
  const perched = async () => {
    await p.clock.runFor(50);
    return p.evaluate(() => Array.from(document.querySelectorAll(".bd-perch > .bd-f"), (f) => f.closest("[data-id]").dataset.id).sort());
  };
  deepStrictEqual(await perched(), ["mac", "mac", "phone"]);
  const mac = FLOCK.blocks[1].blocks.find((d) => d.id === "mac");
  await p.evaluate((s) => window.view.set(s), screen(withMac({ ...mac, title: "Mac, again" })));
  deepStrictEqual(await perched(), ["mac", "mac", "phone"]);
  await p.evaluate((s) => window.view.set(s), screen(withMac({ type: "text", id: "mac", markdown: "A new Mac" })));
  deepStrictEqual(await perched(), ["mac", "mac", "phone"]);
  strictEqual(await p.locator('[data-id="mac"] > .bd-perch').count(), 1);
  await p.evaluate((s) => window.view.set(s), screen({ ...FLOCK, blocks: [FLOCK.blocks[1]] }));
  await p.clock.runFor(50);
  strictEqual(await p.locator(".bd-perch, .bd-f").count(), 0);
  deepStrictEqual(errors, []);
  await browser.close();
});
