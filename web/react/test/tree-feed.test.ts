import { deepStrictEqual, ok, strictEqual } from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { webkit } from "playwright";
import { clocked, drawn } from "./pair.ts";

const fixture = (k) => JSON.parse(readFileSync(new URL(`../../../fixtures/blocks/${k}.json`, import.meta.url), "utf8"));
const item = (id) => `#root [role=treeitem][data-key="${id}"]`;
const chevron = (id) => `${item(id)} > .trr .trc`;

let browser;
before(async () => (browser = await webkit.launch()));
after(() => browser.close());

const tree = async (b) => {
  const p = await drawn(browser, "react", b);
  await p.locator("#root [role=tree]").waitFor({ state: "attached" });
  return {
    p,
    sent: () => p.evaluate(() => window.sent.map(({ action, block, values }) => ({ action, block, values }))),
    focused: () => p.evaluate(() => document.activeElement?.getAttribute("data-key") ?? document.activeElement?.tagName),
    open: (id) => p.$eval(item(id), (x) => x.getAttribute("aria-expanded")),
  };
};

test("React's tree chevron opens and closes at once and sends toggle with the node and its state, only when toggle is set", async () => {
  const { p, sent, open } = await tree(fixture("tree"));
  await p.click(chevron("workflows"));
  strictEqual(await open("workflows"), "false");
  strictEqual(await p.$(item("ci")), null, "a shut branch draws no children");
  await p.click(chevron("desktop"));
  ok(await p.$(item("desk-lib")));
  deepStrictEqual(await sent(), [
    { action: "toggle", block: "files", values: { id: "workflows", open: false } },
    { action: "toggle", block: "files", values: { id: "desktop", open: true } },
  ]);
  await p.close();
  const fleet = await tree(fixture("tree-fleet"));
  await fleet.p.click(chevron("blocks"));
  ok(await fleet.p.$(item("impl-1137")), "it opened");
  deepStrictEqual(await fleet.sent(), [], "no toggle action, nothing sent");
  await fleet.p.close();
});

test("React's tree moves the focus with the arrow keys, Home, End and type-ahead, and Enter or Space runs a node", async () => {
  const { p, sent, focused, open } = await tree(fixture("tree"));
  strictEqual(await p.$eval(item("tree-rs"), (x) => x.tabIndex), 0, "the selected node is the one in the tab order");
  await p.focus(item("tree-rs"));
  await p.keyboard.press("ArrowDown");
  strictEqual(await focused(), "feed-rs");
  await p.keyboard.press("ArrowUp");
  await p.keyboard.press("ArrowLeft");
  strictEqual(await focused(), "kind", "Left on a leaf goes to its parent");
  await p.keyboard.press("ArrowLeft");
  strictEqual(await open("kind"), "false");
  strictEqual(await focused(), "kind", "the focus stays on the branch it shut");
  await p.keyboard.press("ArrowRight");
  strictEqual(await open("kind"), "true");
  await p.keyboard.press("ArrowRight");
  strictEqual(await focused(), "tree-rs", "Right on an open branch enters its first child");
  await p.keyboard.press("End");
  strictEqual(await focused(), "readme");
  await p.keyboard.press("Home");
  strictEqual(await focused(), "crates");
  await p.keyboard.press("r");
  strictEqual(await focused(), "release", "type-ahead jumps to the next label starting with the key");
  await p.focus(item("desktop"));
  await p.keyboard.press("Enter");
  strictEqual(await open("desktop"), "true", "Enter opens a branch with no tap");
  await p.focus(item("tree-rs"));
  await p.keyboard.press(" ");
  await p.focus(item("more:kind"));
  await p.keyboard.press("Enter");
  await p.click(`${item("tree-rs")} .trab`);
  deepStrictEqual(await sent(), [
    { action: "toggle", block: "files", values: { id: "kind", open: false } },
    { action: "toggle", block: "files", values: { id: "kind", open: true } },
    { action: "toggle", block: "files", values: { id: "desktop", open: true } },
    { action: "open", block: null, values: { id: "tree-rs" } },
    { action: "load", block: "files", values: { cursor: "kind-2", parent: "kind" } },
    { action: "inspect", block: "files", values: { id: "tree-rs" } },
  ]);
  await p.close();
});

test("React's tree filter keeps the hits with their ancestors at once and sends { q } 250 ms after the last key", async () => {
  const b = { ...fixture("tree"), search: { placeholder: "Filter", action: "find" } };
  const { page, close } = await clocked(browser, b, "#root [role=tree]");
  const keys = () => page.$$eval("#root [role=treeitem]", (xs) => xs.map((x) => x.getAttribute("data-key")));
  await page.fill("#root .trq", "fe");
  await page.clock.runFor(200);
  await page.fill("#root .trq", "activity");
  deepStrictEqual(await keys(), ["crates", "blocks", "src", "kind", "feed-rs"], "it filters in place at once");
  await page.clock.runFor(249);
  deepStrictEqual(await page.evaluate(() => window.sent.length), 0);
  await page.clock.runFor(1);
  deepStrictEqual(await page.evaluate(() => window.sent.map(({ action, block, values }) => ({ action, block, values }))), [{ action: "find", block: "files", values: { q: "activity" } }]);
  await page.fill("#root .trq", "nothing-like-it");
  deepStrictEqual(await keys(), []);
  deepStrictEqual(await page.$eval("#root [role=status]", (x) => [x.hidden, x.textContent]), [false, "No file matches"]);
  await close();
});

test("React's list feed style draws an entry's detail blocks only while its disclosure is open, and its controls send the entry id and the earlier cursor", async () => {
  const p = await drawn(browser, "react", fixture("list-feed"));
  await p.locator("#root .fdl").waitFor({ state: "attached" });
  const entry = (id) => `#root .fdi[data-block=row][data-id="${id}"]`;
  const shown = (id) => p.$eval(entry(id), (x) => [x.querySelector(".fdx")?.getAttribute("aria-expanded"), !!x.querySelector(".fdp")]);
  deepStrictEqual(await shown("fd-4"), ["true", true], "open says it starts open");
  deepStrictEqual(await shown("fd-5"), ["false", false], "a shut disclosure draws no detail");
  await p.click(`${entry("fd-5")} .fdx`);
  deepStrictEqual(await shown("fd-5"), ["true", true]);
  strictEqual(await p.$eval(`${entry("fd-5")} .fdp`, (x) => x.textContent.includes("Median 41 ms")), true);
  await p.click(`${entry("fd-4")} .fdx`);
  deepStrictEqual(await shown("fd-4"), ["false", false]);
  await p.click(`${entry("fd-2")} .fdt`);
  await p.click("#root .fdmb");
  deepStrictEqual(await p.evaluate(() => window.sent.map(({ action, block, values }) => ({ action, block, values }))), [
    { action: "open-commit", block: null, values: { id: "fd-2" } },
    { action: "earlier", block: "feed", values: { cursor: "fd-6" } },
  ]);
  await p.close();
});
