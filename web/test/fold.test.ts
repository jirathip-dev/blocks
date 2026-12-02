import { deepStrictEqual, ok, strictEqual } from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const at = (p) => fileURLToPath(new URL(p, import.meta.url));
const out = mkdtempSync(join(process.env.DROVER_SCRATCH_TARGET ?? tmpdir(), "fold-"));
const prose = at("../../fixtures/blocks/prose.json");
const run = (...args) => spawnSync(process.execPath, ["--no-warnings", at("../shot/cli.ts"), ...args], { encoding: "utf8" });

test("a folded code part: the drawn tree matches and the probes are quiet before and after a tap opens all its lines", () => {
  const steps = [{ shot: { name: "shut" } }, { tap: { id: "about" } }, { shot: { name: "open" } }];
  const script = join(out, "fold.json");
  writeFileSync(script, JSON.stringify(steps));
  const r = run("--screen", prose, "--script", script, "--expect", at("../../fixtures/trees/prose.json"), "--check", "--out", join(out, "fold"));
  strictEqual(r.status, 0, r.stderr);
  const tall = (n) => JSON.parse(readFileSync(join(out, "fold", `${n}.tree.json`), "utf8")).rect[3];
  ok(tall("open") !== tall("shut"), `the tap left the prose ${tall("shut")} px tall`);
  const plan = join(out, "probes.plan.json");
  writeFileSync(plan, JSON.stringify({ out: join(out, "probes"), runs: [{ name: "prose", screen: prose, size: "390x844", css: [], scripts: [], kinds: [], steps, probes: true }] }));
  const p = run("--plan", plan);
  strictEqual(p.status, 0, p.stderr);
  deepStrictEqual(JSON.parse(readFileSync(join(out, "probes", "seen.json"), "utf8")), []);
});
