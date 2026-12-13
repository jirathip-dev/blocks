import { deepStrictEqual, notStrictEqual, strictEqual } from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { webkit } from "playwright";
import { css as lookCss } from "../../src/theme.ts";
import { paired } from "./pair.ts";

const looks = JSON.parse(readFileSync(new URL("../../../site/looks.json", import.meta.url), "utf8"));

const screen = {
  type: "screen",
  id: "craft",
  title: "Craft",
  blocks: [
    {
      type: "stat",
      id: "kpis",
      items: [
        { label: "Healthy", value: 12, unit: "nodes", tone: "ok", figure: { icon: "grid", state: "ok" } },
        { label: "Warn", value: 2, figure: { icon: "gear", tile: "warn" } },
        { label: "Bare", value: 3, figure: { icon: "send", tile: false } },
        { label: "Alert", value: 4, tone: "warn" },
        { label: "Owner", value: 1, figure: { avatar: "MI", icon: "grid" } },
      ],
    },
    {
      type: "section",
      id: "grp",
      header: "Services",
      frame: "inset",
      blocks: [
        { type: "card", id: "c1", title: "Primary" },
        {
          type: "list",
          id: "svcs",
          rows: [
            { type: "row", id: "r1", title: "Default", figure: { icon: "grid" } },
            { type: "row", id: "r2", title: "Accent", figure: { icon: "gear", tile: "accent" } },
            { type: "row", id: "r3", title: "Bare", figure: { icon: "list", tile: false } },
            { type: "row", id: "r4", title: "Owner", figure: { avatar: "MI" } },
            { type: "row", id: "r5", title: "Unknown", figure: { icon: "unknown-icon" } },
          ],
        },
      ],
    },
    {
      type: "list",
      id: "empty-rich",
      rows: [],
      empty: {
        icon: "inbox",
        tone: "info",
        title: "All caught up",
        detail: "Nothing pending.",
        action: { label: "Add monitor", action: "add", style: "primary" },
      },
    },
    {
      type: "table",
      id: "tbl-rich",
      columns: [{ id: "k", label: "Key" }],
      rows: [],
      empty: {
        icon: "folder",
        tone: "ok",
        title: "No findings",
        action: { label: "Refresh", action: "refresh" },
      },
    },
  ],
};

let browser;
before(async () => (browser = await webkit.launch()));
after(() => browser.close());

async function mountCraft() {
  const p = await paired(browser);
  await p.evaluate((b) => {
    window.posts = [];
    window.sent = [];
    const ctx = { screen: "craft", act: async (a) => (window.posts.push(a), true), tap: () => {}, open: new Set(), theme: window.H.plain, store: { get: () => null, put: () => {} } };
    document.getElementById("html").replaceChildren(window.H.render(b, ctx));
    window.R.boot(document.getElementById("react"), b, { sent: (a) => (window.sent.push(a), true), dropped: () => {} });
  }, screen);
  await p.waitForSelector("#react .sec.inset");
  return p;
}

async function assertStats(p, root) {
  deepStrictEqual(
    await p.locator(`${root} [data-id=kpis] .st`).evaluateAll((xs) =>
      xs.map((x) => {
        const it = x.querySelector(".itile");
        const val = x.querySelector("b");
        const ir = it?.getBoundingClientRect();
        const vr = val?.getBoundingClientRect();
        return [
          x.classList.contains("has-fig"),
          it?.className ?? null,
          Boolean(x.querySelector(".it-svg")),
          ir && vr ? ir.bottom <= vr.top : null,
        ];
      }),
    ),
    [
      [true, "itile it-ok st-it", true, true],
      [true, "itile it-warn st-it", true, true],
      [true, "itile bare st-it", true, true],
      [false, null, false, null],
      [false, null, false, null],
    ],
    root,
  );
}

async function assertInsetAndRows(p, root) {
  strictEqual(await p.locator(`${root} section[data-id=grp].sec.inset`).count(), 1, root);
  const insetGap = await p.evaluate((r) => {
    const card = document.querySelector(`${r} section[data-id=grp] > .card`).getBoundingClientRect();
    const list = document.querySelector(`${r} section[data-id=grp] > .list`).getBoundingClientRect();
    return list.top - card.bottom;
  }, root);
  strictEqual(insetGap > 0, true, `${root} inset card-to-list gap=${insetGap}`);
  deepStrictEqual(
    await p.locator(`${root} [data-id=svcs] .row`).evaluateAll((xs) =>
      xs.map((x) => [
        x.querySelector(".itile")?.className ?? null,
        Boolean(x.querySelector(".it-svg")),
        x.querySelector(".it-gl")?.textContent ?? null,
        x.querySelector(".rfv")?.textContent ?? null,
      ]),
    ),
    [
      ["itile b-row__figure", true, null, null],
      ["itile it-accent b-row__figure", true, null, null],
      ["itile bare b-row__figure", true, null, null],
      [null, false, null, "MI"],
      ["itile b-row__figure", false, "•", null],
    ],
    root,
  );
}

test("icon tiles, inset section frame, and rich empty states render in parity between HTML and React and dispatch CTA actions", async () => {
  const p = await mountCraft();
  for (const root of ["#html", "#react"]) {
    await assertStats(p, root);
    await assertInsetAndRows(p, root);
    strictEqual(await p.locator(`${root} [data-id=empty-rich] .empty.empty-rich .itile.it-info.em-it .it-svg`).count(), 1, root);
    strictEqual(await p.locator(`${root} [data-id=tbl-rich] .tbh`).count(), 0, root);
    strictEqual(await p.locator(`${root} [data-id=tbl-rich] .empty.empty-rich .itile.it-ok.em-it .it-svg`).count(), 1, root);
    await p.click(`${root} [data-id=empty-rich] .empty-a button`);
    await p.click(`${root} [data-id=tbl-rich] .empty-a button`);
  }
  await p.waitForFunction(() => window.sent.length === 2);
  const [posts, sent] = await p.evaluate(() => [window.posts, window.sent]);
  deepStrictEqual(
    posts.map((a) => [a.block, a.action]),
    [
      ["empty-rich", "add"],
      ["tbl-rich", "refresh"],
    ],
  );
  deepStrictEqual(
    sent.map((a) => [a.screen, a.block, a.action]),
    [
      ["craft", "empty-rich", "add"],
      ["craft", "tbl-rich", "refresh"],
    ],
  );
  await p.close();
});

test("warn stat uses high-contrast amber token and Air inset/empty surfaces match spec", async () => {
  const p = await mountCraft();
  const warnColors = await p.evaluate(() => {
    const el = document.querySelector("#html [data-id=kpis] .st.warn b");
    const probe = document.createElement("span");
    probe.style.color = "var(--fk-a)";
    document.body.append(probe);
    const want = getComputedStyle(probe).color;
    probe.remove();
    return [getComputedStyle(el).color, want];
  });
  strictEqual(warnColors[0], warnColors[1]);

  await p.addStyleTag({ content: lookCss(looks.air.schemes.light, looks.air.style) });
  const air = await p.evaluate(() => {
    const sh = getComputedStyle(document.querySelector("#html section[data-id=grp].sec.inset>.sh"));
    const list = getComputedStyle(document.querySelector("#html section[data-id=grp].sec.inset>.list"));
    const card = getComputedStyle(document.querySelector("#html section[data-id=grp].sec.inset>.card"));
    const empty = getComputedStyle(document.querySelector("#html [data-id=empty-rich] .empty"));
    const bgProbe = document.createElement("span");
    bgProbe.style.backgroundColor = "var(--bg)";
    document.body.append(bgProbe);
    const bg = getComputedStyle(bgProbe).backgroundColor;
    bgProbe.remove();
    return { shPad: sh.paddingLeft, listBg: list.backgroundColor, cardBg: card.backgroundColor, bg, emptyBorder: empty.borderTopColor, emptyWidth: empty.borderTopWidth };
  });
  strictEqual(air.shPad, "0px");
  strictEqual(air.listBg, air.bg);
  strictEqual(air.cardBg, air.bg);
  strictEqual(air.emptyWidth, "1px");
  notStrictEqual(air.emptyBorder, "rgba(0, 0, 0, 0)");
  await p.close();
});
