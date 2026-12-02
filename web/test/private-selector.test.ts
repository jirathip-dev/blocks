import { deepStrictEqual } from "node:assert/strict";
import { test } from "node:test";
import { sheet } from "../shot/probe/private-selector.ts";

test("css/private-selector passes every .as-<finish> and flags an .as- class that is no finish", () => {
  deepStrictEqual(sheet(".as-surface, .as-tint, .as-button, .as-mark, .as-screen-label{color:var(--fg)}\n.as-nope{color:var(--fg)}"), [{ line: 2, detail: ".as-nope in .as-nope" }]);
});
