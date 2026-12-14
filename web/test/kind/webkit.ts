import { readFileSync } from "node:fs";
import { after, before } from "node:test";
import { fileURLToPath } from "node:url";
import { webkit } from "playwright";
import { defaultPair } from "../../src/gen/schemes.ts";
import { css } from "../../src/theme.ts";

const BASE = "http://blocks.test/";
const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
export const fixture = (name) => JSON.parse(read(`../../../fixtures/blocks/${name}.json`));
const PAGE =
  `<!doctype html><meta charset=utf-8><link rel=stylesheet href=blocks.css><style>${css(defaultPair.light)}</style>` +
  `<body><div id=root></div><script type=module>import * as B from "./blocks.js"; window.B = B;</script>`;

const serve = (page, base, html, reactJs = "") =>
  page.route("**/*", (r) => {
    const p = r.request().url().slice(base.length);
    if (p === "") return r.fulfill({ body: html, contentType: "text/html" });
    if (reactJs && p === "react.js") return r.fulfill({ body: reactJs, contentType: "text/javascript" });
    if (p === "blocks.js" || p === "blocks.css") return r.fulfill({ body: read(`../../dist/${p}`), contentType: p.endsWith(".css") ? "text/css" : "text/javascript" });
    return r.fulfill({ status: 404 });
  });

export const open = (viewport) => {
  const held = { browser: null, page: null };
  before(async () => {
    held.browser = await webkit.launch();
    held.page = await held.browser.newPage({ viewport });
    await serve(held.page, BASE, PAGE);
    await held.page.goto(BASE);
    await held.page.waitForFunction(() => window.B);
  });
  after(() => held.browser.close());
  return held;
};

export const openReact = async (viewport = { width: 390, height: 700 }, rootStyle = "") => {
  const { buildSync } = await import("esbuild");
  const built = buildSync({
    entryPoints: [fileURLToPath(new URL("../../shot/react.ts", import.meta.url))],
    bundle: true,
    format: "esm",
    write: false,
    define: { "process.env.NODE_ENV": '"production"' },
  });
  const reactJs = built.outputFiles[0]?.text ?? "";
  const browser = await webkit.launch();
  const page = await browser.newPage({ viewport });
  const base = "http://react-blocks.test/";
  const style = rootStyle ? ` style="${rootStyle}"` : "";
  const html = `<!doctype html><meta charset=utf-8><link rel=stylesheet href=blocks.css><body><div id=root${style}></div><script type=module>import * as B from "./blocks.js"; import * as R from "./react.js"; window.B = B; window.R = R;</script>`;
  await serve(page, base, html, reactJs);
  await page.goto(base);
  await page.waitForFunction(() => window.B && window.R);
  return { browser, page };
};

/// Draws block `b` alone at `width` on `web`'s page, keeping its taps in `window.taps`, its posts in `window.sent` and its `field` events in `window.fields`.
export const mounter = (web) => (b, width = 1440) =>
  web.page.setViewportSize({ width, height: 900 }).then(() =>
    web.page.evaluate((b) => {
      Object.assign(window, { taps: [], sent: [], fields: [] });
      const ctx = { screen: "s", act: async (a) => (window.sent.push(a), true), tap: (t) => window.taps.push(t), open: new Set(), theme: window.B.plain, store: { get: () => null, put: () => {} } };
      const e = window.B.render(b, ctx);
      e.addEventListener("field", (x) => window.fields.push(x.detail));
      document.getElementById("root").replaceChildren(e);
    }, b),
  );

/// Draws block `b` alone on a screen in `web`'s page, keeping what it posts in `window.posts` and taps in `window.taps`.
export const recorded = (web, b) =>
  web.page.evaluate((b) => {
    const B = window.B;
    window.posts = [];
    window.taps = [];
    const ctx = { screen: "s", act: async (a) => (window.posts.push(JSON.parse(JSON.stringify(a))), true), tap: (t) => window.taps.push(t), open: new Set(), theme: B.plain, store: { get: () => null, put: () => {} } };
    document.getElementById("root").replaceChildren(B.render({ type: "screen", id: "s", blocks: [b] }, ctx));
  }, b);
