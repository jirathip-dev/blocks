import { deepStrictEqual, ok, strictEqual } from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { buildSync } from "esbuild";
import { webkit } from "playwright";
import { reactJs } from "../../shot/shot.ts";

const web = fileURLToPath(new URL("../../", import.meta.url));
const css = readFileSync(new URL("../../dist/blocks.css", import.meta.url), "utf8");
const html = buildSync({ stdin: { contents: 'export { render } from "./src/render/block.ts"; export { plain } from "./src/theme.ts";', resolveDir: web, loader: "ts" }, bundle: true, format: "iife", globalName: "H", write: false }).outputFiles[0].text;
const note = (id) => ({ type: "text", id, markdown: "Quiet" });
const lane = (id, column, blocks = [note(`${id}-note`)]) => ({ type: "section", id, header: id, column, blocks });
const screen = (id) => ({
  type: "screen",
  id: "s",
  title: "S",
  blocks: [
    {
      type: "section",
      id,
      columns: true,
      blocks: [
        { ...lane(`${id}-form`, { width: 300 }), fold: { open: false } },
        lane(`${id}-doc`, { min: 320 }),
        { ...lane(`${id}-editor`, { width: 500, min: 280, max: 900 }), fold: { open: true }, stretch: { action: "resize", name: "width" } },
      ],
    },
  ],
});

let browser;
before(async () => (browser = await webkit.launch()));
after(() => browser.close());

async function open(width) {
  const p = await browser.newPage({ viewport: { width, height: 900 } });
  await p.setContent(`<style>${css}</style><main id=html></main><main id=react></main>`);
  await p.addScriptTag({ content: reactJs() });
  await p.addScriptTag({ content: html });
  await p.evaluate(
    ([a, b]) => {
      window.posts = [];
      window.sent = [];
      const ctx = { screen: "s", act: async (x) => (window.posts.push(x), true), tap: () => {}, open: new Set(), theme: window.H.plain, store: { get: () => null, put: () => {} } };
      document.getElementById("html").replaceChildren(window.H.render(a, ctx));
      window.R.boot(document.getElementById("react"), b, { sent: (x) => (window.sent.push(x), true), dropped: () => {} });
    },
    [screen("h"), screen("r")],
  );
  await p.waitForSelector("#react .cols");
  return p;
}

const boxes = (p, id) => p.evaluate((id) => ["form", "doc", "editor"].map((k) => document.querySelector(`[data-id=${id}-${k}]`).getBoundingClientRect().toJSON()), id);

test("on a wide window the columns sit side by side: a fixed one at its width, a shut one a strip, a fill one the rest, in both renderers", async () => {
  const p = await open(1440);
  for (const id of ["h", "r"]) {
    const [form, doc, editor] = await boxes(p, id);
    deepStrictEqual([form.y, doc.y], [editor.y, editor.y]);
    ok(form.x < doc.x && doc.x < editor.x);
    deepStrictEqual([Math.round(form.width), Math.round(editor.width)], [36, 500]);
    ok(doc.width > 320 && Math.abs(doc.right + 12 - editor.x) < 1, `${id}: the document fills the rest`);
    strictEqual(await p.locator(`[data-id=${id}-form] [data-block=text]`).count(), 0);
  }
  await p.close();
});

test("columns wider than the window scroll sideways, each at its least width", async () => {
  const p = await open(860);
  for (const id of ["h", "r"]) {
    const [, doc] = await boxes(p, id);
    strictEqual(Math.round(doc.width), 320);
    const [scroll, client] = await p.evaluate((id) => [document.querySelector(`[data-id=${id}] .cols`).scrollWidth, document.querySelector(`[data-id=${id}] .cols`).clientWidth], id);
    ok(scroll > client, `${id}: ${scroll} > ${client}`);
  }
  await p.close();
});

test("on a phone the columns stack in order as folding sections, with no resize handle", async () => {
  const p = await open(390);
  for (const id of ["h", "r"]) {
    const [form, doc, editor] = await boxes(p, id);
    ok(form.y < doc.y && doc.y < editor.y, JSON.stringify([form, doc, editor]));
    deepStrictEqual([form.x, doc.x], [editor.x, editor.x]);
    strictEqual(await p.locator(`[data-id=${id}-editor] .cz`).isVisible(), false);
  }
  await p.close();
});

test("dragging the editor's handle shows the width as it goes and sends its stretch once with the width; Space, an arrow and Enter send a step", async () => {
  const p = await open(1440);
  for (const id of ["h", "r"]) {
    const grip = await p.locator(`[data-id=${id}-editor] > .cz`).boundingBox();
    await p.mouse.move(grip.x + 2, grip.y + 10);
    await p.mouse.down();
    await p.mouse.move(grip.x - 98, grip.y + 10, { steps: 4 });
    const [, , editor] = await boxes(p, id);
    strictEqual(Math.round(editor.width), 600);
    strictEqual(await p.locator(`[data-id=${id}-editor] > .cz`).getAttribute("aria-valuenow"), "600");
    await p.mouse.up();
    await p.focus(`[data-id=${id}-editor] > .cz`);
    for (const k of ["Space", "ArrowLeft", "Enter"]) await p.keyboard.press(k);
  }
  await p.waitForFunction(() => window.sent.length === 2 && window.posts.length === 2);
  const want = [
    { action: "resize", block: "editor", values: { width: 600 } },
    { action: "resize", block: "editor", values: { width: 484 } },
  ];
  const [posts, sent] = await p.evaluate(() => [window.posts, window.sent]);
  deepStrictEqual(posts, want.map((a) => ({ ...a, block: `h-${a.block}` })));
  deepStrictEqual(sent, want.map((a) => ({ screen: "s", ...a, block: `r-${a.block}` })));
  await p.close();
});

test("a tap on a strip sends fold with open true, as a folding section does", async () => {
  const p = await open(1440);
  await p.click("[data-id=h-form] button.sf");
  await p.click("[data-id=r-form] button.sf");
  await p.waitForFunction(() => window.sent.length === 1);
  const [posts, sent] = await p.evaluate(() => [window.posts, window.sent]);
  deepStrictEqual(posts, [{ action: "fold", block: "h-form", values: { open: true } }]);
  deepStrictEqual(sent, [{ screen: "s", action: "fold", block: "r-form", values: { open: true } }]);
  await p.close();
});

test("the static page writes the same columns: side by side on a wide window, stacked on a phone", async () => {
  const page = readFileSync(new URL("../../../fixtures/html/section-columns.html", import.meta.url), "utf8");
  for (const [width, wide] of [[1440, true], [390, false]]) {
    const p = await browser.newPage({ viewport: { width, height: 900 } });
    await p.setContent(`<style>${css}</style><main>${page}</main>`);
    const [form, doc, editor] = await boxes(p, "pane");
    if (wide) {
      deepStrictEqual([form.y, doc.y, Math.round(form.width), Math.round(editor.width)], [editor.y, editor.y, 36, 500]);
      ok(form.x < doc.x && doc.x < editor.x);
    } else ok(form.y < doc.y && doc.y < editor.y);
    await p.close();
  }
});
