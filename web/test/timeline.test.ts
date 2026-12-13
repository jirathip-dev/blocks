import { deepStrictEqual, ok } from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { webkit } from "playwright";
import { reactJs, shot } from "../shot/shot.ts";

const BASE = "http://blocks.test/";
const at = (p) => new URL(p, import.meta.url);
let browser;
before(async () => (browser = await webkit.launch()));
after(() => browser.close());

async function months(width, px, from, to) {
  const page = await browser.newPage({ viewport: { width, height: 800 } });
  await page.route("**/*", (r) => {
    const p = r.request().url().slice(BASE.length);
    if (p === "") return r.fulfill({ body: "<!doctype html><meta charset=utf-8><link rel=stylesheet href=blocks.css><body><main id=root></main>", contentType: "text/html" });
    if (p === "blocks.js" || p === "blocks.css") return r.fulfill({ body: readFileSync(at(`../dist/${p}`)), contentType: p.endsWith(".css") ? "text/css" : "text/javascript" });
    return r.fulfill({ status: 404 });
  });
  await page.goto(BASE);
  const out = await page.evaluate(
    async ([px, from, to]) => {
      const B = await import(new URL("blocks.js", location.href).href);
      const store = { get: () => (px === null ? null : String(px)), put: () => {} };
      const ctx = { screen: "s", act: async () => true, tap: () => {}, open: new Set(), theme: B.plain, store };
      document.getElementById("root").append(B.render({ type: "timeline", id: "t", from, to, tracks: [{ id: "r", title: "Row", bars: [] }] }, ctx));
      return [...document.querySelectorAll(".tmm>span")].map((s) => {
        const room = s.getBoundingClientRect().right;
        const forms = [...s.querySelectorAll("b>s>i")].map((i) => ({ text: i.textContent, r: i.getBoundingClientRect() }));
        const line = s.querySelector("b").getBoundingClientRect().top;
        const top = forms.findLast((f) => f.r.top === line);
        const fit = forms.filter((f) => f.r.width <= room - f.r.left).map((f) => f.text);
        return { shown: top?.text ?? "", clipped: top ? top.r.right > room : false, longest: fit.at(-1) ?? "" };
      });
    },
    [px, from, to],
  );
  await page.close();
  return out;
}

test("a month label shows its full name, the short name with the year, the short name or nothing, whichever fits, never clipped", async () => {
  for (const [w, px, from, to, want] of [
    [1440, 32, "2026-10-31", "2026-12-02", ["Oct", "November 2026", "Dec 2026"]],
    [1440, 16, "2026-11-27", "2027-01-01", ["Nov 2026", "December 2026", ""]],
    [1440, 4, "2026-09-15", "2027-01-03", ["Sep 2026", "October 2026", "November 2026", "December 2026", ""]],
    [390, null, "2026-11-01", "2026-12-03", ["November 2026", "Dec 2026"]],
  ]) {
    const got = await months(w, px, from, to);
    deepStrictEqual(got.map((m) => m.shown), want, `${w} ${px}`);
    for (const m of got) deepStrictEqual([m.clipped, m.shown], [false, m.longest], `${w} ${px}`);
  }
});

test("categorical series bars draw distinct colours in light and dark modes and stack multi-group bands", async () => {
  const probe = async (scheme) => {
    const page = await browser.newPage({ viewport: { width: 1200, height: 600 }, colorScheme: scheme });
    await page.route("**/*", (r) => {
      const p = r.request().url().slice(BASE.length);
      if (p === "") return r.fulfill({ body: "<!doctype html><meta charset=utf-8><link rel=stylesheet href=blocks.css><body><main id=root></main>", contentType: "text/html" });
      if (p === "blocks.js" || p === "core.js" || p === "blocks.css") return r.fulfill({ body: readFileSync(at(`../dist/${p}`)), contentType: p.endsWith(".css") ? "text/css" : "text/javascript" });
      return r.fulfill({ status: 404 });
    });
    await page.goto(BASE);
    const res = await page.evaluate(async (mode) => {
      const [B, C] = await Promise.all([import(new URL("blocks.js", location.href).href), import(new URL("core.js", location.href).href)]);
      const style = document.createElement("style");
      style.textContent = C.css(C.defaultPair[mode]);
      document.head.append(style);
      const ctx = { screen: "s", act: async () => true, tap: () => {}, open: new Set(), theme: B.plain, store: { get: () => null, put: () => {} } };
      const block = {
        type: "timeline",
        id: "t",
        from: "2026-12-01",
        to: "2026-12-10",
        tracks: [
          { id: "r0", title: "By index", bars: [{ id: "b0", start: "2026-12-01", end: "2026-12-03", label: "Zero", series: 0 }, { id: "b1", start: "2026-12-04", end: "2026-12-06", label: "Wrap", series: 12 }] },
          { id: "r1", title: "By name", bars: [{ id: "b2", start: "2026-12-01", end: "2026-12-04", label: "Rose", series: "rose", tone: "bad" }, { id: "b3", start: "2026-12-05", end: "2026-12-08", label: "Fallback", series: "mystery", tone: "ok" }] },
          { id: "r2", title: "Stacked", bars: [{ id: "b4", start: "2026-12-01", end: "2026-12-08", label: "Multi", series: ["blue", 4, "purple"] }] },
        ],
      };
      document.getElementById("root").append(B.render(block, ctx));
      return [...document.querySelectorAll(".tmb")].map((el) => {
        const cs = getComputedStyle(el);
        const bands = [...el.querySelectorAll(".tmbg>i")].map((i) => {
          const s = getComputedStyle(i);
          return { border: s.borderLeftColor, bg: s.backgroundColor, h: i.getBoundingClientRect().height };
        });
        return { cls: el.className, border: cs.borderTopColor, bg: cs.backgroundColor, bands };
      });
    }, scheme);
    await page.close();
    return res;
  };
  const [light, dark] = [await probe("light"), await probe("dark")];
  for (const bars of [light, dark]) {
    deepStrictEqual(bars[0].cls, "tmb cat");
    deepStrictEqual(bars[0].border, bars[1].border);
    deepStrictEqual(bars[0].bg, bars[1].bg);
    deepStrictEqual(bars[2].cls, "tmb cat");
    deepStrictEqual(bars[2].border === bars[0].border, false);
    deepStrictEqual(bars[3].cls, "tmb ok");
    deepStrictEqual(bars[4].cls, "tmb cats");
    deepStrictEqual(bars[4].bands.length, 3);
    deepStrictEqual(new Set(bars[4].bands.map((b) => b.border)).size, 3);
    for (const band of bars[4].bands) deepStrictEqual(band.h > 4, true);
  }
  deepStrictEqual(light[0].border === dark[0].border, false);
  deepStrictEqual(light[2].border === dark[2].border, false);
  deepStrictEqual(light[4].bands[1].border === dark[4].bands[1].border, false);
});

const fixture = (p) => JSON.parse(readFileSync(fileURLToPath(at(`../../fixtures/${p}`)), "utf8"));

async function openAsidePage(width, aside, plain) {
  const page = await browser.newPage({ viewport: { width, height: 900 } });
  await page.route("**/*", (r) => {
    const p = r.request().url().slice(BASE.length);
    if (p === "") return r.fulfill({ body: "<!doctype html><meta charset=utf-8><link rel=stylesheet href=blocks.css><body><main id=plain></main><main id=html></main><main id=react></main>", contentType: "text/html" });
    if (p === "blocks.js" || p === "core.js" || p === "blocks.css") return r.fulfill({ body: readFileSync(at(`../dist/${p}`)), contentType: p.endsWith(".css") ? "text/css" : "text/javascript" });
    return r.fulfill({ status: 404 });
  });
  await page.goto(BASE);
  await page.addScriptTag({ content: reactJs() });
  await page.evaluate(
    async ([asideBlock, plainBlock]) => {
      const [B, C] = await Promise.all([import(new URL("blocks.js", location.href).href), import(new URL("core.js", location.href).href)]);
      const style = document.createElement("style");
      style.textContent = C.css(C.defaultPair.light);
      document.head.append(style);
      window.posts = [];
      window.sent = [];
      const ctx = { screen: "s", act: async (a) => (window.posts.push(a), true), tap: () => {}, open: new Set(), theme: B.plain, store: { get: () => null, put: () => {} } };
      document.getElementById("plain").append(B.render(plainBlock, ctx));
      document.getElementById("html").append(B.render(asideBlock, ctx));
      window.R.boot(document.getElementById("react"), asideBlock, { sent: (a) => (window.sent.push(a), true), dropped: () => {} });
    },
    [aside, plain],
  );
  await page.waitForSelector("#react button.tmaf");
  return page;
}

const readAsideState = (page, root) =>
  page.evaluate((sel) => {
    const host = document.querySelector(sel);
    const [r1, , r3] = [...host.querySelectorAll(".tmr")];
    const det = host.querySelector(".tmdet");
    const submit = det.querySelector("[data-submit]");
    const tml = r1.querySelector(".tml").getBoundingClientRect();
    const tma = r1.querySelector(".tma").getBoundingClientRect();
    const ca = host.querySelector(".tmca");
    return {
      header: ca.textContent,
      headerW: ca.getBoundingClientRect().width,
      expanded: [...host.querySelectorAll("button.tmaf")].map((b) => b.getAttribute("aria-expanded")),
      r3HasBtn: r3.querySelector("button.tmaf") !== null,
      r3Badge: r3.querySelector(".tma .tag").textContent,
      detailIds: [...det.querySelectorAll("[data-block]")].map((e) => e.dataset.id),
      closedInDom: host.querySelector("[data-id=aside-s1-docs]") !== null,
      tmlRight: tml.right,
      tmlBottom: tml.bottom,
      tmaLeft: tma.left,
      tmaTop: tma.top,
      detRight: det.getBoundingClientRect().right,
      detBottom: det.getBoundingClientRect().bottom,
      submitRight: submit.getBoundingClientRect().right,
      r3Top: r3.getBoundingClientRect().top,
      r3BarTop: r3.querySelector(".tmb").getBoundingClientRect().top,
    };
  }, root);

function assertAsideState(state, root, width) {
  deepStrictEqual(state.header, "Docs");
  deepStrictEqual(state.expanded, ["false", "true"]);
  deepStrictEqual(state.r3HasBtn, false);
  ok(state.r3Badge.includes("4/5"));
  deepStrictEqual(state.closedInDom, false);
  ok(state.detailIds.includes("aside-s2-docs"));
  ok(state.detailIds.includes("aside-s2-create"));
  ok(state.r3Top >= state.detBottom - 1, `${root} ${width}: row 3 below detail`);
  ok(state.r3BarTop >= state.detBottom, `${root} ${width}: row 3 bar below detail`);
  ok(state.submitRight <= state.detRight + 1, `${root} ${width}: submit fits inside detail`);
  if (width >= 1000) {
    ok(state.headerW > 0, `${root} ${width}: header visible`);
    ok(state.tmaLeft >= state.tmlRight - 1, `${root} ${width}: aside beside label`);
  } else {
    deepStrictEqual(state.headerW, 0);
    ok(state.tmaTop >= state.tmlBottom - 1, `${root} ${width}: aside below subtitle`);
  }
}

async function probeAside(width, aside, plain) {
  const page = await openAsidePage(width, aside, plain);
  const plainExtra = await page.locator("#plain .tmas, #plain .tmlead, #plain .tmca, #plain .tma, #plain .tmaf, #plain .tmdet").count();
  deepStrictEqual(plainExtra, 0);
  for (const root of ["#html", "#react"]) {
    assertAsideState(await readAsideState(page, root), root, width);
    const btns = page.locator(`${root} button.tmaf`);
    await btns.nth(0).click();
    await btns.nth(1).focus();
    await page.keyboard.press("Enter");
    await btns.nth(0).focus();
    await page.keyboard.press("Space");
  }
  await page.waitForFunction(() => window.sent.length === 3);
  const [posts, sent] = await page.evaluate(() => [window.posts, window.sent]);
  const want = [
    { action: "fold", block: "aside", values: { row: "s1", open: true } },
    { action: "fold", block: "aside", values: { row: "s2", open: false } },
    { action: "fold", block: "aside", values: { row: "s1", open: true } },
  ];
  deepStrictEqual(posts, want);
  deepStrictEqual(sent, want.map((a) => ({ screen: "aside", ...a })));
  await page.close();
}

test("timeline aside badge and in-place detail draw and fold identically in HTML and React at 1440 and 390", async () => {
  const aside = fixture("blocks/timeline-aside.json");
  const plain = fixture("blocks/timeline.json");
  await probeAside(1440, aside, plain);
  await probeAside(390, aside, plain);
});

async function probeAdopted(name, blockId, formId, formAction) {
  const page = await browser.newPage({ viewport: { width: 1200, height: 800 } });
  const logs = [];
  const posted = [];
  page.on("console", (m) => logs.push(m.text()));
  const screen = readFileSync(fileURLToPath(at(`../../fixtures/blocks/${name}.json`)), "utf8");
  const html = readFileSync(fileURLToPath(at(`../../fixtures/html/${name}.html`)), "utf8");
  const js = readFileSync(at("../dist/blocks.js"), "utf8");
  await page.route("**/*", (r) => {
    const u = r.request().url();
    if (u.endsWith("/blocks.js")) return r.fulfill({ body: js, contentType: "text/javascript" });
    if (u.endsWith("/act")) {
      posted.push(JSON.parse(r.request().postData() ?? "{}"));
      return r.fulfill({ body: JSON.stringify({ ops: [] }), contentType: "application/json" });
    }
    return r.fulfill({
      body: `<!doctype html><body><main>${html}</main><script id=blocks-screen type=application/json data-action=/act>${screen}</script><script type=module src=/blocks.js></script></body>`,
      contentType: "text/html",
    });
  });
  await page.goto(BASE, { waitUntil: "networkidle" });
  deepStrictEqual(logs, [], name);
  const post = (go) => Promise.all([page.waitForResponse((r) => r.url().endsWith("/act")), go()]);
  await post(() => page.locator("button.tmaf").first().click());
  await post(() => page.locator(`[data-id="${formId}"] button[type="submit"]`).click());
  deepStrictEqual(posted.map((p) => [p.action, p.block]), [["fold", blockId], [formAction, formId]], name);
  await page.close();
}

test("SSR adopt() hydrates timeline-aside and modal-crew-docs without warnings and handles fold and detail forms", async () => {
  await probeAdopted("timeline-aside", "aside", "aside-s2-create", "create-aside-record");
  await probeAdopted("modal-crew-docs", "cdoc-timeline", "cdoc-s2-create", "create-cdoc-record");
});

test("timeline aside badge aria-label resolves bound Shown without object coercion", async () => {
  const screen = {
    type: "screen",
    id: "bound",
    title: "Bound",
    state: { docs: "3/5" },
    blocks: [
      { type: "stat", id: "st", label: "Docs", value: { get: "docs" } },
      {
        type: "timeline",
        id: "tl",
        from: "2026-12-01",
        to: "2026-12-05",
        aside: { label: "Docs" },
        tracks: [{ id: "r1", title: "Seat 1", aside: { text: { get: "docs" }, tone: "warn" }, detail: [{ type: "text", id: "d1", body: "Missing" }], bars: [] }],
      },
    ],
  };
  const page = await openAsidePage(1200, screen, fixture("blocks/timeline.json"));
  const labels = await page.evaluate(() => ["#html", "#react"].map((s) => document.querySelector(`${s} button.tmaf`).getAttribute("aria-label")));
  deepStrictEqual(labels, ["Seat 1, Docs", "Seat 1, Docs, 3/5"]);
  await page.close();
});

test("timeline-aside and modal-crew-docs pass shot checks and probes at 390 and 1440 in HTML and React", async () => {
  for (const name of ["timeline-aside", "modal-crew-docs"]) {
    const screen = fixture(`blocks/${name}.json`);
    const expect = fixture(`trees/${name}.json`);
    for (const size of ["390x844", "1440x900"]) {
      for (const adapter of ["html", "react"]) {
        const checked = await shot({ screen, expect, name, size, adapter, check: true, browser });
        deepStrictEqual(checked.faults, [], `${name} ${size} ${adapter}`);
        const probed = await shot({ screen, expect, name, size, adapter, probes: true, browser });
        const drop = (s) => s.rule === "render/contrast" || (size === "1440x900" && s.rule === "render/tap-target" && !s.at.endsWith("timeline#aside") && !s.at.endsWith("timeline#cdoc-timeline"));
        deepStrictEqual(probed.seen.filter((s) => !drop(s)), [], `${name} ${size} ${adapter}`);
      }
    }
  }
});

test("timeline-aside, modal-crew-docs, and timeline-fold write identical markup across SSR, HTML, and React", async () => {
  const page = await browser.newPage({ viewport: { width: 1200, height: 800 } });
  await page.route("**/*", (r) => {
    const p = r.request().url().slice(BASE.length);
    if (p === "") return r.fulfill({ body: "<!doctype html><meta charset=utf-8><body><div id=html></div><div id=react></div>", contentType: "text/html" });
    if (p === "blocks.js") return r.fulfill({ body: readFileSync(at("../dist/blocks.js")), contentType: "text/javascript" });
    return r.fulfill({ status: 404 });
  });
  await page.goto(BASE);
  await page.addScriptTag({ content: reactJs() });
  for (const name of ["timeline-aside", "modal-crew-docs", "timeline-fold"]) {
    const b = fixture(`blocks/${name}.json`);
    const ssr = readFileSync(fileURLToPath(at(`../../fixtures/html/${name}.html`)), "utf8");
    const [htmlSig, reactSig, ssrSig, siteSig] = await page.evaluate(
      async ([block, html]) => {
        const B = await import(new URL("blocks.js", location.href).href);
        const ctx = { screen: String(block.id ?? ""), act: async () => true, tap: () => {}, open: new Set(), theme: B.plain, store: { get: () => null, put: () => {} }, held: new Map() };
        const a = document.getElementById("html"), r = document.getElementById("react");
        a.replaceChildren(B.render(block, ctx));
        if (window.v) window.v.set(block);
        else window.v = window.R.boot(r, block, { sent: () => true, dropped: () => {} });
        await new Promise((t) => requestAnimationFrame(t));
        const kept = (n) => n === "role" || n.startsWith("data-") || n.startsWith("aria-");
        const seen = (e) => [e.tagName, [...e.classList].sort().join(" "), e.getAttributeNames().filter(kept).sort().map((n) => `${n}=${e.getAttribute(n)}`), [...e.childNodes].filter((t) => t.nodeType === 3).map((t) => t.textContent).join("")];
        const all = (root) => (root ? [root, ...root.querySelectorAll("*")].map(seen) : []);
        const bare = (x) => {
          const c = x.cloneNode(true);
          c.querySelectorAll(".tmz, .b-sr").forEach((e) => e.remove());
          return c;
        };
        const sig = (e) =>
          [e, ...e.querySelectorAll("*")]
            .filter((x) => !x.classList.contains("b-sr"))
            .filter((x) => !x.closest(".tmgh") && (x.hasAttribute("data-block") || x.hasAttribute("data-action") || [...x.classList].some((c) => c.startsWith("b-") || c.startsWith("as-"))))
            .map((x) => ({
              tag: x.tagName,
              cls: [...x.classList].sort().join(" "),
              hooks: ["data-block", "data-variant", "data-tone", "data-fallback", "data-action", "role", "aria-label"].map((k) => x.getAttribute(k)),
              id: x.dataset.id || "",
              text: bare(x).textContent.replace(/\s+/g, " ").trim(),
            }));
        const ssrRoot = new DOMParser().parseFromString(html, "text/html").body.querySelector("[data-block]");
        return [all(a.firstElementChild), all(r.querySelector(".b-view").firstElementChild), sig(ssrRoot), sig(a.firstElementChild)];
      },
      [b, ssr],
    );
    deepStrictEqual(reactSig, htmlSig, `${name} react vs html`);
    deepStrictEqual(ssrSig, siteSig, `${name} ssr vs html`);
  }
  await page.close();
});

