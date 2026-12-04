import { deepStrictEqual, ok, strictEqual } from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const at = (p) => fileURLToPath(new URL(p, import.meta.url));
const out = mkdtempSync(join(process.env.DROVER_SCRATCH_TARGET ?? tmpdir(), "menu-"));

test("a menu tap and a key step are dropped in HTML and React until the web's menu slice plays them", () => {
  for (const adapter of ["html", "react"]) {
    const dir = join(out, adapter);
    const r = spawnSync(process.execPath, ["--no-warnings", at("../shot/cli.ts"), "--screen", at("../../fixtures/blocks/screen-menus.json"), "--script", at("../../fixtures/menu/keys.steps.json"), "--adapter", adapter, "--out", dir], { encoding: "utf8" });
    strictEqual(r.status, 0, r.stderr);
    const report = JSON.parse(readFileSync(join(dir, "report.json"), "utf8"));
    for (const d of ["tap brakes menu menu", "tap pack menu menu", "key ArrowDown", "key Enter", "key s", "key Escape"]) ok(report.dropped.includes(d), `${adapter}: ${d} in ${JSON.stringify(report.dropped)}`);
    deepStrictEqual(report.sent, [], adapter);
  }
});
