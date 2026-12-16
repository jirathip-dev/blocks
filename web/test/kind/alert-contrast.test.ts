import { deepStrictEqual } from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, test } from "node:test";
import { webkit } from "playwright";
import { shot } from "../../shot/shot.ts";
import { css } from "../../src/core/index.ts";
import { defaultPair } from "../../src/gen/schemes.ts";

const at = (p) => new URL(p, import.meta.url);
const looks = JSON.parse(readFileSync(at("../../../site/looks.json"), "utf8"));
const pinned = (name) => {
  const t = JSON.parse(readFileSync(at(`../../../themes/${name}/theme.json`), "utf8"));
  const scheme = (mode) => ({ label: t.label, "color-scheme": mode, tokens: t.colours[mode] });
  return css({ light: scheme("light"), dark: scheme("dark") }, { ...t.style, radius: t.radius, space: t.space });
};
const sheets = {
  ...Object.fromEntries(Object.entries(looks).map(([name, look]) => [`look ${name}`, css(look.schemes ?? defaultPair, look.style ?? {})])),
  ...Object.fromEntries(readdirSync(at("../../../themes/")).map((n) => [`theme ${n}`, pinned(n)])),
};
const alert = JSON.parse(readFileSync(at("../../../fixtures/blocks/alert.json"), "utf8"));
const screen = { type: "screen", id: "a-bad", title: "Bad alert", blocks: [alert] };

let browser;
before(async () => (browser = await webkit.launch()));
after(() => browser.close());

test("the bad alert fixture passes render/contrast in every look and pinned theme, light and dark, at 390 and 1440", async () => {
  deepStrictEqual(alert.tone, "bad");
  const base = process.env["DROVER_SCRATCH_TARGET"] || tmpdir();
  mkdirSync(base, { recursive: true });
  const dir = mkdtempSync(join(base, "alert-contrast-"));
  const low = [];
  try {
    for (const [name, sheet] of Object.entries(sheets)) {
      const file = join(dir, `${name.replace(" ", "-")}.css`);
      writeFileSync(file, sheet);
      for (const scheme of ["light", "dark"]) {
        for (const size of ["390x844", "1440x900"]) {
          const r = await shot({ browser, screen, size, probes: true, scheme, css: [file] });
          low.push(...r.seen.filter((s) => s.rule === "render/contrast").map((s) => `${name} ${scheme} ${size} ${s.at}: ${s.detail}`));
        }
      }
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
  deepStrictEqual(low, []);
});
