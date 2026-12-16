import { deepStrictEqual } from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { webkit } from "playwright";
import { shot } from "../shot/shot.ts";

test("a pages block with its pdf in a 320px side column keeps its toolbar inside the screen at 1440", async () => {
  const doc = JSON.parse(readFileSync(fileURLToPath(new URL("../../fixtures/blocks/pages.json", import.meta.url)), "utf8"));
  const screen = {
    type: "screen",
    id: "quote-screen",
    title: "Quote",
    blocks: [
      { type: "section", id: "main", header: "Quote", blocks: [{ type: "text", id: "body", markdown: "The quote and its terms." }] },
      { type: "section", id: "aside", header: "Document", side: true, blocks: [doc] },
    ],
  };
  const browser = await webkit.launch();
  try {
    const { seen } = await shot({ screen, size: "1440x900", probes: true, browser });
    deepStrictEqual(seen.filter((s) => s.rule === "render/overflow"), []);
  } finally {
    await browser.close();
  }
});
