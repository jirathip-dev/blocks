import { deepStrictEqual, strictEqual } from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { current, format, parse } from "../src/shell/route.ts";

const f = JSON.parse(readFileSync(new URL("../../fixtures/layouts/routes.json", import.meta.url), "utf8"));

test("routes parse, format and mark the current link as fixtures/layouts/routes.json says", () => {
  for (const c of f.parse) {
    deepStrictEqual(parse(c.hash), c.route, c.hash);
    strictEqual(format(c.route), c.hash);
    deepStrictEqual(parse(c.hash.slice(1)), c.route, c.hash);
  }
  for (const c of f.format) strictEqual(format(c.route), c.hash);
  for (const c of f.current) strictEqual(current(parse(c.hash), f.links), c.link ?? undefined, c.hash);
});
