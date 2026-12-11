import { deepStrictEqual, ok, strictEqual } from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { buildSync } from "esbuild";
import { webkit } from "playwright";
import { reactJs } from "../../shot/shot.ts";
import { defaultPair } from "../../src/gen/schemes.ts";
import { css as look } from "../../src/theme.ts";

const web = fileURLToPath(new URL("../../", import.meta.url));
const html = buildSync({ stdin: { contents: 'export { render } from "./src/render/block.ts"; export { plain } from "./src/theme.ts";', resolveDir: web, loader: "ts" }, bundle: true, format: "iife", globalName: "H", write: false, logLevel: "silent" }).outputFiles[0].text;
const css = readFileSync(new URL("../../dist/blocks.css", import.meta.url), "utf8");
const fixture = (k) => JSON.parse(readFileSync(new URL(`../../../fixtures/blocks/${k}.json`, import.meta.url), "utf8"));
const KINDS = ["chart", "chart-targets", "chart-cash", "chart-box", "chart-heat", "chart-plot", "heat", "heat-rides", "boxplot", "plot", "plot-target", "lines", "toast"];

let browser;
before(async () => (browser = await webkit.launch()));
after(() => browser.close());

async function page(width) {
  const p = await browser.newPage({ viewport: { width, height: 900 } });
  await p.setContent("<base href=https://x.test/><div id=html></div><div id=react></div>");
  await p.addScriptTag({ content: reactJs() });
  await p.addScriptTag({ content: html });
  await p.addStyleTag({ content: css });
  await p.addStyleTag({ content: look(defaultPair.light) });
  await p.evaluate(() => {
    window.posts = [];
    window.sent = [];
  });
  return p;
}

const drawHtml = (p, b) =>
  p.evaluate((b) => {
    const ctx = { screen: "s", act: async (a) => (window.posts.push(a), true), tap: () => {}, open: new Set(), theme: window.H.plain, store: { get: () => null, put: () => {} }, held: new Map() };
    document.getElementById("html").replaceChildren(window.H.render(b, ctx));
  }, b);

const drawReact = async (p, b) => {
  await p.evaluate((b) => window.R.boot(document.getElementById("react"), b, { sent: (a) => (window.sent.push(a), true), dropped: () => {} }), b);
  await p.waitForFunction(() => document.querySelector("#react .b-view > *"));
};

test("each kind React now draws natively paints the same pixels as the HTML renderer at 390 and 1440", async () => {
  for (const width of [390, 1440])
    for (const k of KINDS) {
      const b = fixture(k);
      const a = await page(width);
      await drawHtml(a, b);
      const want = await a.locator("#html > *").screenshot();
      const r = await page(width);
      await drawReact(r, b);
      const got = await r.locator("#react .b-view > *").screenshot();
      ok(want.length > 1000, `${k} ${width}: HTML drew nothing`);
      ok(got.equals(want), `${k} ${width}: React's screenshot differs from HTML's`);
      await a.close();
      await r.close();
    }
});

async function both(blocks) {
  const p = await page(1440);
  const screen = { type: "screen", id: "s", title: "S", blocks };
  await drawHtml(p, screen);
  await drawReact(p, screen);
  return p;
}

const sentSame = async (p, n) => {
  await p.waitForFunction((n) => window.sent.length === n, n);
  const [posts, sent] = await p.evaluate(() => [window.posts.map(({ action, block, values }) => ({ action, block, values })), window.sent.map(({ action, block, values }) => ({ action, block, values }))]);
  deepStrictEqual(sent, posts);
  return sent;
};

test("heat: a cell's pick sends its row and column, marks it and reads it out; hover reads another; arrows rove", async () => {
  const p = await both([fixture("heat")]);
  const seen = {};
  for (const root of ["#html", "#react"]) {
    const read = () => p.locator(`${root} .hmo`).textContent();
    const peak = await read();
    await p.click(`${root} button[aria-label^="Week 2, Tue"]`);
    const picked = await read();
    await p.hover(`${root} button[aria-label^="Week 1, Wed"]`);
    const over = await read();
    await p.mouse.move(0, 0);
    await p.focus(`${root} button[aria-label^="Week 2, Tue"]`);
    await p.keyboard.press("ArrowRight");
    const focused = await p.evaluate(() => document.activeElement.getAttribute("aria-label"));
    const sel = await p.locator(`${root} td.sel button`).getAttribute("aria-pressed");
    seen[root] = { peak, picked, over, focused, sel };
  }
  deepStrictEqual(seen["#react"], seen["#html"]);
  const sel = fixture("heat").selected;
  ok(seen["#html"].peak.startsWith(`${sel.row} · ${sel.column}`), seen["#html"].peak);
  ok(seen["#html"].picked.startsWith("Week 2 · Tue"), seen["#html"].picked);
  ok(seen["#html"].over.startsWith("Week 1 · Wed"), seen["#html"].over);
  ok(seen["#html"].focused.startsWith("Week 2, Wed"), seen["#html"].focused);
  const [sent] = await sentSame(p, 1);
  deepStrictEqual(sent.values, { ...fixture("heat").tap.values, row: "Week 2", column: "Tue" });
  await p.close();
});

test("chart: hover reads an x out in the legend; a tap selects it and sends it; a boxplot's tap does the same", async () => {
  const p = await both([fixture("chart"), fixture("boxplot")]);
  const seen = {};
  for (const root of ["#html", "#react"]) {
    const legend = () => p.locator(`${root} [data-block=chart] .chl`).textContent();
    const was = await legend();
    await p.hover(`${root} [data-block=chart] .chc >> nth=0`);
    const over = await legend();
    await p.click(`${root} [data-block=chart] .chc >> nth=4`);
    await p.mouse.move(0, 0);
    const picked = await legend();
    const pressed = await p.locator(`${root} [data-block=chart] .chc[aria-pressed=true]`).count();
    await p.click(`${root} [data-block=boxplot] .chc >> nth=1`);
    const box = await p.locator(`${root} [data-block=boxplot] .chl`).textContent();
    seen[root] = { was, over, picked, pressed, box };
  }
  deepStrictEqual(seen["#react"], seen["#html"]);
  ok(seen["#html"].over !== seen["#html"].was && seen["#html"].picked !== seen["#html"].over, JSON.stringify(seen["#html"]));
  ok(seen["#html"].box.startsWith("Right"), seen["#html"].box);
  deepStrictEqual(
    (await sentSame(p, 2)).map((a) => a.values.x),
    ["2024-05", "Right"],
  );
  await p.close();
});

test("chart: a point raised by keys previews its new value and sends the move", async () => {
  const p = await both([fixture("chart-targets")]);
  const seen = {};
  for (const root of ["#html", "#react"]) {
    const q = p.locator(`${root} .chq[data-si="1"] >> nth=3`);
    await q.focus();
    await p.keyboard.press(" ");
    await p.keyboard.press("ArrowUp");
    const preview = [await p.locator(`${root} .chl`).textContent(), await p.locator(`${root} .chq-t`).textContent(), await p.locator(`${root} .chq-g`).count()];
    await p.keyboard.press("Enter");
    seen[root] = preview;
  }
  deepStrictEqual(seen["#react"], seen["#html"]);
  ok(seen["#html"][0].includes("+$50K from $1.20M"), seen["#html"][0]);
  const [sent] = await sentSame(p, 1);
  deepStrictEqual(sent, { action: "plan.target", block: "targets", values: { point: { series: "Target", at: "2026-04", y: 1250000 } } });
  await p.close();
});

test("lines: typing totals and balances the entry and asks for a check, a line adds and drops, a bad line holds the submit", async () => {
  const p = await both([fixture("lines")]);
  const seen = {};
  for (const root of ["#html", "#react"]) {
    const foot = () => p.locator(`${root} .lqf`).textContent();
    const was = await foot();
    await p.fill(`${root} input[name="lines.2.credit"]`, "2,718.40");
    const typed = await foot();
    await p.click(`${root} .lqa button`);
    const added = await p.locator(`${root} .lqr`).count();
    await p.click(`${root} .lqx >> nth=-1`);
    const dropped = await p.locator(`${root} .lqr`).count();
    const off = await p.locator(`${root} .lqf .ra button`).isDisabled();
    seen[root] = { was, typed, added, dropped, off };
  }
  deepStrictEqual(seen["#react"], seen["#html"]);
  ok(seen["#html"].was.includes("out of balance") && seen["#html"].typed.includes("balanced · debit = credit"), JSON.stringify(seen["#html"]));
  deepStrictEqual([seen["#html"].added, seen["#html"].dropped, seen["#html"].off], [4, 3, true]);
  await p.waitForFunction(() => window.sent.length > 0 && JSON.stringify(window.sent.at(-1).values) === JSON.stringify(window.posts.at(-1).values));
  const last = await p.evaluate(() => window.sent.at(-1));
  strictEqual(last.action, "check-journal");
  deepStrictEqual(last.values.lines.map((r) => r.values.credit), ["", "", "2,718.40"]);
  await p.close();
});

test("toast: a tap on undo sends the undo's action and values, then the toast closes, in HTML and React alike", async () => {
  const p = await both([fixture("toast")]);
  const seen = {};
  for (const root of ["#html", "#react"]) {
    const name = await p.locator(`${root} .tst button`).textContent();
    await p.click(`${root} .tst button`);
    await p.waitForFunction((root) => !document.querySelector(`${root} .tst`), root);
    seen[root] = name;
  }
  deepStrictEqual(seen, { "#html": "undo", "#react": "undo" });
  deepStrictEqual(await sentSame(p, 1), [{ action: "unarchive", block: "archived", values: fixture("toast").undo.values }]);
  await p.close();
});
