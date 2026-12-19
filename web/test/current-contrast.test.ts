import { deepStrictEqual } from "node:assert/strict";
import { mkdtempSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { webkit } from "playwright";
import { shot } from "../shot/shot.ts";
import { css } from "../src/core/look.ts";
import { defaultPair } from "../src/gen/schemes.ts";

const file = (p) => fileURLToPath(new URL(p, import.meta.url));
const stat = JSON.parse(readFileSync(file("../../fixtures/blocks/stat-pick-on.json"), "utf8"));
const list = {
  type: "list",
  id: "inbox",
  empty: "No threads",
  rows: [
    { type: "row", id: "t1", key: "#41", title: "Billing thread", subtitle: "Waiting on you", meta: ["2 h ago", "3 replies"], current: true },
    { type: "row", id: "t2", key: "#42", title: "Deploy thread", subtitle: "Settled", meta: ["1 d ago"] },
  ],
};
const screen = { type: "screen", id: "s", title: "Inbox", blocks: [stat, list] };
const block = (name) => JSON.parse(readFileSync(file(`../../fixtures/blocks/${name}.json`), "utf8"));
const agents = { type: "screen", id: "s", title: "Agents", blocks: [block("nav-muted"), block("choice-muted"), { type: "list", id: "l", rows: [block("row-muted")] }] };
const pinned = (name) => {
  const t = JSON.parse(readFileSync(file(`../../themes/${name}/theme.json`), "utf8"));
  const scheme = (mode) => ({ label: t.label, "color-scheme": mode, tokens: t.colours[mode] });
  return css({ light: scheme("light"), dark: scheme("dark") }, { ...t.style, radius: t.radius, space: t.space });
};
const looks = { default: css(defaultPair), ...Object.fromEntries(readdirSync(file("../../themes")).map((n) => [n, pinned(n)])) };

let browser;
before(async () => (browser = await webkit.launch()));
after(() => browser.close());

const lowContrast = async (drawn, sizes) => {
  const dir = mkdtempSync(join(process.env.DROVER_SCRATCH_TARGET ?? tmpdir(), "contrast-"));
  const low = [];
  for (const [name, sheet] of Object.entries(looks)) {
    const at = join(dir, `${name}.css`);
    writeFileSync(at, sheet);
    for (const scheme of ["light", "dark"])
      for (const size of sizes) {
        const r = await shot({ screen: drawn, css: [at], scheme, size, probes: true, browser });
        low.push(...r.seen.filter((s) => s.rule === "render/contrast").map((s) => `${name} ${scheme} ${size} ${s.at}: ${s.detail}`));
      }
  }
  return low;
};

test("muted and toned text on a current row and a picked stat tile reaches 4.5:1 in the default and each pinned look, light and dark", async () => {
  deepStrictEqual(await lowContrast(screen, ["390x844"]), []);
});

test("a muted nav link, chip and row pass render/contrast in the default and each pinned look, light and dark, at 390 and 1440", async () => {
  deepStrictEqual(await lowContrast(agents, ["390x844", "1440x900"]), []);
});
