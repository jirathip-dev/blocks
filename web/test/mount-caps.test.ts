import { notStrictEqual, ok } from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

const file = (p) => fileURLToPath(new URL(p, import.meta.url));

test("mount() rejects missing file or mic handlers at compile time when layout declares those capabilities", () => {
  const r = spawnSync(file("../node_modules/.bin/tsc"), ["-p", file("mount-caps/tsconfig.json"), "--pretty", "false"], { encoding: "utf8" });
  notStrictEqual(r.status, 0, r.stdout + r.stderr);
  const errors = r.stdout.split("\n").filter((l) => l.includes("error TS"));
  ok(errors.length === 2, r.stdout);
  ok(errors.some((l) => l.includes("mount-caps/missing-file.ts(17,")), r.stdout);
  ok(errors.some((l) => l.includes("mount-caps/missing-mic.ts(18,")), r.stdout);
  ok(r.stdout.includes("Property 'file' is missing"), r.stdout);
  ok(r.stdout.includes("Property 'mic' is missing"), r.stdout);
  ok(!r.stdout.includes("mount-caps/ok.ts"), r.stdout);
});
