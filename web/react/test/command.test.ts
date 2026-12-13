import { deepStrictEqual, strictEqual } from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { buildSync } from "esbuild";
import { webkit } from "playwright";
import { defaultPair } from "../../src/gen/schemes.ts";
import { css as look } from "../../src/theme.ts";

const web = fileURLToPath(new URL("../../", import.meta.url));
const APP = `
import { createElement, useState } from "react";
import { createRoot } from "react-dom/client";
import { built } from "./src/core/index.ts";
import { BlocksView } from "./react/src/index.ts";
const all = [
  { type: "row", id: "c1", title: "#49 Checkout address form", tap: { action: "issue", values: { n: 49 } } },
  { type: "row", id: "c2", title: "#40 Checkout v2", tap: { action: "issue", values: { n: 40 } } },
  { type: "row", id: "c3", title: "Run check on acme-web", tap: { action: "rerun" } },
];
const bar = (q) => built({ type: "screen", id: "cmd", title: "Go to or run", blocks: [
  { type: "form", id: "find", action: "search", fields: [{ type: "search", name: "q", label: "Search", value: q }] },
  { type: "list", id: "found", empty: "Nothing matches.", rows: all.filter((r) => r.title.toLowerCase().includes(q.toLowerCase())) },
] });
const home = built({ type: "screen", id: "s", blocks: [{ type: "form", id: "f", fields: [{ type: "text", name: "note", label: "Note" }] }] });
function App() {
  const [q, setQ] = useState("");
  const onAction = (a) => {
    window.sent.push([a.screen, a.action, a.values]);
    if (a.action === "search") setQ(String(a.values?.q ?? ""));
    return true;
  };
  return createElement(BlocksView, { screen: home, onAction, command: { screen: bar(q) } });
}
window.sent = [];
createRoot(document.getElementById("root")).render(createElement(App));
`;
const app = buildSync({ stdin: { contents: APP, resolveDir: web, loader: "ts" }, bundle: true, format: "iife", write: false, logLevel: "silent", define: { "process.env.NODE_ENV": '"production"' } }).outputFiles[0].text;
const css = readFileSync(new URL("../../dist/blocks.css", import.meta.url), "utf8");

let browser;
before(async () => (browser = await webkit.launch()));
after(() => browser.close());

async function open(width) {
  const p = await browser.newPage({ viewport: { width, height: 800 } });
  await p.clock.install({ time: new Date("2026-01-01T00:00:00Z") });
  await p.setContent("<div id=root></div>");
  await p.addStyleTag({ content: css });
  await p.addStyleTag({ content: look(defaultPair.light) });
  await p.addScriptTag({ content: app });
  await p.waitForFunction(() => document.querySelector(".b-view input"));
  return p;
}

const mod = (p) => p.evaluate(() => (/Mac|iPhone|iPad/.test(navigator.platform) ? "Meta" : "Control"));
const rows = (p) => p.$$eval("dialog[open] .row.tap", (rs) => rs.map((r) => [r.textContent.trim(), r.getAttribute("aria-selected")]));

for (const width of [1440, 390]) {
  test(`at ${width} the command key opens the palette over a BlocksView with its field focused, from inside a text field too, and the key again or Escape closes it with focus back`, async () => {
    const p = await open(width);
    const key = `${await mod(p)}+k`;
    strictEqual(await p.$$eval("dialog[open]", (d) => d.length), 0);
    await p.focus('.b-view input[type="text"]');
    await p.keyboard.press(key);
    deepStrictEqual(await p.evaluate(() => [document.querySelector("dialog[open] .mdt")?.textContent, document.activeElement?.getAttribute("type"), document.activeElement?.getAttribute("role")]), ["Go to or run", "search", "combobox"]);
    deepStrictEqual(await rows(p), [["#49 Checkout address form", "true"], ["#40 Checkout v2", "false"], ["Run check on acme-web", "false"]]);
    await p.keyboard.press(key);
    strictEqual(await p.$$eval("dialog[open]", (d) => d.length), 0, "the key again closes it");
    await p.keyboard.press(key);
    await p.keyboard.press("Escape");
    deepStrictEqual(await p.evaluate(() => [document.querySelectorAll("dialog[open]").length, document.activeElement?.getAttribute("type")]), [0, "text"], "Escape closes it and focus goes back");
    await p.close();
  });

  test(`at ${width} typing asks the app for the next screen, arrows move the highlight and Enter runs the row and closes the palette`, async () => {
    const p = await open(width);
    await p.keyboard.press(`${await mod(p)}+k`);
    await p.keyboard.type("check");
    await p.clock.runFor(1000);
    await p.waitForFunction(() => document.querySelectorAll("dialog[open] .row.tap").length === 3);
    await p.keyboard.type("out");
    await p.clock.runFor(1000);
    await p.waitForFunction(() => document.querySelectorAll("dialog[open] .row.tap").length === 2);
    await p.keyboard.press("ArrowDown");
    deepStrictEqual(await rows(p), [["#49 Checkout address form", "false"], ["#40 Checkout v2", "true"]]);
    strictEqual(await p.evaluate(() => document.activeElement?.value), "checkout", "the field keeps its focus and text");
    await p.keyboard.press("ArrowDown");
    strictEqual((await rows(p))[1][1], "true", "the highlight stops at the end");
    await p.keyboard.press("Enter");
    const sent = await p.evaluate(() => window.sent.filter((s) => s[1] !== "search"));
    deepStrictEqual(sent, [["cmd", "issue", { n: 40 }]]);
    strictEqual(await p.$$eval("dialog[open]", (d) => d.length), 0, "a run row closes it");
    await p.close();
  });

  test(`at ${width} a click on a row runs it and closes the palette, and a click on the scrim closes it`, async () => {
    const p = await open(width);
    const key = `${await mod(p)}+k`;
    await p.keyboard.press(key);
    await p.click("dialog[open] .row.tap >> nth=2");
    deepStrictEqual(await p.evaluate(() => window.sent), [["cmd", "rerun", null]]);
    strictEqual(await p.$$eval("dialog[open]", (d) => d.length), 0);
    await p.keyboard.press(key);
    const box = await p.locator("dialog[open]").boundingBox();
    if (box.y + box.height < 780) {
      await p.mouse.click(2, 790);
      strictEqual(await p.$$eval("dialog[open]", (d) => d.length), 0, "the scrim closes it");
    }
    await p.close();
  });
}
