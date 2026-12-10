import { deepStrictEqual, ok } from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { webkit } from "playwright";
import { css } from "../../src/theme.ts";

const BASE = "http://blocks.test/";
const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
const looks = JSON.parse(read("../../../site/looks.json"));

let browser;
before(async () => (browser = await webkit.launch()));
after(() => browser.close());

const open = async (look, reducedMotion = "no-preference") => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion });
  const html = `<!doctype html><meta charset=utf-8><style>${read("../../dist/blocks.css")}</style><body><div id=root></div><script type=module>import * as B from "./blocks.js"; window.B = B;</script>`;
  await page.route("**/*", (r) => (r.request().url().endsWith("/blocks.js") ? r.fulfill({ body: read("../../dist/blocks.js"), contentType: "text/javascript" }) : r.fulfill({ body: html, contentType: "text/html" })));
  await page.goto(BASE);
  await page.waitForFunction(() => window.B);
  await page.evaluate(
    ([look, sheet, terminal]) => {
      const B = window.B;
      if (look) document.documentElement.dataset.look = look;
      document.head.append(Object.assign(document.createElement("style"), { textContent: sheet }));
      window.sent = [];
      const ctx = { screen: "s", act: async (a) => (window.sent.push(a), true), tap: () => {}, open: new Set(), theme: B.plain, store: { get: () => null, put: () => {} } };
      const rows = ["idle", "working", "done", "needs", "fail"].map((state) => ({ type: "row", id: `run-${state}`, title: state, figure: { state } }));
      const blocks = [
        { type: "section", id: "runs", header: "active runs", blocks: [{ type: "list", id: "list", rows }] },
        { type: "section", id: "looks", header: "look", blocks: [] },
        { type: "face", id: "caret", name: "caret", face: "kook", state: "working" },
        { type: "message", id: "said", role: "agent", name: "runner", blocks: [] },
        terminal,
        { type: "keyrow", id: "keys", action: "key" },
      ];
      document.getElementById("root").replaceChildren(B.render({ type: "screen", id: "s", title: "caret", blocks }, ctx));
    },
    [look, css((looks[look ?? "default"] ?? looks.terminal).schemes ?? looks.terminal.schemes), JSON.parse(read("../../../fixtures/blocks/terminal.json"))],
  );
  return page;
};

const moving = (page) =>
  page.evaluate(() => {
    const at = (a) => {
      const t = a.effect?.target;
      const p = a.effect?.pseudoElement ?? "";
      const kinds = [
        [".face", "face"],
        [".txc", "cursor"],
        [".rsg", "glyph"],
        [".mav", "avatar"],
      ];
      const hit = kinds.find(([sel]) => (sel === ".face" ? t?.closest(sel) : t?.matches(sel)));
      return `${hit ? hit[1] : "other"}${p}`;
    };
    return [...new Set(document.getAnimations().map(at))].sort();
  });

test("the key row: ctrl latches for the next key only, a second ctrl lets go, and each tap sends the key's name", async () => {
  const page = await open("terminal");
  const pressed = () => page.getAttribute('.keys [aria-label="ctrl"]', "aria-pressed");
  deepStrictEqual(await page.$$eval(".keys > button", (bs) => bs.map((b) => b.textContent)), ["esc", "tab", "ctrl", "←", "↑", "↓", "→", "/", "|", "~", "-"]);
  await page.click('.keys [aria-label="ctrl"]');
  deepStrictEqual(await pressed(), "true");
  await page.click('.keys [aria-label="left"]');
  deepStrictEqual(await pressed(), "false");
  await page.click('.keys [aria-label="tab"]');
  await page.click('.keys [aria-label="ctrl"]');
  await page.click('.keys [aria-label="ctrl"]');
  deepStrictEqual(await pressed(), "false");
  await page.click('.keys [aria-label="~"]');
  deepStrictEqual(
    await page.evaluate(() => window.sent.filter((a) => a.block === "keys")),
    [
      { action: "key", block: "keys", values: { key: "left", ctrl: true } },
      { action: "key", block: "keys", values: { key: "tab", ctrl: false } },
      { action: "key", block: "keys", values: { key: "~", ctrl: false } },
    ],
  );
  await page.close();
});

test("in the terminal look the cursor blinks, the status glyphs and faces loop, each row offset; under reduced motion nothing animates and each shows its first frame", async () => {
  const live = await open("terminal");
  deepStrictEqual(await moving(live), ["avatar::after", "avatar::before", "cursor", "face", "glyph::after", "glyph::before"]);
  const delays = await live.evaluate(() => [...document.querySelectorAll(".rsg")].map((e) => getComputedStyle(e, "::before").animationDelay));
  ok(new Set(delays).size === delays.length, `each row's glyph loops at its own offset: ${delays}`);
  await live.close();
  const still = await open("terminal", "reduce");
  deepStrictEqual(await moving(still), []);
  deepStrictEqual(
    await still.evaluate(() => [...document.querySelectorAll(".rsg")].map((e) => [getComputedStyle(e, "::before").content, getComputedStyle(e, "::before").opacity, getComputedStyle(e, "::after").opacity])),
    [
      ['"-.-"', "1", "0"],
      ['"~o="', "1", "0"],
      ['"\\\\o/"', "1", "0"],
      ['"(!)"', "1", "0"],
      ['"x_x"', "1", "0"],
    ],
  );
  deepStrictEqual(await still.$$eval(".face > i", (is) => is.map((i) => getComputedStyle(i).opacity)), ["1", "0", "0", "0", "0", "0", "0", "0"]);
  deepStrictEqual(await still.$eval(".txc", (c) => getComputedStyle(c).opacity), "1");
  await still.close();
});

test("in the terminal look a section header is box-drawn at the meta size, but the look switcher's own label stays plain", async () => {
  const page = await open("terminal");
  const head = (id) => page.$eval(`[data-id="${id}"] > .sh`, (h) => [getComputedStyle(h, "::before").content, getComputedStyle(h).fontSize === getComputedStyle(h).getPropertyValue("--fs-meta").trim()]);
  deepStrictEqual(await head("runs"), ['"┌─ // "', true]);
  deepStrictEqual((await head("looks"))[0], "none");
  await page.close();
});

test("the other looks keep their own glyphs, title and avatar: no terminal rule reaches them", async () => {
  for (const look of [null, "paper", "playful", "clean"]) {
    const page = await open(look);
    deepStrictEqual(await moving(page), ["face"], `${look}: only the face block loops`);
    deepStrictEqual(await page.$$eval(".rsg", (es) => es.map((e) => getComputedStyle(e, "::before").content)), ["none", "none", "none", "none", "none"], `${look}`);
    deepStrictEqual(await page.$eval(".tabh", (t) => getComputedStyle(t, "::before").content), "none", `${look}`);
    deepStrictEqual(await page.$eval(".mav", (m) => getComputedStyle(m, "::before").content), "none", `${look}`);
    await page.close();
  }
});
