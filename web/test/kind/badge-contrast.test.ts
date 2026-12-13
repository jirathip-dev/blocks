import { deepStrictEqual, match, strictEqual, throws } from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, test } from "node:test";
import { webkit } from "playwright";
import { shot } from "../../shot/shot.ts";
import { css, gated } from "../../src/core/index.ts";
import { defaultPair } from "../../src/gen/schemes.ts";

const at = (p) => new URL(p, import.meta.url);
const looks = JSON.parse(readFileSync(at("../../../site/looks.json"), "utf8"));
const cleanTheme = { css: at("../../../fixtures/theme-repo/gen/clean.neutral.css").pathname };
const screen = {
  type: "screen",
  id: "sig",
  title: "Signature",
  blocks: [
    {
      type: "card",
      id: "c",
      title: "Signature",
      badge: { text: "stand-in", tone: "warn" },
      blocks: [{ type: "text", id: "t", markdown: "Stand-in block" }],
    },
  ],
};

let browser;
before(async () => (browser = await webkit.launch()));
after(() => browser.close());

test("a card with a warn badge passes render/contrast in every look and pinned clean theme, light and dark, at 390 and 1440", async () => {
  const base = process.env["DROVER_SCRATCH_TARGET"] || tmpdir();
  mkdirSync(base, { recursive: true });
  const dir = mkdtempSync(join(base, "badge-contrast-"));
  try {
    const entries = [
      ...Object.entries(looks).map(([name, look]) => {
        if (name === "default") return [name, undefined];
        const file = join(dir, `${name}.css`);
        writeFileSync(file, css(look.schemes ?? defaultPair, look.style ?? {}));
        return [name, { css: file }];
      }),
      ["clean-theme", cleanTheme],
    ];
    for (const [name, theme] of entries) {
      for (const scheme of ["light", "dark"]) {
        for (const size of ["390x844", "1440x900"]) {
          const r = await shot({ browser, screen, size, probes: true, scheme, theme });
          const contrast = r.seen.filter((s) => s.rule === "render/contrast");
          deepStrictEqual(contrast, [], `${name} ${scheme} ${size}`);
        }
      }
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("render/contrast and the scheme gate both reject the old 4.48:1 warn badge pair", async () => {
  const base = process.env["DROVER_SCRATCH_TARGET"] || tmpdir();
  mkdirSync(base, { recursive: true });
  const dir = mkdtempSync(join(base, "badge-old-"));
  const old = join(dir, "old.css");
  try {
    writeFileSync(old, ":root{--fk-a:#927236}\n");
    const r = await shot({ browser, screen, size: "390x844", probes: true, scheme: "light", css: [old] });
    const contrast = r.seen.filter((s) => s.rule === "render/contrast");
    strictEqual(contrast.length > 0, true, JSON.stringify(r.seen));
    match(contrast[0].detail, /^4\.48:1 at 11 px$/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
  const badLight = { ...defaultPair.light, tokens: { ...defaultPair.light.tokens, "--fk-a": defaultPair.light.tokens["--a"] } };
  throws(
    () => gated({ light: badLight, dark: defaultPair.dark }),
    (e) => {
      match(e.message, /light: --fk-a on --bg is 4\.15, under 4\.5/);
      match(e.message, /light: --fk-a on --card is 4\.48, under 4\.5/);
      return true;
    },
  );
});
