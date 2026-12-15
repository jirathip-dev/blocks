import { deepStrictEqual, strictEqual } from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { codeLang, codeLines } from "../src/core/syntax.ts";

const cases = JSON.parse(readFileSync(new URL("../../fixtures/syntax/cases.json", import.meta.url), "utf8"));

test("each case reads into the same runs as the Rust reader", () => {
  for (const c of cases) deepStrictEqual(codeLines(c.lang, c.text), c.lines, `${c.lang} ${JSON.stringify(c.text)}`);
});

test("a lang matches without case and an unknown one draws plain", () => {
  strictEqual(codeLang(" Rust ")?.names[0], "rust");
  strictEqual(codeLang("brainfuck"), undefined);
  deepStrictEqual(codeLines("brainfuck", "fn x\n1"), [[[null, "fn x"]], [[null, "1"]]]);
});
