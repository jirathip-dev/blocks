import { deepStrictEqual, ok, strictEqual } from "node:assert/strict";
import { test } from "node:test";
import { webkit } from "playwright";
import { shot } from "../../shot/shot.ts";
import { fixture, paired } from "./pair.ts";

const screen = fixture("card-divider");

const buttonsScreen = {
  type: "screen",
  id: "jobs",
  blocks: [
    {
      type: "card",
      id: "job",
      title: "Current job",
      buttons_at: "header",
      buttons: [{ type: "button", id: "chg", label: "Change", action: "job.change" }],
      blocks: [{ type: "row", id: "job-site", title: "Site", value: "North" }],
    },
    {
      type: "card",
      id: "foot",
      title: "Footer job",
      buttons: [{ type: "button", id: "save", label: "Save", action: "job.save" }],
      blocks: [{ type: "row", id: "foot-site", title: "Site", value: "South" }],
    },
  ],
};

const readButtonsAt = (p, root) =>
  p.evaluate((root) => {
    const box = (e) => {
      const r = e.getBoundingClientRect();
      return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height };
    };
    const job = document.querySelector(`${root} .card[data-id="job"]`);
    const foot = document.querySelector(`${root} .card[data-id="foot"]`);
    return {
      inHead: job.querySelector(".ch").contains(job.querySelector(".b-card__actions")),
      title: box(job.querySelector(".b-card__title")),
      btn: box(job.querySelector(".b-card__actions button")),
      row: box(job.querySelector('[data-id="job-site"]')),
      footBtn: box(foot.querySelector(".b-card__actions button")),
      footRow: box(foot.querySelector('[data-id="foot-site"]')),
    };
  }, root);

const assertButtonsAt = (seen, root, width) => {
  strictEqual(seen.inHead, true, `${root} @${width}`);
  ok(seen.btn.bottom <= seen.row.top + 1, `${root} @${width}: header button above row`);
  ok(seen.footBtn.top >= seen.footRow.bottom - 1, `${root} @${width}: footer button below row`);
  if (width === 1440) {
    ok(seen.btn.left >= seen.title.right, `${root} @1440: beside title`);
    ok(Math.abs(seen.btn.top + seen.btn.height / 2 - (seen.title.top + seen.title.height / 2)) < 8, `${root} @1440: same row as title`);
  } else {
    ok(seen.btn.top >= seen.title.bottom - 1, `${root} @390: wraps under title`);
    ok(seen.btn.width >= 44 && seen.btn.height >= 44, `${root} @390: tap target ${seen.btn.width}x${seen.btn.height}`);
  }
};

test("a card with divider draws one theme-border line its inner width between header and blocks; none without it or without blocks, in HTML and React", async () => {
  const browser = await webkit.launch();
  try {
    const p = await paired(browser);
    await p.evaluate((s) => {
      const ctx = { screen: s.id, act: async () => true, tap: () => {}, open: new Set(), theme: window.H.plain, store: { get: () => null, put: () => {} }, held: new Map() };
      document.getElementById("html").replaceChildren(window.H.render(s, ctx));
      window.R.boot(document.getElementById("react"), s, { sent: () => true, dropped: () => {} });
    }, screen);
    await p.waitForFunction(() => document.querySelector('#react [data-id="bare"]'));
    for (const root of ["#html", "#react"]) {
      const seen = await p.evaluate((root) => {
        const card = (id) => document.querySelector(`${root} .card[data-id="${id}"]`);
        const lined = card("lined");
        const rule = lined.querySelector(":scope > hr.b-card__divider");
        const kids = [...lined.children];
        const c = getComputedStyle(lined);
        const r = rule.getBoundingClientRect();
        const box = lined.getBoundingClientRect();
        const probe = document.createElement("i");
        probe.style.color = "var(--line)";
        lined.append(probe);
        const line = getComputedStyle(probe).color;
        probe.remove();
        return {
          at: kids.indexOf(rule),
          sub: kids.findIndex((k) => k.classList.contains("b-card__subtitle")),
          first: kids.findIndex((k) => k.getAttribute("data-id") === "lined-to"),
          width: r.width,
          inner: box.width - parseFloat(c.paddingLeft) - parseFloat(c.paddingRight) - parseFloat(c.borderLeftWidth) - parseFloat(c.borderRightWidth),
          top: getComputedStyle(rule).borderTopWidth,
          colour: getComputedStyle(rule).borderTopColor,
          line,
          plain: card("plain").querySelectorAll("hr").length,
          bare: card("bare").querySelectorAll("hr").length,
        };
      }, root);
      ok(seen.sub >= 0 && seen.at === seen.sub + 1 && seen.first === seen.at + 1, `${root}: the line sits between the header and the blocks: ${JSON.stringify(seen)}`);
      ok(seen.inner > 0 && Math.abs(seen.width - seen.inner) < 0.5, `${root}: the line runs the card's inner width: ${seen.width} vs ${seen.inner}`);
      strictEqual(seen.top, "1px", root);
      strictEqual(seen.colour, seen.line, `${root}: the line is the theme's border colour`);
      deepStrictEqual([seen.plain, seen.bare], [0, 0], `${root}: no line without divider or without blocks`);
    }
  } finally {
    await browser.close();
  }
});

test("card buttons_at header places buttons beside title at 1440 and wraps under it at 390 with 44 px targets in HTML and React", async () => {
  const browser = await webkit.launch();
  try {
    const p = await paired(browser);
    await p.evaluate((s) => {
      const ctx = { screen: s.id, act: async () => true, tap: () => {}, open: new Set(), theme: window.H.plain, store: { get: () => null, put: () => {} }, held: new Map() };
      document.getElementById("html").replaceChildren(window.H.render(s, ctx));
      window.R.boot(document.getElementById("react"), s, { sent: () => true, dropped: () => {} });
    }, buttonsScreen);
    await p.waitForFunction(() => document.querySelector('#react [data-id="foot"]'));
    for (const width of [1440, 390]) {
      await p.setViewportSize({ width, height: 900 });
      for (const root of ["#html", "#react"]) assertButtonsAt(await readButtonsAt(p, root), root, width);
    }
  } finally {
    await browser.close();
  }
});

test("card buttons_at header passes blocks-shot tree and probe checks in HTML and React", async () => {
  for (const adapter of ["html", "react"]) {
    const r = await shot({ screen: buttonsScreen, steps: [], name: "card", size: "390x844", probes: true, check: true, adapter });
    deepStrictEqual(r.faults, [], `${adapter}: ${JSON.stringify(r.seen)}`);
    const job = r.trees.card.children[0];
    const foot = r.trees.card.children[1];
    deepStrictEqual(job.children.map((c) => c.id), ["chg", "job-site"], `${adapter}: header buttons before blocks`);
    deepStrictEqual(foot.children.map((c) => c.id), ["foot-site", "save"], `${adapter}: footer buttons after blocks`);
  }
});
