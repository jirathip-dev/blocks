import { deepStrictEqual, strictEqual } from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, test } from "node:test";
import { webkit } from "playwright";
import { shot as probe } from "../shot/probe/contrast.ts";
import { shot } from "../shot/shot.ts";
import { css } from "../src/core/look.ts";
import { defaultPair } from "../src/gen/schemes.ts";

let browser;
before(async () => (browser = await webkit.launch()));
after(() => browser.close());

test("a disabled primary in a screen footer raises no contrast error, light or dark", async () => {
  const dir = mkdtempSync(join(process.env.DROVER_SCRATCH_TARGET ?? tmpdir(), "disabled-"));
  const at = join(dir, "default.css");
  writeFileSync(at, css(defaultPair));
  const screen = {
    type: "screen",
    id: "s",
    title: "Dictation",
    blocks: [{ type: "text", id: "t", text: "Nothing heard yet" }],
    footer: { primary: { label: "Send", action: "send", enabled: false } },
  };
  const low = [];
  for (const scheme of ["light", "dark"]) {
    const r = await shot({ screen, css: [at], scheme, probes: true, browser });
    low.push(...r.seen.filter((s) => s.rule === "render/contrast").map((s) => `${scheme} ${s.at}: ${s.detail}`));
  }
  deepStrictEqual(low, []);
});

test("disabled ancestors exempt text without hiding enabled contrast failures", async () => {
  const page = await browser.newPage();
  await page.setContent(`<div id="root"><style>button,span{background:white;color:#eee}</style>
    <button disabled><span>Disabled</span></button><button aria-disabled="true"><span>Inactive</span></button>
    <button aria-disabled="false">Enabled</button></div>`);
  await page.evaluate(() => { window.at = e => e.textContent; });
  const findings = await probe({ page });
  strictEqual(findings.length, 1);
  strictEqual(findings[0].at, "Enabled");
  await page.close();
});
