import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { buildSync } from "esbuild";
import { reactJs } from "../../shot/shot.ts";
import { defaultPair } from "../../src/gen/schemes.ts";
import { css as look } from "../../src/theme.ts";

const web = fileURLToPath(new URL("../../", import.meta.url));
/// The web renderer modules in `contents` as one script that sets `window.H`.
export const bundle = (contents) => buildSync({ stdin: { contents, resolveDir: web, loader: "ts" }, bundle: true, format: "iife", globalName: "H", write: false }).outputFiles[0].text;
const html = bundle('export { render } from "./src/render/block.ts"; export { behave } from "./src/behave.ts"; export { plain } from "./src/theme.ts";');
const css = readFileSync(new URL("../../dist/blocks.css", import.meta.url), "utf8");

export const fixture = (name) => JSON.parse(readFileSync(new URL(`../../../fixtures/screens/${name}.json`, import.meta.url), "utf8"));

export async function paired(browser) {
  const p = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await p.setContent("<base href=https://x.test/><div id=html></div><div id=react></div>");
  await p.addScriptTag({ content: reactJs() });
  await p.addScriptTag({ content: html });
  await p.addStyleTag({ content: css });
  await p.addStyleTag({ content: look(defaultPair.light) });
  return p;
}

/// A page that draws `block` on a screen with renderer `r` (`html` or `react`), its sent actions in `window.sent`.
export async function drawn(browser, r, block, viewport = { width: 1280, height: 720 }) {
  const p = await browser.newPage({ viewport });
  await p.setContent("<base href=https://x.test/><div id=root></div>");
  await p.addScriptTag({ content: r === "html" ? html : reactJs() });
  await p.addStyleTag({ content: css });
  await p.evaluate(
    ([r, b]) => {
      window.sent = [];
      const root = document.getElementById("root");
      const screen = { type: "screen", id: "s", title: "S", blocks: [b] };
      if (r === "react") window.R.boot(root, screen, { sent: (a) => (window.sent.push(a), true), dropped: () => {} });
      else root.replaceChildren(window.H.render(screen, { screen: "s", act: async (a) => (window.sent.push(a), true), tap: (t) => t.action && window.sent.push({ action: t.action, values: t.values ?? {} }), open: new Set(), theme: window.H.plain, store: { get: () => null, put: () => {} }, held: new Map() }));
    },
    [r, block] as const,
  );
  return p;
}

/// A React page on a fake clock that draws `block`, its sent actions in `window.sent`, the host's answer in `window.answer`.
export async function clocked(browser, block, ready) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  await page.clock.install({ time: 0 });
  await page.setContent("<base href=https://x.test/><div id=root></div>");
  await page.addScriptTag({ content: reactJs() });
  await page.addStyleTag({ content: css });
  await page.evaluate((b) => {
    window.sent = [];
    window.answer = true;
    window.R.boot(document.getElementById("root"), { type: "screen", id: "s", blocks: [b] }, { sent: (a) => (window.sent.push(a), window.answer), dropped() {}, file() {} });
  }, block);
  await page.locator(ready).first().waitFor({ state: "attached" });
  await page.clock.pauseAt(60_000);
  return { page, close: () => ctx.close() };
}

/// Draws `b` into both `#html` and `#react` on `p` and gives back each one's elements as tag, classes, kept attributes and own text.
export async function markup(p, b) {
  return p.evaluate(async (b) => {
    window.posts = [];
    window.sent = [];
    const ctx = { screen: String(b.id ?? ""), act: async (a) => (window.posts.push(a), true), tap: () => {}, open: new Set(), theme: window.H.plain, store: { get: () => null, put: () => {} }, held: new Map() };
    const a = document.getElementById("html"), r = document.getElementById("react");
    a.replaceChildren(window.H.render(b, ctx));
    window.view?.unmount();
    window.view = window.R.boot(r, b, { sent: (a) => (window.sent.push(a), true), dropped: () => {} });
    await new Promise((t) => requestAnimationFrame(t));
    const kept = (n) => n === "role" || n.startsWith("data-") || n.startsWith("aria-");
    const attr = (e, name) => {
      const value = e.getAttribute(name);
      const cmd = e.closest(".cmd");
      if (!cmd || !["aria-controls", "aria-labelledby", "aria-activedescendant"].includes(name)) return value;
      const nodes = [...cmd.querySelectorAll("*")];
      return value.split(/\s+/).map((id) => {
        const hits = nodes.filter((node) => node.id === id);
        if (hits.length !== 1) throw new Error("Unresolved command reference " + id);
        return nodes.indexOf(hits[0]);
      }).join(" ");
    };
    const seen = (e) => [e.tagName, [...e.classList].sort().join(" "), e.getAttributeNames().filter(kept).sort().map((n) => `${n}=${attr(e, n)}`), [...e.childNodes].filter((t) => t.nodeType === 3).map((t) => t.textContent).join("")];
    const all = (root) => (root ? [root, ...root.querySelectorAll("*")].map(seen) : []);
    return [all(a.firstElementChild), all(r.querySelector(".b-view").firstElementChild)];
  }, b);
}
