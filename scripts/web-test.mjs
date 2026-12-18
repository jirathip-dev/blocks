#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const mode = process.argv[2];
const root = fileURLToPath(new URL("../web/", import.meta.url));
const isBrowser = (file) => /playwright|webkit|shot\/cli\.ts|shot\/shot\.ts|\/pair\.ts|npm["']?\s*,\s*\["pack"/.test(readFileSync(file, "utf8"));
const list = (dir) =>
  readdirSync(join(root, dir))
    .filter((f) => f.endsWith(".test.ts"))
    .sort()
    .map((f) => join(root, dir, f));

const webAll = [...list("test"), ...list("test/kind")];
const reactAll = list("react/test");
let files;
if (mode === "unit") files = webAll.filter((f) => !isBrowser(f));
else if (mode === "browser") files = [...webAll.filter(isBrowser), ...list("test/alone")];
else if (mode === "react-unit") files = reactAll.filter((f) => !isBrowser(f));
else if (mode === "react-smoke") files = [...reactAll.filter((f) => !isBrowser(f)), join(root, "react/test/smoke.test.ts")];
else if (mode === "react-browser") files = reactAll.filter((f) => isBrowser(f) && !f.endsWith("/smoke.test.ts"));
else {
  process.stderr.write("usage: web-test.mjs <unit|browser|react-unit|react-smoke|react-browser>\n");
  process.exit(2);
}

const r = spawnSync(process.execPath, ["--no-warnings", "--test", "--test-force-exit", ...files], { cwd: root, stdio: "inherit" });
process.exit(r.status ?? 1);
