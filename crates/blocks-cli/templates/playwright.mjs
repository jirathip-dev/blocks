import { existsSync as pwExistsSync } from "node:fs";
import { createRequire as pwCreateRequire } from "node:module";
import { dirname as pwDirname, join as pwJoin, resolve as pwResolve } from "node:path";

export function loadPlaywright(extraDirs) {
  const cwd = process.cwd();
  const baseReq = pwCreateRequire(pwJoin(cwd, "package.json"));
  const envPath = process.env.BLOCKS_PLAYWRIGHT;
  if (envPath) {
    try {
      return baseReq(pwResolve(envPath));
    } catch {
      const r = pwCreateRequire(pwJoin(pwResolve(envPath), "package.json"));
      return r(".");
    }
  }
  try {
    return baseReq("playwright");
  } catch {}
  const subdirs = [
    "node_modules/playwright",
    "web/node_modules/playwright",
    "app/node_modules/playwright",
    "ui/node_modules/playwright",
    "client/node_modules/playwright",
    "frontend/node_modules/playwright",
  ];
  const roots = new Set();
  for (const start of [cwd, ...(extraDirs ?? [])]) {
    let cur = pwResolve(start);
    for (let i = 0; i < 6; i++) {
      roots.add(cur);
      const next = pwDirname(cur);
      if (next === cur) break;
      cur = next;
    }
  }
  for (const root of roots) {
    for (const sub of subdirs) {
      const cand = pwJoin(root, sub);
      if (pwExistsSync(pwJoin(cand, "package.json"))) {
        try {
          return pwCreateRequire(pwJoin(cand, "package.json"))(".");
        } catch {}
      }
    }
  }
  throw new Error(
    "Playwright is not installed or could not be found (checked node_modules/playwright and web/node_modules/playwright; set BLOCKS_PLAYWRIGHT or NODE_PATH)",
  );
}
