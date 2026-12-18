import { deepStrictEqual, throws } from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { presentationAttributes, variants } from "../src/core/presentation.ts";

test("host presentation options track native vocabulary", () => {
  const rust = readFileSync(new URL("../../crates/blocks-core/src/theme/presentation.rs", import.meta.url), "utf8");
  const words = [...rust.matchAll(/pub \w+\s*\{\s*([A-Za-z,\s]+)\s*\}/g)].map((m) => m[1].trim().toLowerCase().split(/,\s*/));
  deepStrictEqual(words, Object.values(variants));
  deepStrictEqual(presentationAttributes({}), {});
  deepStrictEqual(presentationAttributes({ rows: "byline", inputs: "filled", dialogs: undefined }), {
    "data-b-rows": "byline", "data-b-inputs": "filled",
  });
  throws(() => presentationAttributes({ rows: "unknown" }));
  throws(() => presentationAttributes({ extra: "unknown" }));
});
