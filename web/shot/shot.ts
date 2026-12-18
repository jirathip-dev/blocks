import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { webkit } from "playwright";
import { native } from "../src/gen/kinds.ts";
import { native as drawn } from "../react/src/view.ts";
import { defaultPair } from "../src/gen/schemes.ts";
import { tree } from "../src/core/tree.ts";
import { at, blocks } from "./at.ts";
import { beside, inside, leaks, mediaFile, pick, served, sign } from "./file.ts";
import { slide } from "./slide.ts"; import { keys } from "./keys.ts";
import { gesture, menuTap } from "./gesture.ts";
import { declared, measure, wore } from "./look.ts";
import { worn } from "./worn.ts";
import { fix, NOW, still } from "./clock.ts";
import { PROBES } from "./probes.ts";

const BASE = "http://blocks.test/";
const BUDGET_MS = 16.7;
const dist = (f) => readFileSync(new URL(`../dist/${f}`, import.meta.url));
const ECHO = `customElements.define("x-echo", class extends HTMLElement {
  set props(p) { this.textContent = JSON.stringify(p); this.dispatchEvent(new CustomEvent("blocks-event", { bubbles: true, detail: { name: "echo", values: p } })); }
});`;
const CHECKED = ["render/tree", "render/no-size", "render/overflow", "render/overlap", "render/no-name"];
let bundled;
/// The React boot (`shot/react.ts`) as one script that sets `window.R`, built once.
export const reactJs = () => (bundled ??= createRequire(import.meta.url)("esbuild").buildSync({ entryPoints: [new URL("./react.ts", import.meta.url).pathname], bundle: true, format: "iife", globalName: "R", write: false, define: { "process.env.NODE_ENV": '"production"' } }).outputFiles[0].text);
const PAGE = (css, scripts, adapter) =>
  `<!doctype html><meta charset=utf-8><link rel=stylesheet href=blocks.css><link rel=stylesheet href=look.css>${served("css", css).map((h) => `<link rel=stylesheet href="${h}">`).join("")}` +
  `<body><div id=root></div><script type=module>import * as B from "./blocks.js"; window.B = B;</script><script>${ECHO}var at = ${at};</script>${served("js", scripts).map((h) => `<script src="${h}"></script>`).join("")}${adapter === "react" ? "<script src=react.js></script>" : ""}`;

/// What the `css/` probes see in the stylesheet `file`, as `Seen`s.
export const sheets = (file) => PROBES.filter((p) => p.sheet).flatMap((p) => p.sheet(readFileSync(file, "utf8")).map((s) => ({ rule: p.rule, at: "", file, ...s })));

function boot(screen) {
  const B = window.B, T = window.__pwClock?.builtins ?? window;
  const root = document.getElementById("root");
  const h = { model: screen, sent: [], dropped: [], files: [] };
  const file = (_, a) => (h.files.push(a.name), h.handler === "fails" ? Promise.reject(new Error("refused")) : h.handler === "waits" ? new Promise(() => {}) : Promise.resolve({ id: `file-${h.files.length}`, name: a.name }));
  const ctx = {
    file, screen: String(screen.id ?? ""), locale: screen.locale,
    act: async (a) => (h.sent.push({ screen: ctx.screen, action: a.action, block: a.block ?? null, values: a.values ?? null }), h.hold ? new Promise((done) => (h.wait = done)) : true),
    tap: (t) => typeof t?.action === "string" && ctx.act({ action: t.action, values: t.values }),
    open: new Set(),
    theme: B.plain,
    store: { get: () => null, put: () => {} },
    drop: (what) => h.dropped.push(what),
    apps: window.blocksApps,
    held: new Map(),
  };
  const R = window.R, out = { sent: (a) => (h.sent.push(a), h.hold ? new Promise((done) => (h.wait = done)) : true), dropped: (w) => h.dropped.push(w), file };
  const sync = R ? () => {} : B.behave(root, () => h.model);
  h.paint = R ? () => (h.react ? h.react.set(h.model) : (h.react = R.boot(root, h.model, out))) : () => (root.replaceChildren(...[B.render(h.model, ctx)].filter(Boolean)), sync());
  h.ops = (ops) => ((h.model = (ops?.length && B.apply(h.model, ops)) || h.model), h.paint());
  h.patch = [];
  const p = B.patcher({ root, draw: (b) => B.render(b, ctx), grow: B.grow, sync: { plot: B.plotSync, terminal: B.terminalSync }, model: () => ((h.t = T.performance.now()), h.model), saved: () => (sync(), h.patch.push(T.performance.now() - h.t)) });
  h.frame = (f) => {
    const next = f.screen ?? (f.ops?.length && B.apply(h.model, f.ops));
    if (next) h.model = next;
    if (f.screen || R) h.paint();
    else if (next) p.queue(f.ops);
  };
  h.meter = () => {
    const out = [];
    let on = true, busy = 0;
    const tick = () => {
      if (!on) return;
      const t0 = T.performance.now();
      T.requestAnimationFrame(tick);
      const ch = new MessageChannel();
      ch.port1.onmessage = () => (out.push(T.performance.now() - t0 + busy), (busy = 0));
      ch.port2.postMessage(0);
    };
    T.requestAnimationFrame(tick);
    return { add: (ms) => (busy += ms), stop: () => ((on = false), out.slice()) };
  };
  const settle = (m, done) => T.requestAnimationFrame(() => T.requestAnimationFrame(() => done(m.stop())));
  h.burst = (frames) =>
    new Promise((done) => {
      const m = h.meter(), took = [];
      const id = T.setInterval(() => {
        const t0 = T.performance.now();
        h.frame(frames[took.length]);
        took.push(T.performance.now() - t0);
        m.add(took.at(-1));
        if (took.length === frames.length) T.clearInterval(id), settle(m, (f) => done({ took, frames: f }));
      }, 1000 / 60);
    });
  h.scroll = (id) =>
    new Promise((done) => {
      const el = root.querySelector(`[data-block][data-id="${CSS.escape(id)}"]`);
      const m = h.meter();
      el?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      let last, still = 0, n = 0;
      const watch = () => {
        const y = el?.getBoundingClientRect().top;
        still = y === last ? still + 1 : 0;
        last = y;
        if (still < 5 && ++n < 600) T.requestAnimationFrame(watch);
        else settle(m, done);
      };
      T.requestAnimationFrame(watch);
    });
  h.dump = () => B.dump(root)[0] ?? null;
  h.ids = () => ({
    blocks: Array.from(root.querySelectorAll("[data-block][data-id]"), (e) => e.dataset.id),
    actions: Array.from(root.querySelectorAll("[data-action]"), (e) => e.dataset.action),
  });
  root.addEventListener("redraw", h.paint);
  window.h = h;
  const t0 = T.performance.now();
  h.paint();
  return new Promise((done) => T.requestAnimationFrame(() => T.requestAnimationFrame(() => done(T.performance.now() - t0))));
}

const patched = (patch) => {
  const sorted = [...patch].sort((a, b) => a - b);
  return { longest_patch_ms: sorted.at(-1), p99_patch_ms: sorted[Math.ceil(sorted.length * 0.99) - 1] };
};

/// Draws `screen` in WebKit in `scheme` at `clock` (its `now`, then `elapsed` ms run), serving its relative pictures from `root`, wearing a plan's `theme` and `banner`, runs `steps`, and gives each shot's PNG and tree, the report, what the probes saw, the failed checks and, with `look`, each shot's whole page and its finishes' rects.
export async function shot({ screen, steps = [], name = "shot", size = "390x844", css = [], scripts = [], media = [], kinds = [], expect, ids, check = false, probes = false, scheme = "light", look = false, adapter = "html", browser, theme, banner, clock = { now: NOW }, root }) {
  const [width, height] = size.split("x").map(Number);
  const own = browser ?? (await webkit.launch());
  const page = await own.newPage({ viewport: { width, height }, colorScheme: scheme });
  try {
    await page.route("**/*", (r) => {
      const p = r.request().url().slice(BASE.length);
      if (!r.request().url().startsWith(BASE)) return r.abort();
      if (p === "") return r.fulfill({ body: PAGE(css, scripts, adapter), contentType: "text/html" });
      if (p === "react.js") return r.fulfill({ body: reactJs(), contentType: "text/javascript" });
      if (p === "look.css") return r.fulfill({ body: worn(theme, banner), contentType: "text/css" });
      if (p === "blocks.js" || p === "import.js" || p === "scan.js" || p === "blocks.css") return r.fulfill({ body: dist(p), contentType: p.endsWith(".css") ? "text/css" : "text/javascript" });
      const f = p.startsWith("css/") ? beside(css, p.slice(4)) : p.startsWith("js/") ? beside(scripts, p.slice(3)) : media.length && p.startsWith("media/") ? mediaFile(media, p.slice(6)) : root && inside(root, p);
      return f ? r.fulfill({ path: f }) : r.fulfill({ status: 404 });
    });
    const logged = [];
    if (probes || check) page.on("pageerror", (e) => logged.push(e.message)).on("console", (m) => m.type() === "error" && !m.text().startsWith("Failed to load resource") && logged.push(m.text()));
    const painted = await fix(page, clock, steps);
    await page.goto(BASE);
    await page.waitForFunction(() => window.B);
    const report = { shots: [], sent: [], dropped: [], timings: { first_paint_ms: await page.evaluate(boot, screen).finally(painted), steps_ms: [] } };
    const pngs = {}, trees = {}, seen = [], faults = [], frames = [], parts = {};
    const script = steps.some((s) => s.shot) ? steps : [...steps, { shot: { name } }];
    for (let i = 0; i < script.length; i++) {
      const s = script[i];
      if (s.frame) {
        let j = i;
        while (script[j + 1]?.frame) j++;
        const run = await page.evaluate((fs) => window.h.burst(fs), script.slice(i, j + 1).map((x) => x.frame));
        report.timings.steps_ms.push(...run.took);
        frames.push(...run.frames);
        i = j;
        continue;
      }
      const t0 = performance.now();
      const on = (id) => page.locator(`[data-block][data-id="${id}"], [data-act="${id}"]`).first();
      const hit = async (id, what) => {
        const t = on(id).locator(`xpath=descendant-or-self::*[${what}]`).first();
        return (await t.count()) ? t : on(id);
      };
      const live = async (t) => (await t.isVisible()) && (await t.isEnabled());
      const tap = s.tap?.menu ? void (await menuTap(page, s.tap, report.dropped)) : s.tap && ((await on(s.tap.id).locator("[data-submit], details:not([open]) > summary.pfold").count()) ? on(s.tap.id).locator("[data-submit], details:not([open]) > summary.pfold").first() : await hit(s.tap.id, "self::button or self::a or self::summary or @role='button'"));
      const type = s.type && (await hit(s.type.id, "self::input or self::textarea"));
      if (tap) await ((await live(tap)) ? tap.click() : report.dropped.push(`tap ${s.tap.id}`));
      if (type) await ((await live(type)) && (await type.isEditable().catch(() => false)) ? (await type.fill(s.type.text), s.type.enter && (await type.press("Enter"))) : report.dropped.push(`type ${s.type.id}`));
      if (s.scroll) frames.push(...(await page.evaluate((id) => window.h.scroll(id), s.scroll.id)));
      if (s.hover) await (s.hover.track ? page.locator(`[data-block][data-id="${s.hover.id}"] [data-track="${s.hover.track}"]`).first() : on(s.hover.id)).hover();
      if (s.answer) await page.evaluate((ops) => (window.h.ops(ops), window.h.wait?.(true)), s.answer.ops ?? []);
      await (s.key || s.paste ? keys(page, s, report.dropped) : s.gesture || s.refuse || s.release ? gesture(page, s) : s.file ? pick(page, s.file, report.dropped) : s.sign ? sign(page, s.sign, report) : s.slide ? slide(page, s.slide, report.dropped) : s.clock ? page.clock.runFor(s.clock.ms) : null);
      if (s.shot) {
        const n = s.shot.name;
        await still(page);
        [pngs[n], trees[n], parts[n]] = [await page.screenshot(), await page.evaluate(() => window.h.dump()), await wore(page, report, look)];
        report.shots.push(n);
        const f = await page.evaluate(() => (document.activeElement instanceof HTMLInputElement ? `${document.activeElement.name}@${document.activeElement.selectionStart}` : ""));
        if (f) (report.focus ??= {})[n] = f;
        const expanded = probes && !expect ? await page.$$eval('.card[data-id] > .fold[aria-expanded="true"]', (rows) => rows.map((row) => row.parentElement.dataset.id)) : [];
        const want = expect ?? (probes ? tree(await page.evaluate(() => window.h.model), [...(adapter === "react" ? drawn : native), ...kinds], undefined, new Set(expanded)) : undefined);
        const cx = { page, width, height, logged, tree: trees[n], want, blocks: trees[n] ? blocks(trees[n]) : [] };
        for (const p of PROBES.filter((p) => p.shot && (probes || (check && CHECKED.includes(p.rule))))) seen.push(...(await p.shot(cx)).map((s) => ({ rule: p.rule, shot: n, ...s })));
        if (check && look) faults.push(...measure(pngs[n], trees[n], defaultPair[scheme].tokens, await declared(page)).map((f) => `${n}: ${f}`));
        const drew = ids && (await page.evaluate(() => window.h.ids()));
        if (check && ids && JSON.stringify(drew) !== JSON.stringify(ids)) faults.push(`${n}: drew ids ${JSON.stringify(drew)}, expected ${JSON.stringify(ids)}`);
      }
      report.timings.steps_ms.push(performance.now() - t0);
    }
    [report.sent, report.files] = await page.evaluate(() => [window.h.sent, window.h.files]);
    report.dropped.push(...(await page.evaluate(() => window.h.dropped)));
    if (frames.length) Object.assign(report.timings, { longest_frame_ms: Math.max(...frames), frames_over_budget: frames.filter((f) => f > BUDGET_MS).length });
    const patch = await page.evaluate(() => window.h.patch);
    if (patch.length) Object.assign(report.timings, patched(patch));
    faults.unshift(...seen.map((s) => `${s.shot}: ${s.rule} ${s.at}: ${s.detail}`), ...leaks(report.sent));
    return { report, pngs, trees, seen, faults, parts };
  } finally {
    await page.close();
    if (!browser) await own.close();
  }
}
