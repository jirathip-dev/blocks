import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { reactJs } from "../shot/shot.ts";

const BASE = "http://blocks.test/";
const dist = (f) => readFileSync(fileURLToPath(new URL(`../dist/${f}`, import.meta.url)), "utf8");

/// A new page of `browser` at `blocks.test` with the built CSS, `root` as its body and `web/dist` (and the React boot as `/react.js`, `site/media` as `/media`) served; `ready(page)` runs before it loads.
export async function served(browser, { root = "<div id=root></div>", ready = async () => {}, ...opts }) {
  const p = await browser.newPage(opts);
  await ready(p);
  await p.route("**/*", (r) => {
    const f = r.request().url().slice(BASE.length);
    if (f === "") return r.fulfill({ body: `<!doctype html><meta charset=utf-8><link rel=stylesheet href=/blocks.css><body>${root}`, contentType: "text/html" });
    if (f === "react.js") return r.fulfill({ body: reactJs(), contentType: "text/javascript" });
    if (f.startsWith("media/")) return r.fulfill({ body: readFileSync(fileURLToPath(new URL(`../../site/${f}`, import.meta.url))), contentType: "image/svg+xml" });
    return r.fulfill({ body: dist(f), contentType: f.endsWith(".css") ? "text/css" : "text/javascript" });
  });
  await p.goto(BASE);
  return p;
}

/// Draws block `b` into page `p`'s `#root` with the HTML renderer, or in a React screen of its own when `how` is "react".
export async function mount(p, how, b) {
  if (how === "react") {
    await p.addScriptTag({ url: "/react.js" });
    return p.evaluate((b) => window.R.boot(document.getElementById("root"), { type: "screen", id: "s", title: "Shot", bar: false, blocks: [b] }, { sent: () => true, dropped: () => {} }), b);
  }
  return p.evaluate(async (b) => {
    const B = await import(["", "blocks.js"].join("/"));
    const ctx = { screen: "s", act: async () => true, tap: () => {}, open: new Set(), theme: B.plain, store: { get: () => null, put: () => {} } };
    document.getElementById("root").append(B.render(b, ctx));
  }, b);
}
