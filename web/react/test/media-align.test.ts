import { ok, strictEqual } from "node:assert/strict";
import { after, before, test } from "node:test";
import { webkit } from "playwright";
import { drawn } from "./pair.ts";

const svg = (w: number, h: number) => `data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}'><rect width='100%' height='100%' fill='red'/></svg>`;

let browser: Awaited<ReturnType<typeof webkit.launch>>;
before(async () => (browser = await webkit.launch()));
after(() => browser.close());

async function measure(r: "html" | "react", block: Record<string, unknown>, viewport: { width: number; height: number }, sel: string) {
  const p = await drawn(browser, r, block, viewport);
  await p.locator(sel).first().waitFor();
  const box = await p.evaluate((q) => {
    const fig = document.querySelector(".media");
    const target = document.querySelector(q);
    const cap = document.querySelector(".media figcaption");
    if (!fig || !target) return null;
    const f = fig.getBoundingClientRect();
    const t = target.getBoundingClientRect();
    return {
      fig: { left: f.left, right: f.right, width: f.width },
      target: { left: t.left, right: t.right, width: t.width, height: t.height },
      capAlign: cap ? getComputedStyle(cap).textAlign : null,
    };
  }, sel);
  await p.close();
  ok(box, `missing ${sel}`);
  return box;
}

for (const r of ["html", "react"] as const) {
  test(`${r}: a media picture narrower than its column is centred at its own width and scales down when narrower`, async () => {
    const card = { type: "media", id: "card", src: svg(240, 360), alt: "Name card", width: 240, height: 360, caption: "Front" };
    const wide = await measure(r, card, { width: 1440, height: 900 }, ".media img");
    ok(Math.abs(wide.target.width - 240) <= 1, `own width: ${JSON.stringify(wide)}`);
    const left = wide.target.left - wide.fig.left;
    const right = wide.fig.right - wide.target.right;
    ok(left > 100 && Math.abs(left - right) <= 1, `centred in column: ${JSON.stringify(wide)}`);
    strictEqual(wide.capAlign, "center");

    const tight = await measure(r, card, { width: 200, height: 600 }, ".media img");
    ok(tight.target.width <= 200 && Math.abs(tight.target.width - tight.fig.width) <= 1, `scaled to column: ${JSON.stringify(tight)}`);
    ok(Math.abs(tight.target.height / tight.target.width - 1.5) < 0.05, `aspect ratio kept: ${JSON.stringify(tight)}`);

    const marked = { ...card, marks: [{ id: "m1", kind: "pin", at: [0.5, 0.5] }] };
    const mbox = await measure(r, marked, { width: 1440, height: 900 }, ".media .mkw");
    ok(Math.abs(mbox.target.width - 240) <= 1, `marked own width: ${JSON.stringify(mbox)}`);
    ok(Math.abs(mbox.target.left - mbox.fig.left - (mbox.fig.right - mbox.target.right)) <= 1, `marked centred: ${JSON.stringify(mbox)}`);

    const drawnCard = { ...card, tools: ["pin"], draw: { action: "marks", name: "draw" } };
    const dbox = await measure(r, drawnCard, { width: 1440, height: 900 }, ".media .mkw");
    ok(Math.abs(dbox.target.width - 240) <= 2, `editable own width: ${JSON.stringify(dbox)}`);
    ok(Math.abs(dbox.target.left - dbox.fig.left - (dbox.fig.right - dbox.target.right)) <= 2, `editable centred: ${JSON.stringify(dbox)}`);

    const clip = { type: "media", id: "clip", src: "/clip.mp4", alt: "Clip", width: 240, height: 360, video: true };
    const vbox = await measure(r, clip, { width: 1440, height: 900 }, ".media video");
    ok(Math.abs(vbox.target.width - 240) <= 1, `video own width: ${JSON.stringify(vbox)}`);
    ok(Math.abs(vbox.target.left - vbox.fig.left - (vbox.fig.right - vbox.target.right)) <= 1, `video centred: ${JSON.stringify(vbox)}`);

    const hero = { type: "hero", id: "h", title: "Hi", media: { src: svg(240, 160), alt: "Chart", width: 240, height: 160, caption: "Note" } };
    const hbox = await measure(r, hero, { width: 1440, height: 900 }, ".hero .media img");
    ok(hbox.target.left - hbox.fig.left <= 1 && hbox.fig.right - hbox.target.right > 100, `hero stays leading: ${JSON.stringify(hbox)}`);
    strictEqual(hbox.capAlign, "start");
  });
}
