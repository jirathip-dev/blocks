import { deepStrictEqual, ok, strictEqual } from "node:assert/strict";
import { test } from "node:test";
import { fixture, mounter, open } from "./webkit.ts";

const web = open({ width: 1440, height: 900 });

const mount = mounter(web);
const read = () =>
  web.page.evaluate(() => {
    const strip = document.querySelector(".tqb");
    const tip = document.querySelector(".tqq");
    const box = document.querySelector(".tqk").getBoundingClientRect();
    const t = tip?.getBoundingClientRect();
    return {
      label: strip.getAttribute("aria-label"),
      readout: document.querySelector(".tqr")?.textContent ?? null,
      tip: tip?.textContent ?? null,
      inside: t ? t.left >= box.left - 0.5 && t.right <= box.right + 0.5 : null,
      on: [...strip.children].findIndex((s) => s.classList.contains("on")),
    };
  });

test("a strip with no tap is one focusable group: arrow keys, Home and End move the polite readout, the name and the hint", async () => {
  await mount(fixture("steps-uptime"));
  const start = await read();
  deepStrictEqual(start, { label: "API uptime: 30 segments, Day 30 · Operational · 100%", readout: "Day 30 · Operational · 100%", tip: null, inside: null, on: -1 });
  strictEqual(await web.page.$eval(".tqr", (r) => r.getAttribute("aria-live")), "polite");
  strictEqual(await web.page.$$eval(".tqb button, .tqb a, .tqb [tabindex]", (x) => x.length), 0);
  await web.page.focus(".tqb");
  await web.page.keyboard.press("ArrowLeft");
  deepStrictEqual(await read(), { label: "API uptime: 30 segments, Day 29 · Operational · 100%", readout: "Day 29 · Operational · 100%", tip: "Day 29 · Operational · 100%", inside: true, on: 28 });
  await web.page.keyboard.press("Home");
  deepStrictEqual((await read()).readout, "Day 1 · Operational · 100%");
  ok((await read()).inside, "the hint over the first segment stays inside the strip's box");
  await web.page.keyboard.press("ArrowLeft");
  deepStrictEqual((await read()).on, 0);
  for (let i = 0; i < 10; i++) await web.page.keyboard.press("ArrowRight");
  deepStrictEqual((await read()).readout, "Day 11 · Degraded · 14 min slow responses");
  await web.page.keyboard.press("End");
  deepStrictEqual((await read()).on, 29);
  ok((await read()).inside, "the hint over the last segment stays inside the strip's box");
});

test("a pointer over the strip scrubs to the segment under it; leaving puts the readout back on the current segment", async () => {
  await mount(fixture("steps-uptime"));
  const at = await web.page.$$eval(".tqb > li", (s) => s.map((x) => { const r = x.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }));
  const picked = async () => {
    const r = await read();
    return [r.readout, r.tip, r.on];
  };
  await web.page.mouse.move(...at[18]);
  deepStrictEqual(await picked(), ["Day 19 · Outage · 6 min down", "Day 19 · Outage · 6 min down", 18]);
  await web.page.mouse.move(at[18][0], at[18][1] + 300);
  deepStrictEqual(await picked(), ["Day 30 · Operational · 100%", null, -1]);
});

test("a strip with taps makes each segment a link or button of at least 44 by 44 that scrolls inside the box on a phone", async () => {
  const b = fixture("steps-gates");
  b.items[2].tap = { action: "rerun", values: { run: 1183 } };
  await mount(b, 390);
  const r = await web.page.evaluate(() => {
    const strip = document.querySelector(".tqb");
    const segs = [...strip.querySelectorAll(".tqi")];
    return {
      tags: segs.map((s) => s.tagName),
      names: segs.map((s) => s.getAttribute("aria-label")),
      current: segs.findIndex((s) => s.getAttribute("aria-current") === "step"),
      small: segs.map((s) => s.getBoundingClientRect()).filter((x) => x.width < 44 || x.height < 44).length,
      scrolls: strip.scrollWidth > strip.clientWidth && getComputedStyle(strip).overflowX === "auto",
      page: document.documentElement.scrollWidth,
      readout: document.querySelector(".tqr"),
      action: segs[2].dataset.action,
    };
  });
  deepStrictEqual(r, {
    tags: ["BUTTON", "BUTTON", "BUTTON", "BUTTON", "BUTTON", "BUTTON", "BUTTON", "BUTTON"],
    names: b.items.map((i) => `${i.label} · ${i.meta}`),
    current: 7,
    small: 0,
    scrolls: true,
    page: 390,
    readout: null,
    action: "rerun",
  });
  await web.page.click(".tqi >> nth=2");
  await web.page.click(".tqi >> nth=0");
  deepStrictEqual(await web.page.evaluate(() => window.taps), [{ action: "rerun", values: { run: 1183 } }, { open: "#run-1181" }]);
  b.items[0].tap = { url: "https://x.test/run/1181" };
  await mount(b, 1440);
  deepStrictEqual(await web.page.$eval(".tqi", (a) => [a.tagName, a.href]), ["A", "https://x.test/run/1181"]);
});

test("segments fill by tone, a hollow one keeps an edge; 200 segments fit a phone; no segments say the empty text, compact none", async () => {
  const tones = ["ok", "done", "warn", "bad", "info", "accent", "idle"];
  await mount({ type: "steps", style: "ticks", id: "t", title: "Tones", items: tones.map((tone) => ({ label: tone, tone })) });
  const fills = await web.page.$$eval(".tqi", (s) => s.map((x) => [getComputedStyle(x).backgroundColor, getComputedStyle(x).boxShadow !== "none"]));
  const vars = await web.page.evaluate(() => ["--g", "--l", "--a", "--r", "--c", "--p"].map((v) => { const p = document.createElement("i"); p.style.color = `var(${v})`; document.body.append(p); const c = getComputedStyle(p).color; p.remove(); return c; }));
  deepStrictEqual(fills.slice(0, 6).map(([c]) => c), vars);
  deepStrictEqual(fills.map(([, edge]) => edge), [false, false, false, false, false, false, true]);
  strictEqual(fills[6][0], "rgba(0, 0, 0, 0)");
  await mount({ type: "steps", style: "ticks", id: "t", items: Array.from({ length: 200 }, (_, i) => ({ label: `Day ${i + 1}`, tone: "ok" })) }, 390);
  strictEqual(await web.page.evaluate(() => document.documentElement.scrollWidth), 390);
  await mount({ type: "steps", style: "ticks", id: "t", title: "History", items: [] });
  strictEqual(await web.page.$eval(".tqk", (e) => e.textContent), "HistoryNo status history");
  await mount({ type: "steps", style: "ticks", id: "t", title: "History", items: [], compact: true, empty: "never" });
  strictEqual(await web.page.$eval(".tqk", (e) => e.textContent), "History");
});
