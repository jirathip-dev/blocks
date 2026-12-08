import { deepStrictEqual } from "node:assert/strict";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { webkit } from "playwright";
import { rules as axes } from "../../src/gen/schemes.ts";
import { shot } from "../../shot/shot.ts";

const out = mkdtempSync(join(process.env.DROVER_SCRATCH_TARGET ?? tmpdir(), "modal-"));
const blocks = fileURLToPath(new URL("../../../fixtures/blocks/", import.meta.url));

test("at 390 a sheet's and a modal's close button and drag handle are 44 px each way in every look", async () => {
  const looks = [["fit", ""], ...Object.entries(axes).flatMap(([axis, o]) => Object.entries(o).filter(([, css]) => css).map(([k, css]) => [`${axis}=${k}`, css]))];
  const footless = join(out, "footless.css");
  writeFileSync(footless, ".mdf{display:none}");
  const browser = await webkit.launch();
  try {
    for (const [name, css] of looks) {
      const look = join(out, `look-${name}.css`);
      writeFileSync(look, css);
      for (const k of ["sheet", "modal"]) {
        const screen = JSON.parse(readFileSync(join(blocks, `${k}.json`), "utf8"));
        const { seen } = await shot({ screen, browser, probes: true, css: [look, footless] });
        deepStrictEqual(seen.filter((s) => s.rule === "render/tap-target").map((s) => s.detail), [], `${k} in ${name}`);
      }
    }
  } finally {
    await browser.close();
  }
});
