import { deepStrictEqual, ok } from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { webkit } from "playwright";
import { shot } from "../../shot/shot.ts";
import { defaultPair } from "../../src/gen/schemes.ts";
import { css } from "../../src/theme.ts";

const BASE = "http://blocks.test/";
const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
const fixture = (name) => JSON.parse(read(`../../../fixtures/blocks/${name}.json`));
const tones = ["ok", "working", "warn", "needs", "bad", "fail", undefined];
const want = ["--g", "--g", "--fk-a", "--fk-a", "--r", "--r", "plain"];

let browser;
before(async () => (browser = await webkit.launch()));
after(() => browser.close());

const open = async (viewport, scheme, style) => {
  const page = await browser.newPage({ viewport });
  const html = `<!doctype html><meta charset=utf-8><style>${read("../../dist/blocks.css")}</style><style>${css(defaultPair, style)}</style><body><div id=root></div><script type=module>import * as B from "./blocks.js"; window.B = B;</script>`;
  await page.route("**/*", (r) => (r.request().url().endsWith("/blocks.js") ? r.fulfill({ body: read("../../dist/blocks.js"), contentType: "text/javascript" }) : r.fulfill({ body: html, contentType: "text/html" })));
  await page.emulateMedia({ colorScheme: scheme });
  await page.goto(BASE);
  await page.waitForFunction(() => window.B);
  return page;
};

const drawn = async (scheme, style) => {
  const page = await open({ width: 390, height: 844 }, scheme, style);
  const got = await page.evaluate(
    (tones) => {
      const B = window.B;
      const ctx = { screen: "s", act: async () => true, tap: () => {}, open: new Set(), theme: B.plain, store: { get: () => null, put: () => {} } };
      const items = tones.map((tone, i) => ({ label: `t${i}`, value: i, tone }));
      document.getElementById("root").replaceChildren(B.render({ type: "screen", id: "s", blocks: [{ type: "stat", id: "load", items }] }, ctx));
      const token = (k) => {
        const probe = Object.assign(document.createElement("i"), { style: `color:var(${k})` });
        document.body.append(probe);
        return getComputedStyle(probe).color;
      };
      const states = ["--g", "--fk-a", "--r"].map((k) => [k, token(k)]);
      return [...document.querySelectorAll(".b-stat__value")].map((b) => states.find(([, c]) => c === getComputedStyle(b).color)?.[0] ?? "plain");
    },
    tones,
  );
  await page.close();
  return got;
};

test("a stat tile draws its value in its tone's colour: ok and working green, warn and needs amber, bad and fail red, none plain; in light, dark and the readable sizes", async () => {
  for (const scheme of ["light", "dark"]) {
    for (const style of [{}, { sizes: "readable" }]) deepStrictEqual(await drawn(scheme, style), want, `${scheme} ${JSON.stringify(style)}`);
  }
});

test("stat.pick toggles single selection, updates screen state for show below, and responds to Tab, Enter and Space", async () => {
  const page = await open({ width: 390, height: 844 }, "light", {});
  const stat = fixture("stat-pick");
  const screen = {
    type: "screen",
    id: "skills",
    blocks: [
      stat,
      { type: "row", id: "r-expired", title: "Ada", show: { any: [{ eq: [{ get: "cert" }, null] }, { eq: [{ get: "cert" }, "expired"] }] } },
      { type: "row", id: "r-valid", title: "Ben", show: { any: [{ eq: [{ get: "cert" }, null] }, { eq: [{ get: "cert" }, "valid"] }] } },
    ],
  };
  await page.evaluate((s) => {
    const root = document.getElementById("root");
    const sync = window.B.behave(root, () => s);
    const ctx = { screen: "skills", act: async () => true, tap: () => {}, open: new Set(), theme: window.B.plain, store: { get: () => null, put: () => {} } };
    root.replaceChildren(window.B.render(s, ctx));
    sync();
  }, screen);

  const state = () =>
    page.evaluate(() => ({
      pressed: [...document.querySelectorAll("button.st[data-tile]")].filter((b) => b.getAttribute("aria-pressed") === "true").map((b) => b.dataset.tile),
      shown: ["r-expired", "r-valid"].filter((id) => !document.querySelector(`[data-id="${id}"]`).hidden),
    }));

  deepStrictEqual(await state(), { pressed: [], shown: ["r-expired", "r-valid"] });

  await page.click('button.st[data-tile="expired"]');
  deepStrictEqual(await state(), { pressed: ["expired"], shown: ["r-expired"] });

  await page.click('button.st[data-tile="valid"]');
  deepStrictEqual(await state(), { pressed: ["valid"], shown: ["r-valid"] });

  await page.click('button.st[data-tile="valid"]');
  deepStrictEqual(await state(), { pressed: [], shown: ["r-expired", "r-valid"] });

  await page.focus('button.st[data-tile="expired"]');
  await page.keyboard.press(process.platform === "darwin" ? "Alt+Tab" : "Tab");
  const focused = await page.evaluate(() => document.activeElement?.getAttribute("data-tile"));
  deepStrictEqual(focused, "missing");

  await page.keyboard.press("Enter");
  deepStrictEqual(await state(), { pressed: ["missing"], shown: [] });

  await page.keyboard.press("Space");
  deepStrictEqual(await state(), { pressed: [], shown: ["r-expired", "r-valid"] });

  await page.close();
});

test("stat.pick wraps 2-3 per row at 390 with >= 44px tiles and fits 1 row at 1440", async () => {
  const picked = fixture("stat-pick-on");
  for (const [width, expectRows] of [
    [390, [2, 3]],
    [1440, [1, 1]],
  ]) {
    const page = await open({ width, height: 844 }, "light", {});
    await page.evaluate((b) => {
      const ctx = { screen: "s", act: async () => true, tap: () => {}, open: new Set(), theme: window.B.plain, store: { get: () => null, put: () => {} } };
      document.getElementById("root").replaceChildren(window.B.render({ type: "screen", id: "s", blocks: [b] }, ctx));
    }, picked);
    const geom = await page.evaluate(() => {
      const rects = [...document.querySelectorAll("button.st")].map((el) => {
        const r = el.getBoundingClientRect();
        return { x: Math.round(r.x), y: Math.round(r.y), w: r.width, h: r.height };
      });
      const rows = new Map();
      for (const r of rects) rows.set(r.y, (rows.get(r.y) ?? 0) + 1);
      return { rects, rowCounts: [...rows.values()], overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth };
    });
    deepStrictEqual(geom.overflow, false, `${width}px overflow`);
    for (const r of geom.rects) ok(r.w >= 44 && r.h >= 44, `${width}px tile ${r.w}x${r.h} < 44`);
    ok(geom.rowCounts.length >= expectRows[0] && geom.rowCounts.length <= expectRows[1], `${width}px rows: ${JSON.stringify(geom.rowCounts)}`);
    if (width === 390) for (const n of geom.rowCounts) ok(n >= 2 && n <= 3, `390px row count ${n} not 2..3`);
    await page.close();
  }
});

test("stat.pick keeps toned value colour under current bar and fill", async () => {
  const picked = fixture("stat-pick-on");
  for (const current of ["bar", "fill"]) {
    const page = await open({ width: 390, height: 844 }, "light", { current });
    await page.evaluate((b) => {
      const ctx = { screen: "s", act: async () => true, tap: () => {}, open: new Set(), theme: window.B.plain, store: { get: () => null, put: () => {} } };
      document.getElementById("root").replaceChildren(window.B.render({ type: "screen", id: "s", blocks: [b] }, ctx));
    }, picked);
    const look = await page.evaluate(() => {
      const tok = (k, prop = "color") => {
        const i = Object.assign(document.createElement("i"), { style: `${prop}:var(${k})` });
        document.body.append(i);
        return getComputedStyle(i).getPropertyValue(prop);
      };
      const on = document.querySelector('button.st[aria-pressed="true"]');
      const s = getComputedStyle(on);
      return { shadow: s.boxShadow, bg: s.backgroundColor, border: s.borderTopColor, valueColor: getComputedStyle(on.querySelector("b")).color, red: tok("--r"), lead: tok("--l"), edge: tok("--edge", "background-color") };
    });
    deepStrictEqual(look.valueColor, look.red, `${current}: toned value stays red`);
    if (current === "bar") {
      ok(look.shadow !== "none", `bar: expected inset bar shadow, got ${look.shadow}`);
      deepStrictEqual(look.border, look.lead);
    } else {
      deepStrictEqual(look.shadow, "none");
      deepStrictEqual(look.bg, look.edge);
    }
    await page.close();
  }
});

test("blocks-shot passes --check against its tree and layout/tap-target/clipped-text probes on stat-pick and stat-pick-on at 390 and 1440 in HTML and React", async () => {
  for (const name of ["stat-pick", "stat-pick-on"]) {
    const block = fixture(name);
    for (const size of ["390x844", "1440x900"]) {
      for (const adapter of ["html", "react"]) {
        const treePath = adapter === "react" ? `../../../fixtures/trees/react/${name}.json` : `../../../fixtures/trees/${name}.json`;
        const expect = JSON.parse(read(treePath));
        const run = await shot({ browser, screen: block, expect, size, check: true, probes: true, adapter, name });
        const nonContrast = run.faults.filter((f) => !f.includes("render/contrast"));
        deepStrictEqual(nonContrast, [], `${name} ${size} ${adapter}`);
      }
    }
  }
});

test("terminal look (sizes: fit) stacks stat labels beneath values and keeps regular phone screen title weight at 1440 and 390", async () => {
  const looks = JSON.parse(read("../../../site/looks.json"));
  const termCss = css(looks.terminal.schemes, looks.terminal.style);
  const screen = {
    type: "screen",
    id: "t",
    title: "Daemon Monitor",
    blocks: [
      {
        type: "stat",
        id: "host-metrics",
        items: [
          { value: "7", of: "8", label: "Workers" },
          { value: "12", label: "Queue" },
          { value: "2", label: "Needs Input", tone: "warn" },
          { value: "1", label: "Failed", tone: "bad" },
        ],
      },
    ],
  };
  for (const [width, height] of [
    [1440, 900],
    [390, 844],
  ]) {
    const page = await browser.newPage({ viewport: { width, height } });
    const html = `<!doctype html><meta charset=utf-8><style>${read("../../dist/blocks.css")}${termCss}</style><body><div id=root></div><script type=module>import * as B from "./blocks.js"; window.B = B;</script>`;
    await page.route("**/*", (r) => (r.request().url().endsWith("/blocks.js") ? r.fulfill({ body: read("../../dist/blocks.js"), contentType: "text/javascript" }) : r.fulfill({ body: html, contentType: "text/html" })));
    await page.goto(BASE);
    await page.waitForFunction(() => window.B);
    const info = await page.evaluate((s) => {
      const ctx = { screen: s.id, act: async () => true, tap: () => {}, open: new Set(), theme: window.B.plain, store: { get: () => null, put: () => {} } };
      document.getElementById("root").replaceChildren(window.B.render(s, ctx));
      const titleWeight = getComputedStyle(document.querySelector(".b-screen__title")).fontWeight;
      const tiles = [...document.querySelectorAll(".st")].map((st) => {
        const cs = getComputedStyle(st);
        const b = st.querySelector("b").getBoundingClientRect();
        const m = st.querySelector(".m").getBoundingClientRect();
        const ms = getComputedStyle(st.querySelector(".m"));
        return {
          flexDirection: cs.flexDirection,
          flexWrap: cs.flexWrap,
          mFlexBasis: ms.flexBasis,
          bBottom: b.bottom,
          mTop: m.top,
        };
      });
      return { titleWeight, tiles };
    }, screen);
    for (const tile of info.tiles) {
      deepStrictEqual([tile.flexDirection, tile.flexWrap, tile.mFlexBasis], ["column", "nowrap", "auto"], `${width}px tile flex`);
      ok(tile.mTop >= tile.bBottom - 1, `${width}px label must stack below value: ${JSON.stringify(tile)}`);
    }
    if (width === 390) deepStrictEqual(info.titleWeight, "400", "390px terminal screen title stays regular weight");
    await page.close();
  }
});
