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
    [1440, 32, "2026-10-31", "2026-12-02", ["Oct", "November 2026", "Dec"]],
    [1440, 16, "2026-11-27", "2027-01-01", ["Nov", "December 2026", ""]],
    [1440, 4, "2026-09-15", "2027-01-03", ["Sep", "October 2026", "November 2026", "December 2026", ""]],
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

test("timeline aside column fits its widest badge in HTML and React at 1440, up to 160 px", async () => {
  const page = await openAsidePage(1440, fixture("stress/timeline-aside-long.json"), fixture("blocks/timeline.json"));
  await page.waitForFunction(() => document.fonts.status === "loaded");
  const cells = await page.evaluate(() =>
    ["#html", "#react"].flatMap((root) =>
      [...document.querySelectorAll(`${root} .tma`)].map((cell) => {
        const tag = cell.querySelector(".tag");
        return { root, text: tag.textContent, width: cell.getBoundingClientRect().width, cut: tag.scrollWidth > tag.clientWidth };
      }),
    ),
  );
  ok(cells.some((c) => c.text.includes("Missing 3 of 5 +1")));
  for (const c of cells) {
    deepStrictEqual(c.cut, false, `${c.root} ${c.text}: badge cut short`);
    ok(c.width <= 160, `${c.root}: aside column ${c.width} px over 160`);
  }
  await page.close();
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

test("timeline, timeline-aside, and modal-crew-docs pass shot checks at 390 and 1440 in HTML and React", async () => {
  for (const name of ["timeline", "timeline-aside", "modal-crew-docs"]) {
    const screen = fixture(`blocks/${name}.json`);
    const expect = fixture(`trees/${name}.json`);
    for (const size of ["390x844", "1440x900"]) {
      for (const adapter of ["html", "react"]) {
        const checked = await shot({ screen, expect, name, size, adapter, check: true, browser });
        deepStrictEqual(checked.faults, [], `${name} ${size} ${adapter}`);
        if (name === "timeline") continue;
        const probed = await shot({ screen, expect, name, size, adapter, probes: true, browser });
        const drop = (s) => s.rule === "render/contrast" || (size === "1440x900" && s.rule === "render/tap-target");
        deepStrictEqual(probed.seen.filter((s) => !drop(s)), [], `${name} ${size} ${adapter}`);
      }
    }
  }
});

test("timeline, timeline-aside, modal-crew-docs, and timeline-fold write identical markup across SSR, HTML, and React", async () => {
  const page = await browser.newPage({ viewport: { width: 1200, height: 800 } });
  await page.route("**/*", (r) => {
    const p = r.request().url().slice(BASE.length);
    if (p === "") return r.fulfill({ body: "<!doctype html><meta charset=utf-8><body><div id=html></div><div id=react></div>", contentType: "text/html" });
    if (p === "blocks.js") return r.fulfill({ body: readFileSync(at("../dist/blocks.js")), contentType: "text/javascript" });
    return r.fulfill({ status: 404 });
  });
  await page.goto(BASE);
  await page.addScriptTag({ content: reactJs() });
  for (const name of ["timeline", "timeline-aside", "modal-crew-docs", "timeline-fold"]) {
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

const makeTodayScreen = (base, { tl, loc } = {}) => {
  const timeline = { ...base };
  if (tl === null) delete timeline.today;
  else if (tl !== undefined) timeline.today = tl;
  const sc = { type: "screen", id: "tl-today", title: "Plan", blocks: [timeline] };
  if (loc) sc.locale = { today: loc };
  return sc;
};

async function openTodayPage(isoTime) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.clock.install({ time: new Date(isoTime) });
  await page.route("**/*", (r) => {
    const p = r.request().url().slice(BASE.length);
    if (p === "") return r.fulfill({ body: "<!doctype html><meta charset=utf-8><link rel=stylesheet href=blocks.css><body><main id=html></main><main id=react></main>", contentType: "text/html" });
    if (p === "blocks.js" || p === "core.js" || p === "blocks.css") return r.fulfill({ body: readFileSync(at(`../dist/${p}`)), contentType: p.endsWith(".css") ? "text/css" : "text/javascript" });
    return r.fulfill({ status: 404 });
  });
  await page.goto(BASE);
  await page.addScriptTag({ content: reactJs() });
  return page;
}

const probeToday = (page, screen, accentHex) =>
  page.evaluate(
    async ([sc, hex]) => {
      const [B, C] = await Promise.all([import(new URL("blocks.js", location.href).href), import(new URL("core.js", location.href).href)]);
      if (!document.getElementById("clean-scheme")) {
        const style = document.createElement("style");
        style.id = "clean-scheme";
        style.textContent = `${C.css(C.defaultPair.light)}\n:root{--l:${hex}}`;
        document.head.append(style);
      }
      const bag = new Map();
      const store = { get: (k) => bag.get(k) ?? null, put: (k, v) => (v === null ? bag.delete(k) : bag.set(k, v)) };
      const ctx = { screen: sc.id, act: async () => true, tap: () => {}, open: new Set(), theme: B.plain, store, locale: sc.locale };
      const hRoot = document.getElementById("html"), rRoot = document.getElementById("react");
      hRoot.replaceChildren(B.render(sc, ctx));
      if (window.todayView) window.todayView.set(sc);
      else window.todayView = window.R.boot(rRoot, sc, { sent: () => true, dropped: () => {} });
      await new Promise((t) => requestAnimationFrame(t));
      const mark = document.createElement("span");
      mark.style.color = "var(--l)";
      document.body.append(mark);
      const accent = getComputedStyle(mark).color;
      mark.remove();
      const read = (root) => {
        const days = [...root.querySelectorAll(".tmd>span.today")], lines = [...root.querySelectorAll(".tmnow")];
        const day = days[0] ?? null, line = lines[0] ?? null;
        const bars = [...root.querySelectorAll(".tmb")].map((el) => {
          const r = el.getBoundingClientRect(), lane = el.closest(".tmn").getBoundingClientRect();
          return [Math.round(r.left - lane.left), Math.round(r.width)];
        });
        return {
          accent,
          dayCount: days.length,
          dayText: day ? `${day.querySelector("b")?.textContent}${day.querySelector("i")?.textContent}` : null,
          dayCurrent: day?.getAttribute("aria-current") ?? null,
          dayOff: day?.classList.contains("off") ?? false,
          dayColor: day ? getComputedStyle(day).color : null,
          dayWeekdayColor: day ? getComputedStyle(day.querySelector("i")).color : null,
          dayBgImage: day ? getComputedStyle(day).backgroundImage : null,
          lineCount: lines.length,
          lineOffsets: [...new Set(lines.map((el) => el.style.getPropertyValue("--o").trim()))],
          lineHidden: lines.every((el) => el.getAttribute("aria-hidden") === "true"),
          linePointer: line ? getComputedStyle(line).pointerEvents : null,
          lineBg: line ? getComputedStyle(line).backgroundColor : null,
          lineWidth: line ? Math.round(line.getBoundingClientRect().width) : null,
          bars,
        };
      };
      return { html: read(hRoot), react: read(rRoot) };
    },
    [screen, accentHex],
  );

test("timeline today line resolves Timeline.today, else locale.today, else device day, omits out-of-range, and keeps bars fixed in HTML and React", async () => {
  const base = fixture("blocks/timeline.json");
  const accentHex = JSON.parse(readFileSync(fileURLToPath(at("../../themes/clean/theme.json")), "utf8")).colours.light["--l"];
  const page = await openTodayPage("2026-12-09T12:00:00Z");
  const own = await probeToday(page, makeTodayScreen(base, { tl: "2026-12-08", loc: "2026-12-03" }), accentHex);
  const none = await probeToday(page, makeTodayScreen(base, { tl: "2026-11-30", loc: "2026-12-08" }), accentHex);
  for (const side of ["html", "react"]) {
    const s = own[side];
    deepStrictEqual([s.dayCount, s.dayText, s.dayCurrent, s.dayOff], [1, "8T", "date", false], side);
    deepStrictEqual([s.dayColor, s.dayWeekdayColor, s.lineBg], [s.accent, s.accent, s.accent], side);
    deepStrictEqual([s.lineCount, s.lineOffsets, s.lineHidden, s.linePointer, s.lineWidth], [base.tracks.length, ["7"], true, "none", 2], side);
    deepStrictEqual(s.bars, none[side].bars, `${side} bars unshifted`);
  }
  const fromLocaleOff = await probeToday(page, makeTodayScreen(base, { tl: null, loc: "2026-12-05" }), accentHex);
  for (const side of ["html", "react"]) {
    const s = fromLocaleOff[side];
    deepStrictEqual([s.dayCount, s.dayText, s.dayOff, s.lineCount, s.lineOffsets], [1, "5S", true, base.tracks.length, ["4"]], side);
    deepStrictEqual([s.dayColor, s.dayWeekdayColor], [s.accent, s.accent], side);
    ok(s.dayBgImage.includes("repeating-linear-gradient"), `${side} keeps off hatch`);
  }
  const fromDevice = await probeToday(page, makeTodayScreen(base, { tl: null }), accentHex);
  for (const side of ["html", "react"]) {
    deepStrictEqual([fromDevice[side].dayCount, fromDevice[side].dayText, fromDevice[side].lineCount, fromDevice[side].lineOffsets], [1, "9W", base.tracks.length, ["8"]], side);
  }
  for (const opts of [{ tl: "2026-11-30", loc: "2026-12-08" }, { tl: "2027-01-01" }, { tl: null, loc: "2026-11-01" }]) {
    const out = await probeToday(page, makeTodayScreen(base, opts), accentHex);
    for (const side of ["html", "react"]) deepStrictEqual([out[side].dayCount, out[side].lineCount], [0, 0], `${side} ${JSON.stringify(opts)}`);
  }
  await page.clock.setFixedTime(new Date("2026-01-01T09:00:00Z"));
  const deviceOut = await probeToday(page, makeTodayScreen(base, { tl: null }), accentHex);
  for (const side of ["html", "react"]) deepStrictEqual([deviceOut[side].dayCount, deviceOut[side].lineCount], [0, 0], side);
  await page.close();
});

test("timeline today line stays aligned across zoom steps and takes no gesture when dragging a bar across it in HTML and React", async () => {
  const base = fixture("blocks/timeline.json");
  const accentHex = JSON.parse(readFileSync(fileURLToPath(at("../../themes/clean/theme.json")), "utf8")).colours.light["--l"];
  const page = await openTodayPage("2026-12-09T12:00:00Z");
  await probeToday(page, makeTodayScreen(base, { tl: "2026-12-08" }), accentHex);
  for (const root of ["#html", "#react"]) {
    const buttons = page.locator(`${root} .tmz>button`);
    for (const step of [0, 0, 1, 2]) {
      await buttons.nth(step).click();
      const aligned = await page.evaluate((sel) => {
        const host = document.querySelector(sel), lane = host.querySelector(".tmn");
        const dayW = lane.getBoundingClientRect().width / 31, lines = [...host.querySelectorAll(".tmnow")];
        return { count: lines.length, maxDrift: Math.max(...lines.map((el) => Math.abs(el.getBoundingClientRect().left - lane.getBoundingClientRect().left - 7 * dayW))) };
      }, root);
      deepStrictEqual(aligned.count, base.tracks.length, `${root} zoom step ${step}`);
      ok(aligned.maxDrift <= 1.5, `${root} zoom step ${step} drift ${aligned.maxDrift}`);
    }
  }
  await page.close();
  for (const adapter of ["html", "react"]) {
    const res = await shot({
      screen: base,
      name: "timeline",
      size: "1440x900",
      adapter,
      browser,
      steps: [{ gesture: { id: "plan", grab: { bar: "b12", part: "body" }, via: "pointer", reach: [[20, 0], [80, 0]] } }],
    });
    deepStrictEqual(res.report.sent.length, 1, `${adapter} drag across today sends one action`);
    deepStrictEqual([res.report.sent[0].action, res.report.sent[0].values.bar.id], ["schedule", "b12"], adapter);
  }
});

test("SSR adopt() forwards screen locale.today when hydrating a foldable timeline", async () => {
  const fold = fixture("blocks/timeline-fold.json");
  const html = readFileSync(fileURLToPath(at("../../fixtures/html/timeline-fold.html")), "utf8");
  const screen = { type: "screen", id: "fold-loc", title: "Fold", locale: { today: "2026-12-08" }, blocks: [fold] };
  const page = await browser.newPage({ viewport: { width: 1200, height: 800 } });
  await page.clock.install({ time: new Date("2026-01-01T09:00:00Z") });
  const js = readFileSync(at("../dist/blocks.js"), "utf8");
  await page.route("**/*", (r) => {
    const u = r.request().url();
    if (u.endsWith("/blocks.js")) return r.fulfill({ body: js, contentType: "text/javascript" });
    return r.fulfill({
      body: `<!doctype html><body><main><div class="b b-screen" data-block="screen" data-id="fold-loc">${html}</div></main><script id=blocks-screen type=application/json>${JSON.stringify(screen)}</script><script type=module src=/blocks.js></script></body>`,
      contentType: "text/html",
    });
  });
  await page.goto(BASE, { waitUntil: "networkidle" });
  const got = await page.evaluate(() => ({
    day: document.querySelector(".tmd>span.today[aria-current=date]>b")?.textContent ?? null,
    offsets: [...new Set([...document.querySelectorAll(".tmnow")].map((e) => e.style.getPropertyValue("--o").trim()))],
    lines: document.querySelectorAll(".tmnow").length,
    tracks: document.querySelectorAll(".tmr").length,
  }));
  deepStrictEqual(got, { day: "8", offsets: ["7"], lines: got.tracks, tracks: got.tracks });
  ok(got.tracks > 0);
  await page.close();
});

const planner = {
  type: "timeline",
  id: "planner",
  title: "Planner",
  from: "2026-12-01",
  to: "2026-12-21",
  off: ["2026-12-05", "2026-12-06", "2026-12-12", "2026-12-13"],
  tracks: [
    {
      id: "t1",
      title: "041 Tower overhaul · SCG",
      subtitle: "1 – 18 Dec · 14d · Co Kanya S.",
      flags: [
        { text: "Report due", tone: "warn", glyph: "!" },
        { text: "2 double-booked", tone: "bad", glyph: "×" },
      ],
      actions: [
        { id: "open", label: "Open", action: "open" },
        { id: "more", label: "More", menu: [{ id: "drop", label: "Delete", action: "drop" }] },
      ],
      bars: [
        { id: "a", start: "2026-12-01", end: "2026-12-01", label: "0" },
        { id: "b", start: "2026-12-03", end: "2026-12-04", label: "Fill pack · arrived" },
        { id: "c", start: "2026-12-05", end: "2026-12-05", label: "Fill pack · arrived" },
        { id: "d", start: "2026-12-08", end: "2026-12-10", label: "044 General inspection" },
      ],
    },
    {
      id: "t2",
      title: "สำนักงานใหญ่กรุงเทพมหานคร",
      subtitle: "18 ต.ค. – 30 พ.ย. 2569",
      flags: [{ text: "รอดำเนินการอนุมัติ", tone: "warn" }],
      actions: [{ id: "open", label: "Open", action: "open" }],
      bars: [
        { id: "e", start: "2026-12-11", end: "2026-12-11", label: "Fill pack · arrived" },
        { id: "g", start: "2026-12-14", end: "2026-12-17", label: "Pour" },
        { id: "f", start: "2026-12-20", end: "2026-12-21", label: "Fill pack · arrived" },
      ],
    },
  ],
};

test("the timeline fixtures and a planner with long titles, two flags, actions and one-day bars draw no truncated, clipped or low-contrast text at 390 and 1440 in light and dark, HTML and React", async () => {
  const blocks = [...["timeline", "timeline-aside", "timeline-fold", "timeline-series"].map((n) => fixture(`blocks/${n}.json`)), planner];
  const rules = new Set(["render/truncated", "render/clipped-text", "render/contrast"]);
  for (const b of blocks)
    for (const size of ["390x844", "1440x900"])
      for (const scheme of ["light", "dark"])
        for (const adapter of ["html", "react"]) {
          const r = await shot({ screen: { type: "screen", id: "s", title: "S", blocks: [b] }, size, scheme, adapter, probes: true, browser });
          deepStrictEqual(
            r.seen.filter((s) => rules.has(s.rule)).map((s) => `${s.rule} ${s.at}: ${s.detail}`),
            [],
            `${b.id} ${size} ${scheme} ${adapter}`,
          );
        }
});

async function plannerBoxes(width, adapter) {
  const page = await browser.newPage({ viewport: { width, height: 900 } });
  await page.route("**/*", (r) => {
    const p = r.request().url().slice(BASE.length);
    if (p === "") return r.fulfill({ body: "<!doctype html><meta charset=utf-8><link rel=stylesheet href=blocks.css><body><main id=root></main>", contentType: "text/html" });
    if (p === "blocks.js" || p === "blocks.css") return r.fulfill({ body: readFileSync(at(`../dist/${p}`)), contentType: p.endsWith(".css") ? "text/css" : "text/javascript" });
    return r.fulfill({ status: 404 });
  });
  await page.goto(BASE);
  await page.addScriptTag({ content: reactJs() });
  const out = await page.evaluate(
    async ([block, adapter]) => {
      const B = await import(new URL("blocks.js", location.href).href);
      const root = document.getElementById("root");
      if (adapter === "react") window.R.boot(root, block, { sent: () => true, dropped: () => {} });
      else root.append(B.render(block, { screen: "s", act: async () => true, tap: () => {}, open: new Set(), theme: B.plain, store: { get: () => null, put: () => {} }, held: new Map() }));
      await document.fonts.ready;
      await new Promise((t) => requestAnimationFrame(() => requestAnimationFrame(t)));
      const box = (e) => e.getBoundingClientRect();
      const texts = [...document.querySelectorAll(".tml>b,.tml>span")].map((e) => ({ text: e.textContent, lines: (() => {
        const r = document.createRange();
        r.selectNodeContents(e);
        return new Set([...r.getClientRects()].map((q) => Math.round(q.top))).size;
      })(), cut: e.scrollWidth > e.clientWidth + 1 }));
      const metas = [...document.querySelectorAll(".tmmt")].map((m) => {
        const lab = box(m.closest(".tml"));
        const badges = [...m.querySelectorAll(".tmfl>*")].map(box);
        return {
          stacked: box(m.querySelector(".tmfl")).bottom <= box(m.querySelector(".tmact")).top,
          scrolls: m.scrollWidth > m.clientWidth + 1,
          badgesInside: badges.every((r) => r.left >= lab.left && r.right <= lab.right),
          actionsShown: getComputedStyle(m.querySelector(".tmact")).opacity === "1",
        };
      });
      const bars = [...document.querySelectorAll(".tmb")].map((w) => {
        const t = w.querySelector(".tmbx"), body = w.querySelector(".tmbb"), b = box(w), lane = w.closest(".tmn");
        const next = Math.min(box(lane).right, ...[...lane.querySelectorAll(".tmb")].map(box).filter((o) => o.top === b.top && o.left >= b.right).map((o) => o.left));
        const l = box(t);
        const where = [
          ["off", t.hidden],
          ["in", l.right <= b.right],
          ["after", l.left >= b.right && l.right <= next],
        ].find(([, hit]) => hit)?.[0] ?? "over";
        return { label: t.textContent, where, title: body.getAttribute("title"), name: body.getAttribute("aria-label") };
      });
      return { texts, metas, bars };
    },
    [planner, adapter],
  );
  await page.close();
  return out;
}

test("at 390 a planner's titles wrap to two lines, flags sit above a line of actions, and a bar label is in its bar, after it or left off with a tooltip, in HTML and React", async () => {
  for (const adapter of ["html", "react"]) {
    const phone = await plannerBoxes(390, adapter);
    for (const t of phone.texts) ok(t.lines >= 1 && t.lines <= 2 && !t.cut, `${adapter} ${JSON.stringify(t)}`);
    ok(phone.texts.some((t) => t.lines === 2), `${adapter} a long title wraps: ${JSON.stringify(phone.texts)}`);
    for (const m of phone.metas) deepStrictEqual(m, { stacked: true, scrolls: false, badgesInside: true, actionsShown: true }, adapter);
    for (const width of [390, 1440]) {
      const { bars } = width === 390 ? phone : await plannerBoxes(width, adapter);
      for (const b of bars) {
        ok(b.where !== "over", `${adapter} ${width} ${JSON.stringify(b)}`);
        deepStrictEqual(b.title, b.where === "off" ? b.label : null, `${adapter} ${width} ${JSON.stringify(b)}`);
        ok(b.name.startsWith(b.label), `${adapter} ${width} ${JSON.stringify(b)}`);
      }
      for (const where of ["in", "after", "off"]) ok(bars.some((b) => b.where === where), `${adapter} ${width} has a label ${where}: ${JSON.stringify(bars)}`);
    }
  }
});
