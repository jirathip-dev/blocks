import { deepStrictEqual, ok, strictEqual } from "node:assert/strict";
import { test } from "node:test";
import { fixture, open } from "./webkit.ts";

const wide = open({ width: 1440, height: 900 });
const phone = open({ width: 390, height: 844 });

const pair = (extra = {}) => ({ type: "section", id: "demo", columns: true, blocks: [fixture("section-window"), { ...fixture("section-phone"), ...extra }] });

const draw = (held, blocks) =>
  held.page.evaluate(async (blocks) => {
    const B = window.B;
    const ctx = { screen: "s", act: async () => true, tap: () => {}, open: new Set(), theme: B.plain, store: { get: () => null, put: () => {} } };
    document.getElementById("root").replaceChildren(B.render({ type: "screen", id: "s", blocks }, ctx));
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const box = (e) => {
      const r = e.getBoundingClientRect();
      return { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) };
    };
    const seen = (s) => {
      const r = s.getBoundingClientRect();
      const k = s.querySelector(".dev-k");
      const at = (e) => e && e.getBoundingClientRect().top < r.bottom && e.getBoundingClientRect().bottom > r.top;
      return { first: at(k.firstElementChild), last: at(k.lastElementChild) };
    };
    return [...document.querySelectorAll(".dev")].map((d) => {
      const s = d.querySelector(".dev-s");
      const t = d.querySelector(".dev-t");
      return {
        id: d.dataset.id,
        role: d.getAttribute("role"),
        name: d.getAttribute("aria-label"),
        box: box(d),
        dots: [...d.querySelectorAll(".dev-d>i")].map((i) => getComputedStyle(i).backgroundColor),
        hidden: [...d.querySelectorAll(":scope>[aria-hidden=true],:scope>.dev-h>[aria-hidden=true]")].map((e) => e.className),
        title: { text: t.textContent, lines: t.getBoundingClientRect().height < 2 * parseFloat(getComputedStyle(t).fontSize) ? 1 : 2, cut: t.scrollWidth > t.clientWidth },
        scroll: { over: s.scrollHeight > s.clientHeight + 1, ...seen(s) },
        bezel: getComputedStyle(d).backgroundColor,
        fg: getComputedStyle(d).color,
        overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
      };
    });
  }, blocks);

test("at 1440 a window and a phone sit side by side: three coloured dots hidden from readers, a 340 × 680 phone in the text colour, each a region named by its header", async () => {
  const [win, ph] = await draw(wide, [pair()]);
  deepStrictEqual([win.id, ph.id], ["window", "phone"]);
  deepStrictEqual([win.role, win.name, ph.role, ph.name], ["region", "cooee", "region", "cooee"]);
  strictEqual(win.box.y, ph.box.y);
  ok(win.box.x + win.box.w <= ph.box.x, "the window comes before the phone at 1440");
  deepStrictEqual([ph.box.w, ph.box.h], [340, 680]);
  strictEqual(win.dots.length, 3);
  strictEqual(new Set(win.dots).size, 3);
  deepStrictEqual(win.hidden, ["dev-d"]);
  deepStrictEqual(ph.hidden, ["dev-n"]);
  strictEqual(ph.bezel, ph.fg);
  ok(!win.overflow);
});

test("at 390 the columns stack with the first phone on top, no wider than the screen", async () => {
  const [win, ph] = await draw(phone, [pair()]);
  ok(ph.box.y + ph.box.h <= win.box.y, "the first phone leads the stack");
  ok(ph.box.w <= 390 && win.box.w <= 390);
  strictEqual(ph.box.h, 680);
  ok(!ph.overflow);
});

test("a phone holding more than fits scrolls inside its fixed screen and, anchored at the end, opens at its last block", async () => {
  const many = fixture("section-phone");
  many.blocks = Array.from({ length: 6 }, (_, n) => many.blocks.map((b) => JSON.parse(JSON.stringify(b).replaceAll('"id":"', `"id":"m${n}-`)))).flat();
  const [ph] = await draw(wide, [many]);
  strictEqual(ph.box.h, 680);
  ok(ph.scroll.over, "the phone screen scrolls");
  deepStrictEqual([ph.scroll.first, ph.scroll.last], [false, true]);
  const [top] = await draw(wide, [{ ...many, anchor: "start" }]);
  deepStrictEqual([top.scroll.over, top.scroll.first, top.scroll.last], [true, true, false]);
});

test("a long window header stays on one line, cut with an ellipsis, its full text still the region's name", async () => {
  const long = "Quarterly ops review, Northern Tasmania, draft 7 of the plan we keep editing";
  const [win] = await draw(phone, [{ ...fixture("section-window"), header: long }]);
  deepStrictEqual([win.title.lines, win.title.cut, win.name], [1, true, long]);
  ok(!win.overflow);
});
