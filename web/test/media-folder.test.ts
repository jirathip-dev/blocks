import { strictEqual } from "node:assert/strict";
import { mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { mediaFile } from "../shot/file.ts";

test("media stays inside fixture roots after decoding and symlink resolution", (t) => {
  const root = realpathSync(mkdtempSync(join(tmpdir(), "media-")));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const dir = join(root, "images");
  mkdirSync(dir);
  writeFileSync(join(dir, "a b.png"), "");
  writeFileSync(join(dir, "config.json"), "");
  writeFileSync(join(root, "outside.png"), "");
  symlinkSync(join(root, "outside.png"), join(dir, "link.png"));
  strictEqual(mediaFile([dir], "a%20b.png?v=2"), join(dir, "a b.png"));
  for (const path of ["%2e%2e/outside.png", "link.png", "config.json", "missing.jpg"]) strictEqual(mediaFile([dir], path), null);
});
