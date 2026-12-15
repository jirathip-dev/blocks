import { deepStrictEqual, ok } from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { webkit } from "playwright";
import { reactJs, shot } from "../shot/shot.ts";

const BASE = "http://blocks.test/";
const at = (p) => new URL(p, import.meta.url);
const fixture = (p) => JSON.parse(readFileSync(fileURLToPath(at(`../../fixtures/${p}`)), "utf8"));
let browser;
before(async () => (browser = await webkit.launch()));
after(() => browser.close());

async function openFoldPage(width, block) {
  const page = await browser.newPage({ viewport: { width, height: 900 } });
  await page.route("**/*", (r) => {
    const p = r.request().url().slice(BASE.length);
    if (p === "") return r.fulfill({ body: "<!doctype html><meta charset=utf-8><link rel=stylesheet href=blocks.css><body><main id=html></main><main id=react></main>", contentType: "text/html" });
    if (p === "blocks.js" || p === "core.js" || p === "blocks.css") return r.fulfill({ body: readFileSync(at(`../dist/${p}`)), contentType: p.endsWith(".css") ? "text/css" : "text/javascript" });
    return r.fulfill({ status: 404 });
  });
  await page.goto(BASE);
  await page.addScriptTag({ content: reactJs() });
  await page.evaluate(async (screen) => {
    const [B, C] = await Promise.all([import(new URL("blocks.js", location.href).href), import(new URL("core.js", location.href).href)]);
    const style = document.createElement("style");
    style.textContent = C.css(C.defaultPair.light);
    document.head.append(style);
    window.posts = [];
    window.sent = [];
    const ctx = { screen: "s", act: async (a) => (window.posts.push(a), true), tap: () => {}, open: new Set(), theme: B.plain, store: { get: () => null, put: () => {} } };
    const host = document.getElementById("html");
    const root = B.render(screen, ctx);
    host.append(root);
    B.behave(host, () => screen)();
    window.reactView = window.R.boot(document.getElementById("react"), screen, { sent: (a) => (window.sent.push(a), true), dropped: () => {} });
  }, block);
  await page.waitForSelector("#react .tmcbt");
  return page;
}

const foldScreen = () => ({
  type: "screen",
  id: "jobs",
  title: "Jobs",
  blocks: [
    { type: "stat", id: "open-stat", label: "Open", value: { get: "fold" } },
    { type: "button", id: "restore-j2", label: "Restore J2", tap: { set: [{ key: "fold", to: "j2" }] } },
    fixture("blocks/timeline-fold.json"),
  ],
});

const readTracks = (page, sel) =>
  page.evaluate(
    (s) => ({
      ids: [...document.querySelectorAll(`${s} .tmr`)].map((r) => r.dataset.track),
      expanded: [...document.querySelectorAll(`${s} .tmcbt`)].map((b) => b.getAttribute("aria-expanded")),
      grips: [...document.querySelectorAll(`${s} .tmr`)].map((r) => [r.dataset.track, r.querySelectorAll(".tmgs, .tmge").length]),
      stat: document.querySelector(`${s} [data-id="open-stat"] [data-get="fold"]`)?.textContent ?? "",
    }),
    sel,
  );

test("fold:one closes the open parent when another opens and reports/restores state in HTML and React", async () => {
  const page = await openFoldPage(1440, foldScreen());
  for (const sel of ["#html", "#react"]) {
    const init = await readTracks(page, sel);
    deepStrictEqual(init.ids, ["j1", "j2", "j2-act", "j2-crew", "j2-del", "j3"], `${sel} init`);
    deepStrictEqual(init.expanded, ["false", "true"], `${sel} init expanded`);
    deepStrictEqual(init.grips, [["j1", 0], ["j2", 0], ["j2-act", 4], ["j2-crew", 0], ["j2-del", 0], ["j3", 0]], `${sel} child stretch grips`);
    deepStrictEqual(init.stat, "j2", `${sel} init fold state`);

    await page.locator(`${sel} [data-track="j1"] .tmcbt`).click();
    const afterJ1 = await readTracks(page, sel);
    deepStrictEqual(afterJ1.ids, ["j1", "j1-act", "j1-crew", "j2", "j3"], `${sel} after j1 click`);
    deepStrictEqual(afterJ1.expanded, ["true", "false"], `${sel} after j1 expanded`);
    deepStrictEqual(afterJ1.stat, "j1", `${sel} fold state updated to j1`);

    await page.locator(`${sel} [data-id="restore-j2"]`).click();
    const restored = await readTracks(page, sel);
    deepStrictEqual(restored.ids, ["j1", "j2", "j2-act", "j2-crew", "j2-del", "j3"], `${sel} sets restores j2`);
    deepStrictEqual(restored.stat, "j2", `${sel} sets restores stat`);
  }
  await page.close();
});

test("fold:one supports ArrowLeft/ArrowRight on focused parent and Tab into track actions in HTML and React", async () => {
  const page = await openFoldPage(1440, foldScreen());
  for (const sel of ["#html", "#react"]) {
    await page.locator(`${sel} [data-track="j1"] .tmcbt`).click();
    await page.locator(`${sel} [data-track="j1"] .tmcbt`).focus();
    await page.keyboard.press("ArrowLeft");
    const closed = await readTracks(page, sel);
    deepStrictEqual(closed.ids, ["j1", "j2", "j3"], `${sel} ArrowLeft closes`);
    deepStrictEqual(closed.stat, "", `${sel} fold state cleared on close`);

    await page.keyboard.press("ArrowRight");
    const reopened = await readTracks(page, sel);
    deepStrictEqual(reopened.ids, ["j1", "j1-act", "j1-crew", "j2", "j3"], `${sel} ArrowRight opens`);
    deepStrictEqual(reopened.stat, "j1", `${sel} fold state restored on ArrowRight`);

    await page.keyboard.press(process.platform === "darwin" ? "Alt+Tab" : "Tab");
    const tabState = await page.evaluate((s) => {
      const row = document.querySelector(`${s} [data-track="j1"]`);
      const active = document.activeElement;
      return {
        inActions: Boolean(active && row.querySelector(".tmact")?.contains(active)),
        actOp: getComputedStyle(row.querySelector(".tmact")).opacity,
        flagOp: getComputedStyle(row.querySelector(".tmfl")).opacity,
      };
    }, sel);
    deepStrictEqual(tabState, { inActions: true, actOp: "1", flagOp: "0" }, `${sel} Tab focuses actions`);
  }
  await page.close();
});

test("fold:many allows multiple parents open at once in HTML and React", async () => {
  const many = { ...fixture("blocks/timeline-fold.json"), fold: "many" };
  const page = await openFoldPage(1200, many);
  for (const sel of ["#html", "#react"]) {
    await page.locator(`${sel} [data-track="j1"] .tmcbt`).click();
    const ids = await page.evaluate((s) => [...document.querySelectorAll(`${s} .tmr`)].map((r) => r.dataset.track), sel);
    deepStrictEqual(ids, ["j1", "j1-act", "j1-crew", "j2", "j2-act", "j2-crew", "j2-del", "j3"], `${sel} fold:many`);
  }
  await page.close();
});

const nestedFoldScreen = () => ({
  type: "screen",
  id: "nested",
  title: "Nested",
  blocks: [
    { type: "stat", id: "open-stat", label: "Open", value: { get: "fold" } },
    {
      type: "timeline",
      id: "fold",
      title: "Jobs",
      from: "2026-12-01",
      to: "2026-12-10",
      fold: "one",
      tracks: [
        { id: "p1", title: "Parent 1", fold: { open: true }, bars: [], children: [{ id: "c1", title: "Child 1", bars: [], children: [{ id: "g1", title: "Grandchild 1", bars: [] }] }] },
        { id: "p2", title: "Parent 2", bars: [], children: [{ id: "c2", title: "Child 2", bars: [] }] },
      ],
    },
  ],
});

test("fold:one keeps ancestor open when toggling a nested child parent in HTML and React", async () => {
  const page = await openFoldPage(1200, nestedFoldScreen());
  for (const sel of ["#html", "#react"]) {
    await page.locator(`${sel} [data-track="c1"] .tmcbt`).click();
    const afterNested = await readTracks(page, sel);
    deepStrictEqual({ ids: afterNested.ids, stat: afterNested.stat }, { ids: ["p1", "c1", "g1", "p2"], stat: "p1" }, `${sel} nested open keeps p1`);

    await page.locator(`${sel} [data-track="p2"] .tmcbt`).click();
    const afterP2 = await readTracks(page, sel);
    deepStrictEqual({ ids: afterP2.ids, stat: afterP2.stat }, { ids: ["p1", "p2", "c2"], stat: "p2" }, `${sel} p2 closes p1`);
  }
  await page.close();
});

test("track actions swap with flags on hover at 1440 and send actions in HTML and React", async () => {
  const desktop = await openFoldPage(1440, fixture("blocks/timeline-fold.json"));
  for (const sel of ["#html", "#react"]) {
    const beforeHover = await desktop.evaluate((s) => {
      const row = document.querySelector(`${s} [data-track="j2"]`);
      return { flag: getComputedStyle(row.querySelector(".tmfl")).opacity, act: getComputedStyle(row.querySelector(".tmact")).opacity };
    }, sel);
    deepStrictEqual(beforeHover, { flag: "1", act: "0" }, `${sel} 1440 unhovered`);

    await desktop.locator(`${sel} [data-track="j2"]`).hover();
    const hovered = await desktop.evaluate((s) => {
      const row = document.querySelector(`${s} [data-track="j2"]`);
      const svgs = [...row.querySelectorAll(".tmact > .ia > svg.b-ic")].map((el) => {
        const r = el.getBoundingClientRect();
        return { w: Math.round(r.width), h: Math.round(r.height) };
      });
      return { flag: getComputedStyle(row.querySelector(".tmfl")).opacity, act: getComputedStyle(row.querySelector(".tmact")).opacity, svgs };
    }, sel);
    deepStrictEqual({ flag: hovered.flag, act: hovered.act }, { flag: "0", act: "1" }, `${sel} 1440 hovered`);
    deepStrictEqual(hovered.svgs.length, 4, `${sel} 1440 has 4 icon SVGs`);
    for (const ic of hovered.svgs) ok(ic.w >= 12 && ic.h >= 12, `${sel} 1440 icon SVG has visible bounds: ${JSON.stringify(ic)}`);

    await desktop.locator(`${sel} [data-track="j2"] .tmact [data-action="assign"]`).click();
    await desktop.locator(`${sel} [data-track="j2"] .tmact .mnb`).click();
    await desktop.locator(`${sel} [data-track="j2"] .tmact [data-action="move-job"]`).click();
  }
  await desktop.waitForFunction(() => window.sent.length === 2);
  const [posts, sent] = await desktop.evaluate(() => [window.posts.map(({ action, block, values }) => ({ action, block, values })), window.sent]);
  const want = [
    { action: "assign", block: "fold", values: { row: "j2" } },
    { action: "move-job", block: "fold", values: { row: "j2" } },
  ];
  deepStrictEqual(posts, want);
  deepStrictEqual(sent, want.map((a) => ({ screen: "fold", ...a })));
  await desktop.close();
});

test("track actions always show at 390 with 44px touch targets and visible icon SVGs in HTML and React", async () => {
  const phone = await openFoldPage(390, fixture("blocks/timeline-fold.json"));
  for (const sel of ["#html", "#react"]) {
    const mobile = await phone.evaluate((s) => {
      const row = document.querySelector(`${s} [data-track="j2"]`);
      const box = (el) => {
        const r = el.getBoundingClientRect();
        return { w: Math.round(r.width), h: Math.round(r.height) };
      };
      return {
        actOp: getComputedStyle(row.querySelector(".tmact")).opacity,
        btns: [...row.querySelectorAll(".tmcbt, .tmact > button")].map(box),
        svgs: [...row.querySelectorAll(".tmact > .ia > svg.b-ic")].map(box),
      };
    }, sel);
    deepStrictEqual(mobile.actOp, "1", `${sel} 390 always visible`);
    ok(mobile.btns.length >= 6, `${sel} 390 has caret and action buttons`);
    for (const b of mobile.btns) ok(b.w >= 44 && b.h >= 44, `${sel} 390 target >= 44px: ${JSON.stringify(b)}`);
    deepStrictEqual(mobile.svgs.length, 4, `${sel} 390 has 4 icon SVGs`);
    for (const ic of mobile.svgs) ok(ic.w >= 12 && ic.h >= 12, `${sel} 390 icon SVG has visible bounds: ${JSON.stringify(ic)}`);
  }
  await phone.close();
});

const sixActions = () => {
  const block = fixture("blocks/timeline-fold.json");
  const j2 = block.tracks.find((t) => t.id === "j2");
  const more = j2.actions.pop();
  j2.actions.push({ label: "Call", icon: "phone", action: "call", values: { row: "j2" } }, { label: "Files", icon: "folder", action: "files", values: { row: "j2" } }, more);
  return block;
};

const trackHeights = (page, sel) =>
  page.evaluate((s) => {
    const row = document.querySelector(`${s} [data-track="j2"]`);
    const lab = row.querySelector(".tml");
    const meta = row.querySelector(".tmmt");
    const cs = getComputedStyle(lab);
    const line = Math.max(...[...row.querySelectorAll(".tmact > *")].map((b) => b.getBoundingClientRect().height));
    const room = row.querySelector(".tmtop").getBoundingClientRect().height + parseFloat(getComputedStyle(meta).marginTop) + line + parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom) + 1;
    return {
      tops: new Set([...row.querySelectorAll(".tmact > *, .tmfl")].filter((b) => getComputedStyle(b).opacity === "1" && b.getBoundingClientRect().height > 0).map((b) => Math.round(b.getBoundingClientRect().top + b.getBoundingClientRect().height / 2))).size,
      row: row.getBoundingClientRect().height,
      room,
    };
  }, sel);

test("six track actions and the menu stay on one line and hidden actions add no height at 1440 in HTML and React", async () => {
  const page = await openFoldPage(1440, sixActions());
  for (const sel of ["#html", "#react"]) {
    const rest = await trackHeights(page, sel);
    ok(rest.row <= rest.room, `${sel} 1440 unhovered row fits title, subtitle and one line: ${JSON.stringify(rest)}`);
    await page.locator(`${sel} [data-track="j2"] .tmtxt`).hover();
    const hovered = await trackHeights(page, sel);
    deepStrictEqual(hovered.tops, 1, `${sel} 1440 actions on one line: ${JSON.stringify(hovered)}`);
    deepStrictEqual(hovered.row, rest.row, `${sel} 1440 hover keeps the row height`);
  }
  await page.close();
});

test("five track actions sit below the flags at 390, shown and wrapping inside the title column with nothing scrolling sideways, in HTML and React", async () => {
  const page = await openFoldPage(390, fixture("blocks/timeline-fold.json"));
  for (const sel of ["#html", "#react"]) {
    const got = await page.evaluate((s) => {
      const row = document.querySelector(`${s} [data-track="j2"]`);
      const lab = row.querySelector(".tml").getBoundingClientRect();
      const meta = row.querySelector(".tmmt");
      const flags = row.querySelector(".tmfl").getBoundingClientRect();
      const acts = [...row.querySelectorAll(".tmact > *")].filter((b) => b.checkVisibility()).map((b) => ({ box: b.getBoundingClientRect(), shown: getComputedStyle(b.parentElement).opacity === "1" }));
      return {
        count: acts.length,
        below: acts.every((a) => a.box.top >= flags.bottom),
        inside: acts.every((a) => a.box.left >= lab.left && a.box.right <= lab.right),
        shown: acts.every((a) => a.shown),
        scrolls: meta.scrollWidth > meta.clientWidth + 1,
      };
    }, sel);
    deepStrictEqual(got, { count: 5, below: true, inside: true, shown: true, scrolls: false }, `${sel} 390`);
  }
  await page.close();
});

test("two unnamed timelines with matching track ids get distinct track menu popover ids in HTML and React", async () => {
  const tl = (title, action) => ({
    type: "timeline",
    title,
    from: "2026-12-01",
    to: "2026-12-05",
    tracks: [
      {
        id: "j1",
        title: `${title} Row`,
        bars: [],
        children: [{ id: "j1-c", title: "Child", bars: [] }],
        actions: [{ label: "More", menu: [{ label: action, action }] }],
      },
    ],
  });
  const screen = { type: "screen", id: "dual", title: "Dual", blocks: [tl("First", "act-1"), tl("Second", "act-2")] };
  const page = await openFoldPage(1200, screen);
  for (const sel of ["#html", "#react"]) {
    const targets = await page.evaluate((s) => [...document.querySelectorAll(`${s} .tmact .mnb`)].map((b) => b.getAttribute("popovertarget")), sel);
    deepStrictEqual(targets.length, 2, `${sel} two menus`);
    ok(targets[0] && targets[1] && targets[0] !== targets[1], `${sel} distinct popovertarget ids: ${JSON.stringify(targets)}`);
  }
  await page.close();
});

const syncActionsScreen = () => ({
  type: "screen",
  id: "sync-acts",
  title: "Sync",
  state: { allow: false },
  blocks: [
    { type: "button", id: "unlock", label: "Unlock", tap: { set: [{ key: "allow", to: true }] } },
    {
      type: "timeline",
      id: "many",
      title: "Many",
      from: "2026-12-01",
      to: "2026-12-10",
      fold: "many",
      tracks: [
        {
          id: "p1",
          title: "Parent",
          bars: [],
          children: [
            {
              id: "c1",
              title: "Child",
              bars: [],
              actions: [{ label: "Go", icon: "user", action: "child-go", enabled: { get: "allow" } }],
              children: [{ id: "g1", title: "Grandchild", bars: [], actions: [{ label: "Deep", icon: "gear", action: "deep-go", enabled: { get: "allow" } }] }],
            },
          ],
        },
      ],
    },
  ],
});

test("revealing child track actions syncs enabled expressions in fold:many and nested parents in HTML and React", async () => {
  const page = await openFoldPage(1200, syncActionsScreen());
  for (const sel of ["#html", "#react"]) {
    await page.locator(`${sel} [data-track="p1"] .tmcbt`).click();
    const childDisabled = await page.evaluate((s) => document.querySelector(`${s} [data-track="c1"] button[data-action="child-go"]`)?.disabled, sel);
    deepStrictEqual(childDisabled, true, `${sel} child action disabled on fold:many expand`);

    await page.locator(`${sel} [data-track="c1"] .tmcbt`).click();
    const deepDisabled = await page.evaluate((s) => document.querySelector(`${s} [data-track="g1"] button[data-action="deep-go"]`)?.disabled, sel);
    deepStrictEqual(deepDisabled, true, `${sel} nested child action disabled on expand`);

    await page.locator(`${sel} [data-id="unlock"]`).click();
    const unlocked = await page.evaluate(
      (s) => [
        document.querySelector(`${s} [data-track="c1"] button[data-action="child-go"]`)?.disabled,
        document.querySelector(`${s} [data-track="g1"] button[data-action="deep-go"]`)?.disabled,
      ],
      sel,
    );
    deepStrictEqual(unlocked, [false, false], `${sel} child actions enable after state update`);
  }
  await page.close();
});

async function serveAdopted(screenJson, markup) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const warnings = [];
  const actions = [];
  page.on("console", (m) => warnings.push(m.text()));
  const bundle = readFileSync(at("../dist/blocks.js"), "utf8");
  const doc = `<!doctype html><body><main>${markup}</main><script id=blocks-screen type=application/json data-action=/act>${screenJson}</script><script type=module src=/blocks.js></script></body>`;
  await page.route("**/*", (req) => {
    const path = new URL(req.request().url()).pathname;
    if (path === "/blocks.js") return req.fulfill({ body: bundle, contentType: "text/javascript" });
    if (path === "/act") return (actions.push(JSON.parse(req.request().postData() ?? "{}")), req.fulfill({ body: '{"ops":[]}', contentType: "application/json" }));
    return req.fulfill({ body: doc, contentType: "text/html" });
  });
  await page.goto(BASE, { waitUntil: "networkidle" });
  return { page, warnings, actions };
}

test("SSR adopt() hydrates named and unnamed folding timelines without warnings", async () => {
  const named = await serveAdopted(
    readFileSync(fileURLToPath(at("../../fixtures/blocks/timeline-fold.json")), "utf8"),
    readFileSync(fileURLToPath(at("../../fixtures/html/timeline-fold.html")), "utf8"),
  );
  deepStrictEqual(named.warnings, []);
  await named.page.locator('[data-track="j1"] .tmcbt').click();
  const ids = await named.page.evaluate(() => [...document.querySelectorAll(".tmr")].map((r) => r.dataset.track));
  deepStrictEqual(ids, ["j1", "j1-act", "j1-crew", "j2", "j3"]);
  await named.page.locator('[data-track="j1"]').hover();
  await Promise.all([
    named.page.waitForResponse((r) => r.url().endsWith("/act")),
    named.page.locator('[data-track="j1"] .tmact [data-action="assign"]').click(),
  ]);
  deepStrictEqual(named.actions.map((p) => [p.action, p.block, p.values]), [["assign", "fold", { row: "j1" }]]);
  await named.page.close();

  const unnamedModel = {
    type: "timeline",
    title: "Jobs",
    from: "2026-12-01",
    to: "2026-12-14",
    tracks: [{ id: "j1", title: "Tower A", bars: [{ id: "b1", start: "2026-12-01", end: "2026-12-05", label: "A" }], children: [{ id: "j1-a", title: "Activities", bars: [] }] }],
  };
  const unnamedHtml = '<div class="tm z1" data-block="timeline"><div class="tmh"><span class="tmt">Jobs</span></div><div class="tmw" style="--n:14"><div class="tmg"><div class="tmr" data-track="j1"><div class="tml"><div class="tmtop"><button class="tmcbt" type="button" aria-expanded="false" aria-label="Tower A" data-fold="j1"><span class="tmcar" aria-hidden="true">▸</span></button><div class="tmtxt"><b>Tower A</b></div></div></div><div class="tmn" style="--rows:1" role="list" aria-label="Tower A"></div></div></div></div></div>';
  const unnamed = await serveAdopted(JSON.stringify(unnamedModel), unnamedHtml);
  deepStrictEqual(unnamed.warnings, []);
  await unnamed.page.locator('[data-track="j1"] .tmcbt').click();
  const after = await unnamed.page.evaluate(() => ({
    tracks: [...document.querySelectorAll(".tmr")].map((r) => r.dataset.track),
    expanded: document.querySelector(".tmcbt")?.getAttribute("aria-expanded"),
  }));
  deepStrictEqual(after, { tracks: ["j1", "j1-a"], expanded: "true" });
  await unnamed.page.close();
});

test("timeline-fold passes shot checks and probes (default and hovered) at 390 and 1440 in HTML and React", async () => {
  const screen = fixture("blocks/timeline-fold.json");
  const expect = fixture("trees/timeline-fold.json");
  for (const size of ["390x844", "1440x900"]) {
    for (const adapter of ["html", "react"]) {
      const checked = await shot({ screen, expect, name: "timeline-fold", size, adapter, check: true, browser });
      deepStrictEqual(checked.faults, [], `default ${size} ${adapter}`);
      const keep = (s) => s.rule !== "render/contrast" && (size === "390x844" || s.rule !== "render/tap-target");
      const probed = await shot({ screen, expect, name: "timeline-fold", size, adapter, probes: true, browser });
      deepStrictEqual(probed.seen.filter(keep), [], `default probes ${size} ${adapter}`);

      const hovered = await shot({
        screen,
        expect,
        name: "timeline-fold-hover",
        size,
        adapter,
        probes: true,
        steps: [{ hover: { id: "fold", track: "j2" } }],
        browser,
      });
      deepStrictEqual(hovered.seen.filter(keep), [], `hover probes ${size} ${adapter}`);
    }
  }
});
