import { deepStrictEqual, strictEqual } from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { webkit } from "playwright";
import { reactJs } from "../../shot/shot.ts";
import { defaultPair } from "../../src/gen/schemes.ts";
import { css as look } from "../../src/theme.ts";
import { markup, paired } from "./pair.ts";

const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
const stylesheets = {
  scoped: read("../../dist/blocks.scoped.css"),
  unscoped: read("../../dist/blocks.css"),
};

function promptTerminal(history = []) {
  const rows = Array.from({ length: 30 }, () => ({ runs: [] }));
  rows[1].runs.push({ text: "$ " });
  return { type: "terminal", id: "live", title: "Shell", rows, cols: 20, cursor: { row: 1, col: 2 }, input: "type", ...(history.length ? { history } : {}) };
}

async function openHost(browser, mode, cssKind, block, drawer) {
  const p = await browser.newPage({ viewport: { width: 600, height: 844 } });
  const attr = drawer ? " data-terminal-drawer" : "";
  const style = `${stylesheets[cssKind]}\n${look(defaultPair.light)}\n:root,.b-view{--s4:16px;--cell:8px}`;
  if (mode === "react") {
    await p.setContent(`<!DOCTYPE html><meta charset=utf-8><style>${style}</style><div id=host${attr} style="height:96px"></div>`);
    await p.addScriptTag({ content: reactJs() });
    await p.evaluate((b) => {
      window.sent = [];
      window.R.boot(document.getElementById("host"), b, { sent: (a) => (window.sent.push(a), true), dropped: () => {} });
    }, block);
  } else {
    await p.route("**/*", (r) => {
      const u = r.request().url().replace("http://blocks.test/", "");
      if (u === "") return r.fulfill({ contentType: "text/html", body: `<!DOCTYPE html><meta charset=utf-8><style>${style}</style><div id=host${attr} style="height:96px"></div><script type=module>import * as B from "./blocks.js"; window.B = B;</script>` });
      if (u.endsWith(".js")) return r.fulfill({ contentType: "text/javascript", body: read(`../../dist/${u}`) });
      return r.fulfill({ status: 404 });
    });
    await p.goto("http://blocks.test/");
    await p.waitForFunction(() => window.B);
    await p.evaluate((b) => {
      window.sent = [];
      const at = { compact: "inline", wide: "inline" };
      const layout = { format: 1, root: { type: "nav", id: "root", place: at, transition: "push", slots: { main: [{ type: "screen", id: "term", source: "core", path: "/term", place: at, transition: "push" }] } } };
      const screen = { type: "screen", id: "term", bar: false, blocks: [b] };
      const core = { open: (_, f) => f(screen), close() {}, act: async (_, a) => (window.sent.push(a), {}) };
      window.B.mount({ root: document.getElementById("host"), layout, sources: { core }, store: { get: () => null, put: () => {} } });
    }, block);
  }
  await p.waitForFunction(() => window.sent.flatMap((a) => a.values?.events ?? []).some((e) => e.on === "resize"), null, { timeout: 4000 });
  return p;
}

const measure = (p) =>
  p.evaluate(() => {
    const term = document.querySelector(".term");
    const txv = document.querySelector(".txv");
    const s = getComputedStyle(term);
    return {
      termH: term.getBoundingClientRect().height,
      pad: s.paddingTop,
      border: s.borderTopWidth,
      txv: [txv.clientHeight, txv.scrollTop, txv.scrollHeight],
      rows: window.sent.flatMap((a) => a.values?.events ?? []).filter((e) => e.on === "resize").at(-1).rows,
    };
  });

let browser;
before(async () => (browser = await webkit.launch()));
after(() => browser.close());

test("box composers open app pickers and post add menu actions in both renderers", async () => {
  const p = await paired(browser);
  const b = { type: "composer", id: "box", action: "send", values: { thread: "t" }, acts: { model: "choose" }, chips: [{ name: "model", all: [], cur: "Astra" }], add: { label: "Add", menu: [{ label: "File", action: "file" }] } };
  const [html, react] = await markup(p, { type: "screen", id: "s", blocks: [b] });
  deepStrictEqual(react, html);
  for (const root of ["#html", "#react"]) {
    await p.click(root + " .pk button", { timeout: 3000 });
    await p.click(root + " [data-menu=add]", { timeout: 3000 });
    await p.click(root + " [role=menuitem]", { timeout: 3000 });
    if (root === "#html") await p.evaluate(() => document.getElementById("html").replaceChildren());
  }
  const [posts, sent] = await p.evaluate(() => [window.posts, window.sent]);
  for (const actions of [posts, sent]) {
    deepStrictEqual(actions.map((a) => a.action), ["choose", "file"]);
    deepStrictEqual(actions[0].values, { thread: "t", open: "model" });
  }
  await p.close();
});

test("a dictating composer draws the same words, waveform, Stop and Send in both renderers, and each sends its own action", async () => {
  const p = await paired(browser);
  const quiet = JSON.parse(read("../../../fixtures/blocks/composer-pill-dictating-quiet.json"));
  for (const heard of [null, "hello there"]) {
    const b = { ...quiet, dictating: { ...quiet.dictating, heard } };
    await markup(p, { type: "screen", id: "s", blocks: [b] });
    const [html, react] = await p.evaluate(() => {
      const seen = (e) => [e.tagName, e.className, e.getAttributeNames().filter((n) => n === "role" || n === "disabled" || n.startsWith("aria-") || n.startsWith("data-")).sort().map((n) => `${n}=${e.getAttribute(n)}`), e.textContent];
      return ["#html", "#react"].map((r) => [...document.querySelectorAll(`${r} .cpd, ${r} .cpd *`)].map(seen));
    });
    deepStrictEqual(react, html, String(heard));
    strictEqual(html.filter(([tag, , at]) => tag === "BUTTON" && at.includes("disabled=")).length, heard ? 0 : 1, String(heard));
  }
  for (const root of ["#html", "#react"]) {
    await p.click(`${root} [aria-label="Stop and edit"]`, { timeout: 3000 });
    await p.click(`${root} .cpd-g`, { timeout: 3000 });
  }
  const [posts, sent] = await p.evaluate(() => [window.posts, window.sent]);
  for (const actions of [posts, sent]) {
    deepStrictEqual(actions.map((a) => [a.action, a.values.text]), [["dictate-stop", "hello there"], ["dictate-send", "hello there"]]);
  }
  await p.close();
});

test("data-terminal-drawer fits React BlocksView and HTML mount hosts in standards mode under scoped and unscoped CSS", async () => {
  for (const mode of ["react", "mount"]) {
    for (const cssKind of ["scoped", "unscoped"]) {
      const p = await openHost(browser, mode, cssKind, promptTerminal(), true);
      deepStrictEqual(await measure(p), { termH: 96, pad: "0px", border: "0px", txv: [96, 0, 96], rows: 6 }, `${mode} + ${cssKind}`);
      await p.close();
    }
  }
});

test("a drawer terminal preserves scrollback and cursor following while default terminals keep their 24-row frame", async () => {
  const history = Array.from({ length: 10 }, (_, i) => ({ runs: [{ text: `old-${i}` }] }));
  for (const mode of ["react", "mount"]) {
    const drawer = await openHost(browser, mode, "scoped", promptTerminal(history), true);
    deepStrictEqual(await measure(drawer), { termH: 96, pad: "0px", border: "0px", txv: [96, 96, 192], rows: 6 }, `${mode} drawer with scrollback`);
    const topLine = await drawer.evaluate(() => {
      const txv = document.querySelector(".txv");
      txv.scrollTop = 0;
      return [txv.scrollTop, document.querySelector(".txr").textContent];
    });
    deepStrictEqual(topLine, [0, "old-0"], `${mode} scrollback top`);
    await drawer.close();

    const framed = await openHost(browser, mode, "scoped", promptTerminal(), false);
    const got = await measure(framed);
    strictEqual(got.pad, "8px", `${mode} default pad`);
    strictEqual(got.border, "1px", `${mode} default border`);
    strictEqual(got.txv[0], 384, `${mode} default height`);
    strictEqual(got.rows, 24, `${mode} default resize rows`);
    await framed.close();
  }
});
