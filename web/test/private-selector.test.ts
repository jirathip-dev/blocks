import { deepStrictEqual } from "node:assert/strict";
import { test } from "node:test";
import { css } from "../src/core/look.ts";
import { defaultPair, rules } from "../src/gen/schemes.ts";
import { sheet } from "../shot/probe/private-selector.ts";

test("css/private-selector passes every .as-<finish> and flags an .as- class that is no finish", () => {
  deepStrictEqual(sheet(".as-surface, .as-tint, .as-button, .as-mark, .as-screen-label{color:var(--fg)}\n.as-nope{color:var(--fg)}"), [{ line: 2, detail: ".as-nope in .as-nope" }]);
});

test("css/private-selector passes the look css writes for every value of every style axis", () => {
  const found = Object.entries(rules).flatMap(([axis, values]) => Object.keys(values).flatMap((value) => sheet(css(defaultPair, { [axis]: value })).map((f) => `${axis}: ${value}: ${f.detail}`)));
  deepStrictEqual(found, []);
});
