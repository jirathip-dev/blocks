import { ok, strictEqual } from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const at = (p) => fileURLToPath(new URL(p, import.meta.url));
const app = mkdtempSync(join(process.env.DROVER_SCRATCH_TARGET ?? tmpdir(), "css-import-"));
const put = (p, body) => (mkdirSync(join(app, p, ".."), { recursive: true }), writeFileSync(join(app, p), body), join(app, p));
const screen = put("screens/a.json", JSON.stringify({ type: "screen", id: "s", title: "Imports", blocks: [{ type: "text", id: "t", markdown: "Imported rules" }] }));
mkdirSync(join(app, "ui/fonts"), { recursive: true });
copyFileSync(at("../dist/InterVariable.woff2"), join(app, "ui/fonts/probe.woff2"));
put("ui/pad.css", '@import "../theme/palette.css";\n[data-block][data-id="t"] { padding-top: 300px; }\n');
put("theme/palette.css", '[data-block][data-id="t"] { padding-bottom: 100px; }\n');
put("ui/tokens.css", '@import "./pad.css";\n@font-face { font-family: Probe; src: url("./fonts/probe.woff2") format("woff2"); }\n[data-block][data-id="t"] { font-family: Probe, monospace; width: max-content; }\n');
put("ui/missing.css", '@import "./gone.css";\n@font-face { font-family: Gone; src: url("./fonts/gone.woff2"); }\n[data-block][data-id="t"] { font-family: Gone, monospace; width: max-content; }\n');

const drawn = (runs) => {
  const out = join(app, "out");
  const plan = put("plan.json", JSON.stringify({ out, runs: runs.map(([name, css]) => ({ name, screen, size: "390x844", css, scripts: [], kinds: [], steps: [], probes: true })) }));
  const r = spawnSync(process.execPath, ["--no-warnings", at("../shot/cli.ts"), "--plan", plan], { cwd: app, encoding: "utf8" });
  const rect = (name) => JSON.parse(readFileSync(join(out, name, "a.tree.json"), "utf8")).children[0].rect;
  return { r, wide: (name) => rect(name)[2], tall: (name) => rect(name)[3], seen: existsSync(join(out, "seen.json")) ? JSON.parse(readFileSync(join(out, "seen.json"), "utf8")) : null };
};

test("a css file's relative @imports and url()s resolve beside it, and a missing one is a 404 the page sees, never a crash", () => {
  const { r, wide, tall, seen } = drawn([["bare", []], ["tokens", ["ui/tokens.css"]], ["missing", ["ui/missing.css"]]]);
  strictEqual(r.status, 0, r.stderr);
  ok(tall("tokens") >= tall("bare") + 400, `the imported rules left the text ${tall("tokens")} px tall against ${tall("bare")} px bare`);
  ok(wide("tokens") !== wide("missing"), `the font drew ${wide("tokens")} px wide, as wide as the missing one`);
  strictEqual(tall("missing"), tall("bare"));
  ok(Array.isArray(seen), "no seen.json");
});
