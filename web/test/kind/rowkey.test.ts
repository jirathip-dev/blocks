import { deepStrictEqual, ok, strictEqual } from "node:assert/strict";
import { test } from "node:test";
import { fixture, open } from "./webkit.ts";

const web = open({ width: 390, height: 900 });
const long = { ...fixture("row"), title: "A much longer title than fits a phone, so it has to wrap well past the width of the row: blocks-row-key-long-title" };

const draw = (block) =>
  web.page.evaluate((block) => {
    const B = window.B;
    const ctx = { screen: "s", act: async () => true, tap: () => {}, open: new Set(), theme: B.plain, store: { get: () => null, put: () => {} } };
    document.getElementById("root").replaceChildren(B.render({ type: "screen", id: "s", blocks: [block] }, ctx));
    const at = (c) => document.querySelector(`.b-row__${c}`);
    const [key, title] = [at("key"), at("title")];
    const box = (e) => e.getBoundingClientRect();
    const mute = getComputedStyle(document.body).getPropertyValue("--mute").trim();
    const probe = document.createElement("i");
    probe.style.color = mute;
    document.body.append(probe);
    return {
      order: [...at("title").parentElement.children].slice(0, 2).map((e) => e.className),
      read: at("title").parentElement.textContent.indexOf("#686") < at("title").parentElement.textContent.indexOf(title.textContent),
      key: key.textContent,
      clipped: key.scrollWidth > key.clientWidth,
      line: box(title).top - box(key).top,
      gap: box(title).left - box(key).right,
      colour: [getComputedStyle(key).color, getComputedStyle(probe).color],
      size: [getComputedStyle(key).fontSize, getComputedStyle(title).fontSize],
      within: box(title).right <= document.getElementById("root").getBoundingClientRect().right + 1,
    };
  }, block);

test("a row's key draws before its title on the title's line, muted at the title's size, and a long title wraps beside it while the key stays whole", async () => {
  const r = await draw(long);
  deepStrictEqual(r.order, ["rk b-row__key", "rt b-row__title as-title-label"]);
  ok(r.read, "the key is read before the title");
  strictEqual(r.key, "#686");
  strictEqual(r.clipped, false, "the key is never cut");
  ok(Math.abs(r.line) < 1, `title starts on the key's line: ${r.line}`);
  ok(r.gap >= 0, `title after the key: ${r.gap}`);
  strictEqual(r.colour[0], r.colour[1], "the key is --mute");
  strictEqual(r.size[0], r.size[1], "the key is the title's size");
  ok(r.within, "the long title keeps inside the row");
});

test("a row with no key draws no key", async () => {
  const { key: _, ...plain } = long;
  const n = await web.page.evaluate((block) => {
    const B = window.B;
    const ctx = { screen: "s", act: async () => true, tap: () => {}, open: new Set(), theme: B.plain, store: { get: () => null, put: () => {} } };
    document.getElementById("root").replaceChildren(B.render({ type: "screen", id: "s", blocks: [block] }, ctx));
    return document.querySelectorAll(".b-row__key").length;
  }, plain);
  strictEqual(n, 0);
});
