import { deepStrictEqual, ok, strictEqual } from "node:assert/strict";
import { mock, test } from "node:test";
import { fixture, open, recorded } from "./webkit.ts";
import { all, ctx, render } from "../kit.ts";

const web = open({ width: 1440, height: 900 });

const draw = (b) => recorded(web, b);

const items = () =>
  web.page.$$eval("[role=treeitem]", (xs) =>
    xs.map((x) => [x.dataset.key, ...["aria-level", "aria-posinset", "aria-setsize", "aria-selected", "aria-expanded"].map((a) => x.getAttribute(a)), x.tabIndex].join(" ")),
  );
const focused = () => web.page.evaluate(() => document.activeElement?.dataset.key ?? document.activeElement?.tagName);
const sent = () => web.page.evaluate(() => window.posts);
const key = async (k) => web.page.keyboard.press(k);
const item = (id) => `[role=treeitem][data-key="${id}"]`;
const chevron = (id) => `${item(id)} > details > .trr .trc`;

test("a tree is named, each node a treeitem with its level, place, selection and open state, and only the selected one in the tab order", async () => {
  await draw(fixture("tree"));
  deepStrictEqual(await web.page.$eval("[role=tree]", (t) => [t.tagName, t.getAttribute("aria-label")]), ["UL", "Repository"]);
  deepStrictEqual(await items(), [
    "crates 1 1 3 false true -1",
    "blocks 2 1 2 false true -1",
    "src 3 1 1 false true -1",
    "kind 4 1 2 false true -1",
    "tree-rs 5 1 4 true  0",
    "feed-rs 5 2 4 false  -1",
    "list-rs 5 3 4 false  -1",
    "more:kind 5 4 4   -1",
    "lib-rs 4 2 2 false  -1",
    "desktop 2 2 2 false false -1",
    "workflows 1 2 3 false true -1",
    "ci 2 1 2 false  -1",
    "release 2 2 2 false  -1",
    "readme 1 3 3 false  -1",
  ]);
  deepStrictEqual(await web.page.$$eval(`${item("kind")} > details > [role=group] > [role=treeitem]`, (xs) => xs.length), 4, "children sit in a group");
  deepStrictEqual(await web.page.$$eval(`${item("tree-rs")} > .trr .trg > i`, (xs) => xs.length), 4, "a guide rail per ancestor");
  strictEqual(await web.page.$eval(item("ci"), (x) => x.getAttribute("aria-description")), "2 failing, error");
});

test("the arrow keys move the focus, open and close branches; Home and End jump; Enter runs a tap or opens a branch", async () => {
  await draw(fixture("tree"));
  await web.page.focus(item("tree-rs"));
  await key("ArrowDown");
  strictEqual(await focused(), "feed-rs");
  await key("ArrowUp");
  await key("ArrowLeft");
  strictEqual(await focused(), "kind", "Left on a leaf goes to its parent");
  await key("ArrowLeft");
  strictEqual(await web.page.$eval(item("kind"), (x) => x.getAttribute("aria-expanded")), "false");
  strictEqual(await web.page.$(item("tree-rs")), null, "a shut branch draws no children");
  strictEqual(await focused(), "kind", "the focus stays on the branch it shut");
  await key("ArrowRight");
  strictEqual(await web.page.$eval(item("kind"), (x) => x.getAttribute("aria-expanded")), "true");
  await key("ArrowRight");
  strictEqual(await focused(), "tree-rs", "Right on an open branch enters its first child");
  await key("End");
  strictEqual(await focused(), "readme");
  await key("Home");
  strictEqual(await focused(), "crates");
  await key("r");
  strictEqual(await focused(), "release", "type-ahead jumps to the next label starting with the key");
  await web.page.focus(item("desktop"));
  await key("Enter");
  strictEqual(await web.page.$eval(item("desktop"), (x) => x.getAttribute("aria-expanded")), "true", "Enter opens a branch with no tap");
  await web.page.focus(item("tree-rs"));
  await key(" ");
  deepStrictEqual(await web.page.evaluate(() => window.taps), [{ action: "open", values: { id: "tree-rs" } }], "Space runs the node's tap with its id");
});

test("a chevron opens and closes at once, sending toggle with the node and its state only when toggle is set", async () => {
  await draw(fixture("tree"));
  await web.page.click(chevron("workflows"));
  strictEqual(await web.page.$eval(item("workflows"), (x) => x.getAttribute("aria-expanded")), "false");
  strictEqual(await web.page.$(item("ci")), null);
  await web.page.click(chevron("desktop"));
  deepStrictEqual(await sent(), [
    { action: "toggle", block: "files", values: { id: "workflows", open: false } },
    { action: "toggle", block: "files", values: { id: "desktop", open: true } },
  ]);
  ok(await web.page.$(item("desk-lib")));
  await draw(fixture("tree-fleet"));
  await web.page.click(chevron("blocks"));
  ok(await web.page.$(item("impl-1137")), "it opened");
  deepStrictEqual(await sent(), [], "no toggle action, nothing sent");
});

test("a branch's load-more row sends its page with the cursor and the parent; a node's buttons send their action with the node's id", async () => {
  await draw(fixture("tree"));
  strictEqual(await web.page.$eval(item("more:kind"), (x) => x.textContent), "+ Load more…");
  await web.page.click(item("more:kind"));
  await web.page.focus(item("more:kind"));
  await key("Enter");
  await web.page.click(`${item("tree-rs")} .trab`);
  deepStrictEqual(await sent(), [
    { action: "load", block: "files", values: { cursor: "kind-2", parent: "kind" } },
    { action: "load", block: "files", values: { cursor: "kind-2", parent: "kind" } },
    { action: "inspect", block: "files", values: { id: "tree-rs" } },
  ]);
  deepStrictEqual(await web.page.evaluate(() => window.taps), [], "a button does not run the row's tap");
  strictEqual(await web.page.$eval(`${item("tree-rs")} .tram`, (x) => x.getAttribute("aria-label")), "More: tree.rs");
});

test("the filter keeps the nodes whose label or subtitle hit with their ancestors, and shows the empty text when none is left", async () => {
  await draw(fixture("tree"));
  await web.page.fill(".trq", "activity");
  deepStrictEqual((await items()).map((x) => x.split(" ")[0]), ["crates", "blocks", "src", "kind", "feed-rs"]);
  strictEqual(await web.page.$eval("[role=status]", (x) => x.hidden), true);
  await web.page.fill(".trq", "nothing-like-it");
  deepStrictEqual(await items(), []);
  deepStrictEqual(await web.page.$eval("[role=status]", (x) => [x.hidden, x.textContent]), [false, "No file matches"]);
  await web.page.click(".trx");
  strictEqual((await items()).length, 14, "clear brings every node back");
});

test("a filter with an action sends { q } 250 ms after the last key", () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  try {
    const posts = [];
    const b = { ...fixture("tree"), search: { placeholder: "Filter", action: "find" } };
    const t = render(b, ctx({ act: async (a) => (posts.push(a), true) }));
    const input = all(t).find((x) => x.tagName === "INPUT");
    const type = (v) => ((input.value = v), input.listeners.filter(([k]) => k === "input").forEach(([, f]) => f()));
    type("fe");
    mock.timers.tick(200);
    type("feed");
    mock.timers.tick(249);
    deepStrictEqual(posts, []);
    mock.timers.tick(1);
    deepStrictEqual(posts, [{ action: "find", block: "files", values: { q: "feed" } }]);
    const shown = all(t).filter((x) => x.getAttribute("role") === "treeitem").map((x) => x.dataset.key);
    deepStrictEqual(shown, ["crates", "blocks", "src", "kind", "feed-rs"], "it filters in place at once");
  } finally {
    mock.timers.reset();
  }
});
