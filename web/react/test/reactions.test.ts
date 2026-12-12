import { deepStrictEqual } from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { webkit } from "playwright";
import { paired } from "./pair.ts";

let browser;
before(async () => (browser = await webkit.launch()));
after(() => browser.close());

const markup = (p, b) =>
  p.evaluate(async (b) => {
    window.posts = [];
    window.sent = [];
    const ctx = { screen: String(b.id ?? ""), act: async (a) => (window.posts.push(a), true), tap: () => {}, open: new Set(), theme: window.H.plain, store: { get: () => null, put: () => {} }, held: new Map() };
    document.getElementById("html").replaceChildren(window.H.render(b, ctx));
    window.R.boot(document.getElementById("react"), b, { sent: (a) => (window.sent.push(a), true), dropped: () => {} });
    await new Promise((t) => requestAnimationFrame(t));
  }, b);

test("a reaction chip tap and a picker pick send the same react action from React as from the HTML renderer, and flip the chip at once", async () => {
  const p = await paired(browser);
  const b = JSON.parse(readFileSync(new URL("../../../fixtures/blocks/message-reactions.json", import.meta.url), "utf8"));
  await markup(p, { type: "screen", id: "s", title: "S", blocks: [b] });
  const steps = async (root) => {
    await p.click(`${root} .rxc:nth-child(2)`);
    await p.click(`${root} .rxa`);
    await p.click(".rxp .rxq .rxk:nth-child(5)");
  };
  await steps("#html");
  await steps("#react");
  await p.waitForFunction(() => window.sent.length === 2);
  const [posts, sent, chips] = await p.evaluate(() => [
    window.posts.map(({ action, block, values }) => ({ action, block, values })),
    window.sent.map(({ action, block, values }) => ({ action, block, values })),
    ["#html", "#react"].map((r) => [...document.querySelectorAll(`${r} .rxc:not(.rxa)`)].map((c) => c.getAttribute("aria-label"))),
  ]);
  deepStrictEqual(posts, [
    { action: "react", block: "reactions", values: { emoji: "🎉", on: true } },
    { action: "react", block: "reactions", values: { emoji: "😮", on: true } },
  ]);
  deepStrictEqual(sent, posts);
  deepStrictEqual(chips[1], chips[0]);
  deepStrictEqual(chips[0], ["👍 thumbs up, 3, you reacted", "🎉 party popper, 3, you reacted", "👀 eyes, 1", "😮 face with open mouth, 1, you reacted"]);
  await p.close();
});
