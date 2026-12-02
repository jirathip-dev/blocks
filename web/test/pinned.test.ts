import { deepStrictEqual, notStrictEqual, strictEqual } from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { inflateSync } from "node:zlib";
import { defaultPair } from "../src/gen/schemes.ts";

const at = (p) => fileURLToPath(new URL(p, import.meta.url));
const out = mkdtempSync(join(process.env.DROVER_SCRATCH_TARGET ?? tmpdir(), "pinned-"));
const corner = (png) => {
  const idat = [];
  for (let i = 8; i < png.length; i += png.readUInt32BE(i) + 12) {
    if (png.toString("ascii", i + 4, i + 8) === "IDAT") idat.push(png.subarray(i + 8, i + 8 + png.readUInt32BE(i)));
  }
  return `#${inflateSync(Buffer.concat(idat)).subarray(1, 4).toString("hex")}`;
};
const drawn = (name, extra) => {
  const file = join(out, `${name}.plan.json`);
  const run = { name: "button", screen: at("../../fixtures/blocks/button.json"), size: "390x844", css: [], scripts: [], kinds: [], steps: [], probes: true };
  writeFileSync(file, JSON.stringify({ out: join(out, name), ...extra, runs: [run] }));
  const r = spawnSync(process.execPath, ["--no-warnings", at("../shot/cli.ts"), "--plan", file], { encoding: "utf8" });
  strictEqual(r.status, 0, r.stderr);
  const read = (f) => readFileSync(join(out, name, "button", f));
  return { png: read("button.png"), tree: JSON.parse(read("button.tree.json")), seen: JSON.parse(readFileSync(join(out, name, "seen.json"), "utf8")) };
};

test("a plan's theme is worn in place of the default pair and its banner is a strip across the top that no tree or probe sees", () => {
  const css = at("../../fixtures/theme-repo/gen/acme.css");
  const bg = readFileSync(css, "utf8").match(/--bg: (#[0-9a-f]{6});/)[1];
  const plain = drawn("plain", {});
  const themed = drawn("themed", { theme: { css, json: at("../../fixtures/theme-repo/gen/acme.json") } });
  const bannered = drawn("bannered", { banner: "no theme pinned: Blocks' default look" });
  strictEqual(corner(plain.png), defaultPair.light.tokens["--bg"]);
  notStrictEqual(bg, defaultPair.light.tokens["--bg"]);
  strictEqual(corner(themed.png), bg);
  strictEqual(corner(bannered.png), defaultPair.light.tokens["--fg"]);
  const shape = (n) => ({ ...n, rect: undefined, children: n.children.map(shape) });
  deepStrictEqual(shape(themed.tree), shape(plain.tree));
  deepStrictEqual(bannered.tree, plain.tree);
  deepStrictEqual(bannered.seen, plain.seen);
});
