import { deepStrictEqual, ok, strictEqual } from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { webkit } from "playwright";
import { reactJs } from "../../shot/shot.ts";
import { bundle } from "./pair.ts";

const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
const html = bundle('export { render } from "./src/render/block.ts"; export { plain } from "./src/theme.ts"; export { adopt } from "./src/shell/adopt.ts";');
const chat = JSON.parse(read("../../../fixtures/blocks/screen-message-at.json"));
const page = read("../../../fixtures/html/screen-message-at.html");
const css = `<style>${read("../../../fixtures/css/default.css")}</style><style>${read("../../dist/blocks.css")}</style>`;
const ADAPTERS = ["html", "react", "static"];

let browser;
before(async () => (browser = await webkit.launch()));
after(() => browser.close());

async function open(adapter, s, reducedMotion = "no-preference") {
  const p = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion });
  await p.clock.install({ time: 0 });
  await p.clock.pauseAt(1000);
  const data = adapter === "static" ? `<script id=blocks-screen type=application/json>${JSON.stringify(s)}</script>` : "";
  await p.setContent(`<!doctype html>${css}<body><main>${adapter === "static" ? page : ""}</main>${data}`);
  await p.addScriptTag({ content: adapter === "react" ? reactJs() : html });
  await p.evaluate(
    ([s, adapter]) => {
      const root = document.querySelector("main");
      if (adapter === "static") return void window.H.adopt();
      const ctx = { screen: s.id, act: async () => true, tap: () => {}, open: new Set(), theme: window.H?.plain, store: { get: () => null, put: () => {} } };
      const view = adapter === "react" ? window.R.boot(root, s, { sent: () => true, dropped: () => {} }) : null;
      window.draw = (next) => (view ? view.set(next) : root.replaceChildren(window.H.render(next, ctx)));
      if (!view) window.draw(s);
    },
    [s, adapter],
  );
  await p.clock.runFor(50);
  return p;
}

const seen = (p) =>
  p.evaluate(() => {
    const lit = [...document.querySelectorAll(".msg.lit")];
    const m = lit[0];
    const sc = document.querySelector(".scr>.msgs") ?? document.scrollingElement;
    const end = sc.scrollHeight - sc.clientHeight;
    const page = sc === document.scrollingElement;
    const vt = page ? 0 : sc.getBoundingClientRect().top;
    const bar = Math.max(0, document.querySelector(".tabh").getBoundingClientRect().bottom - vt);
    const a = m?.getAnimations({ subtree: true }).find((x) => x.animationName === "msg-lit");
    const tint = (t) => (a ? (a.pause(), (a.currentTime = t), (({ backgroundColor, opacity }) => `${backgroundColor} ${opacity}`)(getComputedStyle(m, "::before"))) : null);
    const timing = a?.effect.getComputedTiming();
    return {
      lit: lit.map((e) => e.dataset.id),
      top: m ? Math.round(m.getBoundingClientRect().top - vt - bar - ((page ? innerHeight : sc.clientHeight) - bar) / 4) : null,
      y: Math.round(sc.scrollTop),
      end: Math.round(end),
      timing: timing ? [timing.delay, timing.duration] : null,
      tints: [0, 1999, 2000 + (timing?.duration ?? 0)].map(tint),
      edge: getComputedStyle(document.documentElement).getPropertyValue("--edge").trim(),
    };
  });

const rgb = (hex) => `rgb(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(", ")})`;

for (const adapter of ADAPTERS) {
  test(`${adapter}: opening at a mid-chat message lands its top a quarter of the view below the bar, lit for 2 s, then faded`, async () => {
    const p = await open(adapter, chat);
    const s = await seen(p);
    deepStrictEqual(s.lit, ["at-m4"]);
    ok(s.y > 0 && s.y < s.end, `scrolled into the chat, not to its end: ${s.y} of ${s.end}`);
    ok(Math.abs(s.top) <= 1, `a quarter of the view below the bar: off by ${s.top}`);
    deepStrictEqual(s.timing, [2000, 160]);
    deepStrictEqual(s.tints, [`${rgb(s.edge)} 1`, `${rgb(s.edge)} 1`, `${rgb(s.edge)} 0`]);
    await p.close();
  });

  test(`${adapter}: Reduce Motion keeps the same still tint for 2 s, then drops it at once`, async () => {
    const p = await open(adapter, chat, "reduce");
    const s = await seen(p);
    deepStrictEqual(s.timing, [2000, 0]);
    deepStrictEqual(s.tints, [`${rgb(s.edge)} 1`, `${rgb(s.edge)} 1`, `${rgb(s.edge)} 0`]);
    await p.close();
  });
}

for (const adapter of ["html", "react"]) {
  test(`${adapter}: a target at the end lands as low as the chat allows; an unknown id or no at lights nothing and stays at the chat's latest message`, async () => {
    const last = await open(adapter, { ...chat, at: "at-m10" });
    const s = await seen(last);
    deepStrictEqual([s.lit, s.y], [["at-m10"], s.end]);
    await last.close();
    for (const at of ["nope", undefined]) {
      const p = await open(adapter, { ...chat, at });
      const v = await seen(p);
      deepStrictEqual({ lit: v.lit, y: v.y }, { lit: [], y: v.end }, "a following chat stays as drawn, at its latest message");
      await p.close();
    }
  });

  test(`${adapter}: a redraw after the user scrolled away neither lights the message again nor moves the view`, async () => {
    const p = await open(adapter, chat);
    await p.evaluate(() => (document.querySelectorAll(".msg.lit").forEach((m) => m.getAnimations({ subtree: true }).forEach((a) => a.finish())), ((document.querySelector(".scr>.msgs") ?? document.scrollingElement).scrollTop = 0)));
    await p.clock.runFor(50);
    const before = await p.evaluate(() => (document.querySelector(".scr>.msgs") ?? document.scrollingElement).scrollTop);
    await p.evaluate((s) => window.draw({ ...s, title: "Pip, redrawn" }), chat);
    await p.clock.runFor(50);
    const after = await p.evaluate(() => [(document.querySelector(".scr>.msgs") ?? document.scrollingElement).scrollTop, [...document.querySelectorAll(".msg")].map((m) => getComputedStyle(m, "::before")).filter((c) => c.content !== "none" && c.opacity !== "0")]);
    deepStrictEqual(after, [before, []]);
    strictEqual(await p.evaluate(() => document.querySelector(".b-screen__title").textContent), "Pip, redrawn");
    await p.close();
  });
}
