import { deepStrictEqual, strictEqual } from "node:assert/strict";
import { test } from "node:test";
import { all, ctx, fixture, part, render } from "../kit.ts";

const text = (e, cls) => part(e, cls)?.textContent;
const line = (e) => [part(e, "stl").tagName, part(e, "stm").getAttribute("aria-hidden"), part(e, "stm").dataset.tone, text(e, "stm"), text(e, "stt"), text(e, "sto")];

for (const [name, kind, said, mark, tone, reopen, body] of [
  ["run-ran", "run", "ran, exit 0", "✓", "ok", "show output", "bar"],
  ["secret-linear", "secret", "Linear connected", "✓", "ok", "manage", "fd"],
  ["choice-picked", "choice", "You picked #1268", "✓", undefined, "change", "pick"],
  ["tool-edited", "tool", "edited src/run.rs", "✓", "ok", "show diff", "toh"],
]) {
  test(`a settled ${kind} draws one line, its whole block folded under its reopen`, () => {
    const b = fixture(name);
    const open = render({ ...b, settled: undefined }, ctx());
    strictEqual(part(open, "stl"), undefined);
    const e = render(b, ctx());
    deepStrictEqual([e.dataset.block, e.getAttribute("role"), e.getAttribute("aria-label")], [kind, open.getAttribute("role"), open.getAttribute("aria-label")]);
    deepStrictEqual(line(e), ["SUMMARY", "true", tone, mark, said, reopen]);
    const d = part(e, "stx");
    deepStrictEqual([d.tagName, d.parentNode, part(d, "stb").parentNode], ["DETAILS", e, d]);
    strictEqual(part(part(d, "stb"), body) !== undefined, true);
  });
}

test("a settled line with no reopen is the line alone, its tone's mark, and no block under it", () => {
  const e = render({ ...fixture("run-ran"), settled: { text: "failed, exit 1", tone: "bad" } }, ctx());
  deepStrictEqual(line(e), ["DIV", "true", "bad", "✕", "failed, exit 1", undefined]);
  deepStrictEqual([part(e, "stx"), part(e, "bar"), all(e).filter((x) => x.tagName === "BUTTON").length], [undefined, undefined, 0]);
  deepStrictEqual(line(render({ ...fixture("run-ran"), settled: { text: "check it", tone: "warn" } }, ctx())).slice(2, 4), ["warn", "!"]);
});

test("a settled block reopened stays open when it is drawn again", () => {
  const c = ctx();
  const d = part(render(fixture("run-ran"), c), "stx");
  strictEqual(d.open, false);
  d.open = true;
  for (const [t, f] of d.listeners) if (t === "toggle") f();
  strictEqual(part(render(fixture("run-ran"), c), "stx").open, true);
  d.open = false;
  for (const [t, f] of d.listeners) if (t === "toggle") f();
  strictEqual(part(render(fixture("run-ran"), c), "stx").open, false);
});
