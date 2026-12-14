import { deepStrictEqual } from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { webkit } from "playwright";
import { shot } from "../../shot/shot.ts";
import { apply } from "../../src/core/apply.ts";
import { check } from "../../src/core/check.ts";

const A11Y = new Set(["render/console", "render/no-name", "render/contrast"]);
const CONTRAST_DEBT = new Set(["failed", "card", "phases", "deps", "caret", "chips", "order", "pick-on", "costs", "deliveries", "watch", "term"]);
const owner = (at) => (at.split("/")[1]?.split("#")[1] ?? "").replace(/^[bn]\d+-/, "");
const kept = (s) => A11Y.has(s.rule) && !(s.rule === "render/contrast" && CONTRAST_DEBT.has(owner(s.at)));
const file = process.env.BLOCKS_PROP_CORPUS ?? new URL("../../../fixtures/prop/cases.json", import.meta.url);
const only = process.env.BLOCKS_PROP_SEED;
const cases = JSON.parse(readFileSync(file, "utf8")).cases.filter((c) => only === undefined || String(c.seed) === only);
function canon(v) {
  if (Array.isArray(v)) return v.map(canon);
  if (v && typeof v === "object") return Object.fromEntries(Object.keys(v).sort().map((k) => [k, canon(v[k])]));
  return v;
}

let browser;
before(async () => (browser = await webkit.launch()));
after(() => browser.close());

async function faults(c) {
  const out = [];
  const fault = check(c.screen);
  if (fault.length) out.push(`check() refuses the screen: ${JSON.stringify(fault)}`);
  let now = c.screen;
  for (const [i, ops] of c.steps.entries()) {
    now = apply(now, ops);
    if (!now) return [...out, `step ${i}: apply refused the crate's diff`];
    const f = check(now);
    if (f.length) out.push(`step ${i}: check() refuses the screen after apply: ${JSON.stringify(f)}`);
  }
  if (JSON.stringify(canon(now)) !== JSON.stringify(canon(c.after))) out.push("apply(diff(a, b), a) is not b");
  for (const [name, screen] of [["before", c.screen], ["after", c.after]])
    for (const adapter of ["html", "react"]) {
      const run = await shot({ screen, name, size: "390x844", probes: true, adapter, browser }).catch((e) => ({ seen: [{ rule: "render/console", at: "", detail: String(e) }] }));
      out.push(...run.seen.filter(kept).map((s) => `${adapter} ${name}: ${s.rule} ${s.at}: ${s.detail}`));
    }
  return out;
}

test("seeded screens and the crate's diffs apply, pass check() and draw in HTML and React keeping the accessibility rules", { timeout: 600_000 }, async () => {
  const bad = [];
  for (const [i, c] of cases.entries()) {
    const f = await faults(c);
    if (f.length) bad.push(`seed ${c.seed} (case ${i} of ${cases.length}): ${f.join("; ")}\n  replay only it: BLOCKS_PROP_SEED=${c.seed} node --no-warnings --test web/test/prop/prop.test.ts`);
  }
  deepStrictEqual(bad, [], `${bad.length} of ${cases.length} cases failed:\n${bad.join("\n")}`);
});
