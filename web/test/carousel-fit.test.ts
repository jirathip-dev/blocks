import { deepStrictEqual } from "node:assert/strict";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { webkit } from "playwright";
import { shot } from "../shot/shot.ts";

const out = mkdtempSync(join(process.env.DROVER_SCRATCH_TARGET ?? tmpdir(), "car-fit-"));

test("a carousel's long-text stress slides keep their stat items inside the slide at 1440 and 390", async () => {
  const fit = join(out, "car-fit.js");
  writeFileSync(fit, `new MutationObserver(() => { for (const s of document.querySelectorAll(".car-item .st")) { const i = s.closest(".car-item").getBoundingClientRect(), r = s.getBoundingClientRect(); if (r.right > i.right + 1 || s.scrollWidth > s.clientWidth + 1) console.error("stat " + Math.round(r.right) + " past slide " + Math.round(i.right)); } }).observe(document.body, { childList: true, subtree: true });`);
  const screen = JSON.parse(readFileSync(fileURLToPath(new URL("../../fixtures/stress/carousel-long.json", import.meta.url)), "utf8"));
  const browser = await webkit.launch();
  try {
    for (const size of ["1440x900", "390x844"]) {
      const { seen } = await shot({ screen, size, scripts: [fit], probes: true, browser });
      deepStrictEqual(seen.filter((s) => s.rule === "render/console"), [], size);
    }
  } finally {
    await browser.close();
  }
});
