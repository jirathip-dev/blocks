import { deepStrictEqual, ok, strictEqual } from "node:assert/strict";
import { test } from "node:test";
import { fixture, open, recorded } from "./webkit.ts";

const web = open({ width: 1440, height: 900 });

const draw = (b) => recorded(web, b);
const entry = (id) => `.fdi[data-block=row][data-id="${id}"]`;
const detail = (id) => web.page.$eval(entry(id), (li) => [li.querySelector(".fdx").getAttribute("aria-expanded"), [...li.querySelectorAll(".fdp [data-block]")].map((b) => b.dataset.id)]);

test("a list styled feed draws each row as one entry on the rail, each node marked with its tone so every tone looks different", async () => {
  await draw(fixture("list-feed"));
  deepStrictEqual(await web.page.$eval("[data-block=list][data-id=feed]", (l) => [l.className, l.getAttribute("role")]), ["fdw b b-list", "group"]);
  deepStrictEqual(await web.page.$eval(".fdl", (l) => [...l.children].map((x) => [x.dataset.block, x.dataset.id, x.getAttribute("role"), x.getAttribute("aria-label")])), [
    ["row", "fd-1", "group", "Review started"],
    ["row", "fd-2", "group", "Pushed 3 commits"],
    ["row", "fd-3", "group", "Gate rerun"],
    ["row", "fd-4", "group", "Check failed"],
    ["row", "fd-5", "group", "Baseline recorded"],
    ["row", "fd-6", "group", "Lane parked"],
  ]);
  const nodes = await web.page.$$eval(".fdn", (ns) => ns.map((n) => [n.className, n.getAttribute("role"), n.getAttribute("aria-label"), getComputedStyle(n).backgroundColor + getComputedStyle(n).borderColor + getComputedStyle(n).boxShadow]));
  deepStrictEqual(
    nodes.map(([c, r, l]) => [c, r, l]),
    [
      ["fdn working", "img", "working"],
      ["fdn ok", "img", "ok"],
      ["fdn warn", "img", "warning"],
      ["fdn bad ic", "img", "error"],
      ["fdn info", "img", "info"],
      ["fdn mute", "img", "muted"],
    ],
  );
  strictEqual(new Set(nodes.map(([, , , look]) => look)).size, 6, "six tones, six looks");
  ok(await web.page.$(`${entry("fd-4")} .fdn.ic > svg`), "an icon entry draws a ringed icon node");
  deepStrictEqual(await web.page.$eval(entry("fd-1"), (li) => [li.querySelector(".fdan").textContent, li.querySelector(".fdtm").textContent, li.querySelector(".fdmt").textContent]), ["conductor", "2m ago", "impl-1137 · round 2"]);
  deepStrictEqual(await web.page.$eval(`${entry("fd-2")} .fdav`, (a) => [a.textContent, a.getAttribute("aria-hidden")]), ["G", "true"]);
});

test("a disclosure opens and shuts an entry's detail blocks, drawing them only while open", async () => {
  await draw(fixture("list-feed"));
  deepStrictEqual(await detail("fd-4"), ["true", ["run-figures"]]);
  strictEqual(await web.page.$eval(`${entry("fd-4")} .fdx`, (x) => x.textContent), "Show the run");
  deepStrictEqual(await detail("fd-5"), ["false", []]);
  await web.page.click(`${entry("fd-4")} .fdx`);
  deepStrictEqual(await detail("fd-4"), ["false", []]);
  await web.page.click(`${entry("fd-5")} .fdx`);
  deepStrictEqual(await detail("fd-5"), ["true", ["measure-note"]]);
  await draw({ ...fixture("list-feed"), rows: [{ type: "row", id: "x", title: "X", detail: [{ type: "text", id: "t", markdown: "hi" }] }] });
  strictEqual(await web.page.$eval(".fdx", (x) => x.textContent), "Details");
});

test("a tapped title runs its tap with the entry's id, and the rail's end loads earlier entries by the cursor", async () => {
  await draw(fixture("list-feed"));
  strictEqual(await web.page.$eval(`${entry("fd-2")} .fdt`, (x) => x.tagName), "BUTTON");
  strictEqual(await web.page.$eval(`${entry("fd-1")} .fdt`, (x) => x.tagName), "SPAN");
  await web.page.click(`${entry("fd-2")} .fdt`);
  deepStrictEqual(await web.page.evaluate(() => window.taps), [{ action: "open-commit", values: { id: "fd-2" } }]);
  ok(await web.page.$(".fdl.more"), "the rail leads on to more");
  strictEqual(await web.page.$eval(".fdmb", (x) => x.textContent), "Load earlier…");
  await web.page.click(".fdmb");
  deepStrictEqual(await web.page.evaluate(() => window.posts), [{ action: "earlier", block: "feed", values: { cursor: "fd-6" } }]);
});

test("a compact feed drops the meta line and the avatars; an empty one draws the list's empty state", async () => {
  await draw(fixture("list-feed-stream"));
  ok(await web.page.$(".fdw.compact"));
  deepStrictEqual(await web.page.$$eval(".fdav, .fdmt, .fdn.ic", (xs) => xs.length), 0);
  deepStrictEqual(await web.page.$$eval(".fdan", (xs) => xs.map((x) => x.textContent)), ["conductor", "conductor"]);
  await draw({ type: "list", style: "feed", id: "none", rows: [], empty: "No activity yet" });
  deepStrictEqual(await web.page.$eval("[data-id=none] .empty", (x) => x.textContent), "No activity yet");
  strictEqual(await web.page.$(".fdl"), null);
});
