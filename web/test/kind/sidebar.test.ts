import { deepStrictEqual, ok, strictEqual } from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { webkit } from "playwright";
import { reactJs, shot } from "../../shot/shot.ts";
import { defaultPair } from "../../src/gen/schemes.ts";
import { css } from "../../src/theme.ts";

const BASE = "http://blocks.test/";
const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
const side = JSON.parse(read("../../../fixtures/blocks/sidebar.json"));
const PAGE =
  `<!doctype html><meta charset=utf-8><link rel=stylesheet href=blocks.css><style>${css(defaultPair.light)}</style>` +
  `<body><div id=root></div><script type=module>import * as B from "./blocks.js"; window.B = B;</script><script src=react.js></script>`;
const RAIL = JSON.parse(read("../../../fixtures/blocks/screen-rail.json"));
const SCREEN = { type: "screen", id: "s", title: "Inbox", blocks: [side, { type: "list", id: "l", rows: [{ type: "row", id: "r", title: "Quarterly numbers" }] }] };

function boot([screen, adapter]) {
  const B = window.B;
  window.__sent = [];
  const store = { get: (k) => localStorage.getItem(k), put: (k, v) => (v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v)) };
  const ctx = { screen: "s", act: async (a) => (window.__sent.push(a), true), tap: (t) => window.__sent.push({ tap: t }), open: new Set(), theme: B.plain, store, held: new Map() };
  document.addEventListener("click", (e) => e.target.closest?.("a[href]") && e.preventDefault());
  const root = document.getElementById("root");
  if (adapter === "react") window.R.boot(root, screen, { sent: (a) => (window.__sent.push(a), true), dropped: () => {}, file: () => {} });
  else {
    root.replaceChildren(B.render(screen, ctx));
    B.behave(root, () => screen)();
  }
}

let browser;
before(async () => (browser = await webkit.launch()));
after(() => browser.close());

async function open(width, adapter, screen = SCREEN, kept = null) {
  const page = await browser.newPage({ viewport: { width, height: 800 } });
  await page.clock.install({ time: new Date("2026-01-01T00:00:00Z") });
  await page.route("**/*", (r) => {
    const p = r.request().url().slice(BASE.length);
    if (p === "") return r.fulfill({ body: PAGE, contentType: "text/html" });
    if (p === "react.js") return r.fulfill({ body: reactJs(), contentType: "text/javascript" });
    if (p === "blocks.js" || p === "blocks.css") return r.fulfill({ body: read(`../../dist/${p}`), contentType: p.endsWith(".css") ? "text/css" : "text/javascript" });
    return r.fulfill({ status: 404 });
  });
  await page.goto(BASE);
  await page.waitForFunction(() => window.B);
  await page.clock.pauseAt(new Date("2026-01-01T01:00:00Z"));
  if (kept !== null) await page.evaluate((v) => localStorage.setItem("sidebar-pin:side", v), kept);
  await page.evaluate(boot, [screen, adapter]);
  return page;
}

const state = (page) => page.$eval(".sd", (e) => e.dataset.side);
const left = (page, sel) => page.$eval(sel, (e) => Math.round(e.getBoundingClientRect().left));
const width = (page) => page.$eval(".sdp", (e) => Math.round(e.getBoundingClientRect().width));
const bar = (page) => page.$$eval(".sdtb .sdk", (es) => es.map((e) => e.getAttribute("title")));
const filled = (page) => page.$$eval(".sdtb .sdk", (es) => es.filter((e) => getComputedStyle(e).backgroundColor !== "rgba(0, 0, 0, 0)").map((e) => e.getAttribute("title")));
const sheet = (page) => page.$$eval("dialog[open] .mdb :is(.sh, .rt)", (es) => es.map((e) => e.textContent.replace(/^\S+ {2}/, "")));
const title = (page) => page.$eval("dialog[open] .mdt", (e) => e.textContent);
const shut = (page) => page.$$eval("dialog[open]", (ds) => ds.length === 0);
const many = (n, current = -1) => {
  const links = Array.from({ length: n - 1 }, (_, i) => ({ label: `P${i}`, href: `#p${i}`, icon: "•", ...(i === current ? { current: true } : {}) }));
  const side = { type: "sidebar", id: "side", label: "main", groups: [{ links: links.slice(0, 3) }, { title: "Second", links: links.slice(3) }], footer: [{ label: "Help", href: "#help", icon: "?" }] };
  return { ...SCREEN, blocks: [side, SCREEN.blocks[1]] };
};

for (const adapter of ["html", "react"]) {
  test(`${adapter}: at 1440 the rail opens over the page on hover after a beat and shuts after leaving; the page never moves`, async () => {
    const page = await open(1440, adapter);
    deepStrictEqual([await state(page), await width(page), await left(page, ".list")], ["rail", 64, 72]);
    await page.mouse.move(30, 300);
    await page.clock.runFor(100);
    strictEqual(await state(page), "rail", "a pointer passing by does nothing");
    await page.clock.runFor(100);
    deepStrictEqual([await state(page), await width(page), await left(page, ".list")], ["open", 224, 72]);
    ok(await page.isVisible(".sdp .sdgt"), "group titles show when open");
    await page.mouse.move(900, 300);
    await page.clock.runFor(400);
    strictEqual(await state(page), "open");
    await page.mouse.move(30, 300);
    await page.clock.runFor(600);
    strictEqual(await state(page), "open", "re-entry cancels a pending close");
    await page.locator('.sdp a[href="#inbox"]').first().click();
    strictEqual(await page.evaluate(() => localStorage.getItem("sidebar-pin:side")), null);
    await page.mouse.move(900, 300);
    await page.clock.runFor(600);
    deepStrictEqual([await state(page), await width(page)], ["rail", 64]);
    await page.locator(".sdb").focus();
    await page.clock.runFor(200);
    strictEqual(await state(page), "open", "focus inside opens it");
    await page.keyboard.press("Escape");
    strictEqual(await state(page), "rail");
    await page.close();
  });

  test(`${adapter}: at 1440 a group in the closed rail flies out beside it on hover and on click with no backdrop, and Escape or a click outside closes it`, async () => {
    const page = await open(1440, adapter);
    const group = page.locator(".sdp button.sdk[aria-controls]").first();
    const id = await group.getAttribute("aria-controls");
    await page.$eval(`#${id}`, e => { e.hidden = true; });
    const flown = () => page.$eval(`#${id}`, (e) => e.matches(":popover-open"));
    const at = await group.boundingBox();
    await page.mouse.move(at.x + at.width / 2, at.y + at.height / 2);
    ok(await flown(), "hover flies it out at once");
    await page.clock.runFor(400);
    deepStrictEqual([await state(page), await flown(), await group.getAttribute("aria-expanded")], ["rail", true, "true"], "the rail stays closed under it");
    const fly = await page.locator(`#${id}`).boundingBox();
    ok(Math.abs(fly.y - at.y) < 2 && fly.x >= at.x + at.width && fly.x - (at.x + at.width) < 12, `beside its group: ${JSON.stringify({ fly, at })}`);
    deepStrictEqual(await page.$$eval(`#${id} .sdl`, (ls) => ls.map((l) => [l.textContent, l.getBoundingClientRect().width > 8])), [["Spring launch", true], ["Archive", true]]);
    deepStrictEqual(await page.$eval(`#${id}`, (e) => [getComputedStyle(e, "::backdrop").backgroundColor, document.querySelectorAll("dialog[open]").length]), ["rgba(0, 0, 0, 0)", 0], "no dimmed backdrop");
    await page.keyboard.press("Escape");
    strictEqual(await flown(), false, "Escape closes it");
    deepStrictEqual(await page.$eval(`#${id}`, e => [e.hidden, e.hasAttribute("popover")]), [true, false]);
    await page.mouse.move(900, 300);
    await page.clock.runFor(400);
    await group.click();
    await page.mouse.move(900, 300);
    await page.clock.runFor(400);
    ok(await flown(), "a click holds it open after the pointer leaves");
    await page.mouse.click(900, 300);
    strictEqual(await flown(), false, "a click outside closes it");
    await page.mouse.move(at.x + at.width / 2, at.y + at.height / 2);
    await page.mouse.move(900, 300);
    await page.clock.runFor(400);
    strictEqual(await flown(), false, "a hover alone closes after the pointer leaves");
    await group.click();
    await page.locator(`#${id} a`).first().click();
    strictEqual(await flown(), false, "selecting a destination dismisses a held group");
    await page.close();
  });

  test(`${adapter}: pin pushes the page aside, is remembered across a reload, and unpin goes back to the rail`, async () => {
    const page = await open(1440, adapter);
    await page.mouse.move(30, 300);
    await page.clock.runFor(200);
    const pin = page.locator(".sdpin");
    deepStrictEqual([await pin.getAttribute("aria-pressed"), await pin.getAttribute("aria-label")], ["false", "pin sidebar"]);
    strictEqual(await pin.getAttribute("title"), "pin sidebar");
    await pin.click();
    await page.mouse.move(900, 300);
    await page.clock.runFor(500);
    deepStrictEqual([await state(page), await width(page), await left(page, ".list")], ["pinned", 224, 232]);
    deepStrictEqual([await pin.getAttribute("aria-pressed"), await pin.getAttribute("aria-label")], ["true", "unpin sidebar"]);
    await page.reload();
    await page.waitForFunction(() => window.B);
    await page.evaluate(boot, [SCREEN, adapter]);
    deepStrictEqual([await state(page), await left(page, ".list")], ["pinned", 232], "pinned from the first paint after a reload");
    await page.locator(".sdpin").click();
    deepStrictEqual([await state(page), await left(page, ".list")], ["rail", 72]);
    strictEqual(await page.evaluate(() => localStorage.getItem("sidebar-pin:side")), "0");
    await page.close();
  });

  test(`${adapter}: a screen's pinned sidebar starts pinned at 1440 with labels in view until the user's own pin, and keeps its tab bar at 390`, async () => {
    const asks = { ...SCREEN, blocks: [{ ...side, pinned: true }, SCREEN.blocks[1]] };
    let page = await open(1440, adapter, asks);
    deepStrictEqual([await state(page), await width(page), await left(page, ".list")], ["pinned", 224, 232]);
    ok(await page.isVisible(".sdp .sdgt"), "group titles show");
    ok((await page.$eval(".sdp [aria-current=page] .sdl", (e) => e.getBoundingClientRect().width)) > 20, "labels show");
    await page.locator(".sdpin").click();
    deepStrictEqual([await state(page), await left(page, ".list"), await page.evaluate(() => localStorage.getItem("sidebar-pin:side"))], ["rail", 72, "0"]);
    await page.close();
    page = await open(1440, adapter, asks, "0");
    deepStrictEqual([await state(page), await width(page), await left(page, ".list")], ["rail", 64, 72], "a stored unpin beats the screen");
    await page.close();
    page = await open(1440, adapter, SCREEN, "1");
    deepStrictEqual([await state(page), await left(page, ".list")], ["pinned", 232], "a stored pin beats its absence");
    await page.close();
    const phone = async (screen) => {
      const p = await open(390, adapter, screen);
      const seen = [await left(p, ".list"), await p.isVisible(".sdtb"), await p.isVisible(".sdp"), await p.isVisible(".sdpin")];
      await p.close();
      return seen;
    };
    const plain = await phone(SCREEN);
    deepStrictEqual(plain.slice(1), [true, false, false]);
    deepStrictEqual(await phone(asks), plain, "the phone keeps its tab bar, the sheet shut");
  });

  test(`${adapter}: each rail link, group, brand and footer link carries its label as its tooltip`, async () => {
    const page = await open(1440, adapter);
    const titles = await page.$$eval(".sdp :is(a, button).sdk", (es) => es.map((e) => e.getAttribute("title")));
    deepStrictEqual(titles, ["Workspace", "Home", "Inbox", "Projects", "Spring launch", "Archive", "Alerts", "Settings"]);
    strictEqual(await page.locator(".sdl[title]").count(), 0);
    await page.close();
  });

  test(`${adapter}: links, badges, groups and the current page are named for a screen reader and reachable by keys`, async () => {
    const page = await open(1440, adapter);
    const nav = page.getByRole("navigation", { name: "main" });
    strictEqual(await nav.count(), 1);
    strictEqual(await page.locator('.sdp [aria-current="page"] .sdl').innerText(), "Inbox");
    ok(await page.getByRole("link", { name: "Inbox 12 new" }).count(), "a count badge reads as new");
    ok(await page.getByRole("link", { name: "Alerts 3 need attention" }).count(), "a danger badge reads as needing attention");
    ok(await page.getByRole("link", { name: "Home" }).isVisible(), "a rail link keeps its name");
    await page.mouse.move(30, 300);
    await page.clock.runFor(200);
    const group = page.getByRole("button", { name: "Projects" });
    const sub = page.locator(`#${await group.getAttribute("aria-controls")}`);
    deepStrictEqual([await group.getAttribute("aria-expanded"), await sub.isVisible()], ["true", true]);
    await group.focus();
    await page.keyboard.press("Enter");
    deepStrictEqual([await group.getAttribute("aria-expanded"), await sub.isVisible()], ["false", false]);
    await page.close();
  });

  test(`${adapter}: at 390 More opens the real sheet kind with the links past the fourth by group; a tap outside, a row or Escape closes it and focus goes back`, async () => {
    const page = await open(390, adapter, many(9, 6));
    const more = page.getByRole("button", { name: "More", exact: true });
    deepStrictEqual(await bar(page), ["P0", "P1", "P2", "P3", "More"]);
    ok((await page.locator(".sdp").isHidden()) && (await shut(page)), "no drawer and no sheet until More is tapped");
    await more.click();
    deepStrictEqual([await more.getAttribute("aria-expanded"), await more.getAttribute("aria-haspopup")], ["true", "dialog"]);
    const d = page.getByRole("dialog", { name: "More" });
    ok((await d.locator(".mdk").isVisible()) && (await d.evaluate((e) => e.classList.contains("md"))), "the sheet kind's own frame and drag handle");
    deepStrictEqual([await title(page), await sheet(page)], ["More", ["Second", "P4", "P5", "P6", "P7", "Help"]], "the leftovers in order under their group, then the footer");
    deepStrictEqual(await page.$$eval("dialog[open] .row[aria-current=page] .rt", (es) => es.map((e) => e.textContent)), ["•  P6"], "the current page behind More is marked in the sheet");
    const r = await d.evaluate((e) => [Math.round(e.getBoundingClientRect().bottom), Math.round(e.getBoundingClientRect().width)]);
    deepStrictEqual(r, [800, 390], "the sheet rises from the foot, full width");
    await page.mouse.click(200, 40);
    deepStrictEqual([await shut(page), await more.getAttribute("aria-expanded")], [true, "false"]);
    strictEqual(await page.evaluate(() => document.activeElement.getAttribute("aria-label")), "More");
    await more.click();
    await page.locator("dialog[open] .row", { hasText: "P5" }).click();
    deepStrictEqual([await shut(page), await page.evaluate(() => location.hash)], [true, "#p5"], "a row goes to its link and closes the sheet");
    await more.click();
    await page.keyboard.press("Escape");
    ok(await shut(page));
    await page.close();
  });

  test(`${adapter}: a wide-only group draws in the side nav at 1440 and stays out of the phone's tab bar and More, which lists only the footer`, async () => {
    const link = (l) => ({ label: l, href: `#${l.toLowerCase()}`, icon: "•" });
    const nav = {
      type: "sidebar",
      id: "side",
      label: "main",
      groups: [{ links: ["Inbox", "Queue", "Board", "Fleets"].map(link) }, { title: "Recent threads", wide: true, links: ["T1", "T2", "T3", "T4", "T5", "T6"].map(link) }],
      footer: ["Code", "Load", "Settings"].map(link),
    };
    const screen = { ...SCREEN, blocks: [nav, SCREEN.blocks[1]] };
    let page = await open(390, adapter, screen);
    deepStrictEqual(await bar(page), ["Inbox", "Queue", "Board", "Fleets", "More"]);
    await page.getByRole("button", { name: "More", exact: true }).click();
    deepStrictEqual([await title(page), await sheet(page)], ["More", ["Code", "Load", "Settings"]]);
    await page.close();
    page = await open(1440, adapter, screen, "1");
    deepStrictEqual(await page.$$eval(".sdp .sdgr", (es) => es.map((e) => [...e.querySelectorAll(".sdgt, .sdl")].map((x) => x.textContent))), [["Inbox", "Queue", "Board", "Fleets"], ["Recent threads", "T1", "T2", "T3", "T4", "T5", "T6"]]);
    await page.close();
  });

  test(`${adapter}: at 390 a parent tab opens the sheet titled with its label holding only its children, closed or open on the rail, and More never repeats a tab`, async () => {
    const extra = [{ label: "Reports", href: "#reports", icon: "R" }, { label: "Team", href: "#team", icon: "T" }];
    for (const fold of [true, false]) {
      const groups = side.groups.map((g, i) => (i === 1 ? { ...g, links: [...g.links.map((l) => (l.children ? { ...l, open: fold } : l)), ...extra] } : g));
      const page = await open(390, adapter, { ...SCREEN, blocks: [{ ...side, groups }, SCREEN.blocks[1]] });
      deepStrictEqual(await bar(page), ["Home", "Inbox", "Projects", "Alerts", "More"]);
      await page.getByRole("button", { name: "More", exact: true }).click();
      deepStrictEqual([await title(page), await sheet(page)], ["More", ["Work", "Reports", "Team", "Settings"]], "the leftovers only, no tab repeated");
      await page.keyboard.press("Escape");
      const projects = page.locator(".sdtb").getByRole("button", { name: "Projects" });
      await projects.click();
      strictEqual(await projects.getAttribute("aria-expanded"), "true");
      deepStrictEqual([await title(page), await sheet(page)], ["Projects", ["Spring launch", "Archive"]], `its own children under its label (open: ${fold})`);
      await page.keyboard.press("Escape");
      await page.getByRole("button", { name: "More", exact: true }).click();
      deepStrictEqual([await title(page), await sheet(page)], ["More", ["Work", "Reports", "Team", "Settings"]], "More is whole again after a parent's sheet");
      await page.close();
    }
  });

  test(`${adapter}: at 390 the bar holds every link up to 5, else 4 and More; the current tab is filled, and More is filled when the current page is behind it`, async () => {
    for (const [n, want] of [
      [4, ["P0", "P1", "P2", "Help"]],
      [5, ["P0", "P1", "P2", "P3", "Help"]],
      [6, ["P0", "P1", "P2", "P3", "More"]],
      [9, ["P0", "P1", "P2", "P3", "More"]],
    ]) {
      const page = await open(390, adapter, many(n));
      deepStrictEqual(await bar(page), want, `${n} links`);
      const box = await page.$eval(".sdtb", (e) => e.getBoundingClientRect().toJSON());
      ok(box.bottom <= 800 - 12 && box.left >= 12 && box.right <= 390 - 12, `${n}: it floats over the page's foot`);
      const tabs = await page.$$eval(".sdtb .sdk", (es) => es.map((e) => [Math.round(e.getBoundingClientRect().width) >= 44, Math.round(e.getBoundingClientRect().height) >= 44]));
      ok(tabs.every(([w, h]) => w && h), `${n}: every tab is at least 44 px each way`);
      await page.close();
    }
    let page = await open(390, adapter, many(6, 1));
    deepStrictEqual(await filled(page), ["P1"], "the current tab is filled");
    await page.close();
    page = await open(390, adapter, many(9, 6));
    deepStrictEqual(await filled(page), ["More"], "a current page behind More fills More");
    await page.close();
  });

  test(`${adapter}: at 390 phone "labelled" draws each tab's icon over its label, a long label ellipsised to the tab and More labelled, still 44 px each way; plain tabs hide their labels`, async () => {
    const screen = many(9);
    const links = screen.blocks[0].groups[0].links;
    links[0] = { ...links[0], label: "Quarterly numbers and approvals", badge: { count: 3 } };
    const labelled = { ...screen, blocks: [{ ...screen.blocks[0], phone: "labelled" }, screen.blocks[1]] };
    const seen = (page) =>
      page.$$eval(".sdtb .sdk", (es) =>
        es.map((e) => {
          const t = e.getBoundingClientRect();
          const i = e.querySelector(".sdi").getBoundingClientRect();
          const l = e.querySelector(".sdl");
          const b = l.getBoundingClientRect();
          return { text: l.textContent, below: b.top >= i.bottom - 1, inside: b.left >= t.left - 0.5 && b.right <= t.right + 0.5 && b.bottom <= t.bottom + 0.5, wide: b.width > 8, cut: l.scrollWidth > l.clientWidth, hit: t.width >= 44 && t.height >= 44 };
        }),
      );
    let page = await open(390, adapter, labelled);
    const tabs = await seen(page);
    deepStrictEqual(tabs.map((t) => t.text), ["Quarterly numbers and approvals", "P1", "P2", "P3", "More"]);
    ok(tabs.every((t) => t.below && t.inside && t.wide && t.hit), JSON.stringify(tabs));
    deepStrictEqual(tabs.map((t) => t.cut), [true, false, false, false, false], "only the long label is ellipsised");
    const tag = await page.$eval(".sdtb .sdk .tag", (e) => {
      const t = e.getBoundingClientRect();
      const k = e.closest(".sdk").getBoundingClientRect();
      return t.top >= k.top && t.bottom <= k.bottom && t.right <= k.right;
    });
    ok(tag, "the badge stays inside its tab");
    await page.close();
    page = await open(390, adapter, screen);
    const plain = await page.$$eval(".sdtb .sdl", (es) => es.map((e) => Math.round(e.getBoundingClientRect().width)));
    deepStrictEqual(plain, [1, 1, 1, 1, 1], "without it every label is visually hidden");
    await page.close();
  });

  test(`${adapter}: at 390 the page has one title and no menu bar; at 1440 the rail draws no tab bar`, async () => {
    let page = await open(390, adapter);
    deepStrictEqual([await page.locator(".b-screen__title:visible").count(), await page.getByRole("button", { name: "menu", exact: true }).count(), await page.getByText("≡").count()], [1, 0, 0]);
    ok((await page.$eval(".sdtb", (e) => e.getBoundingClientRect().top)) > (await page.$eval(".list", (e) => e.getBoundingClientRect().bottom)), "the bar sits under the page, not over its title");
    ok((await page.$eval(".b-screen__title", (e) => parseFloat(getComputedStyle(e).fontSize))) >= 28, "the phone title is large");
    await page.close();
    page = await open(1440, adapter);
    strictEqual(await page.isVisible(".sdtb"), false);
    await page.close();
  });

  test(`${adapter}: a split screen draws its sidebar as a plain one does: a full-height fixed rail at 1440, the tab bar and no box in the flow at 390`, async () => {
    const seen = async (width, screen) => {
      const page = await open(width, adapter, screen);
      const box = (sel) => page.$eval(sel, (e) => Object.values(e.getBoundingClientRect().toJSON()).map(Math.round));
      const out = [await state(page), await page.isVisible(".sdp"), await page.isVisible(".sdtb"), await page.$eval(".sd", (e) => getComputedStyle(e).position)];
      out.push(...(width > 600 ? [await box(".sdp"), await left(page, ".sec")] : [await page.$eval(".sd", (e) => Math.round(e.getBoundingClientRect().height))]));
      await page.close();
      return out;
    };
    const plain = { ...RAIL, blocks: RAIL.blocks.map((b) => ({ ...b, side: undefined })) };
    for (const width of [1440, 390]) deepStrictEqual(await seen(width, RAIL), await seen(width, plain), `${width}`);
  });

  test(`${adapter}: an image icon and a glyph icon both draw at the icon size in the rail at 1440 and in the tab bar at 390, named by the label`, async () => {
    const icons = async (page, within = ".sdp") => {
      const box = (name) => page.locator(within).getByRole("link", { name, exact: true }).locator(".sdi").evaluate((e, w) => {
        const r = e.getBoundingClientRect();
        return [e.tagName, e.getAttribute("aria-hidden"), e.tagName === "IMG" ? e.complete && e.naturalWidth > 0 : e.textContent, Math.round(r.width), r.height > 0 && r.right <= e.closest(w).getBoundingClientRect().right];
      }, within);
      return [await box("Home"), await box("Alerts 3 need attention")];
    };
    const rail = await open(1440, adapter);
    deepStrictEqual(await icons(rail), [["IMG", "true", true, 24, true], ["I", "true", "⚑", 24, true]]);
    await rail.close();
    const phone = await open(390, adapter);
    deepStrictEqual(await icons(phone, ".sdtb"), [["IMG", "true", true, 24, true], ["I", "true", "⚑", 24, true]]);
    await phone.close();
  });
}

for (const adapter of ["html", "react"]) {
  test(`${adapter}: a named icon draws as an inline line icon in its link's colour, the current row and tab recolour it, and an unknown name draws as its text`, async () => {
    const links = [
      { label: "Inbox", href: "#inbox", icon: "inbox", current: true },
      { label: "Settings", href: "#settings", icon: "gear" },
      { label: "Mail", href: "#mail", icon: "mailbox" },
    ];
    const screen = { ...SCREEN, blocks: [{ type: "sidebar", id: "side", label: "main", groups: [{ links }] }, SCREEN.blocks[1]] };
    const icons = (page, within) =>
      Promise.all(
        links.map(({ label }) =>
          page.locator(within).getByRole("link", { name: label, exact: true }).locator(".sdi").evaluate((e) => {
            const r = e.getBoundingClientRect();
            const ink = getComputedStyle(e.closest(".sdk")).color;
            return [e.tagName, e.getAttribute("aria-hidden"), e.tagName === "svg" ? e.querySelectorAll("polyline,polygon,rect,circle").length > 0 : e.textContent, Math.round(r.width), Math.round(r.height), e.tagName === "svg" ? getComputedStyle(e).stroke === ink && getComputedStyle(e).fill === "none" : null, ink];
          }),
        ),
      );
    for (const [width, within] of [[1440, ".sdp"], [390, ".sdtb"]]) {
      const page = await open(width, adapter, screen);
      const [inbox, gear, mail] = await icons(page, within);
      deepStrictEqual([inbox.slice(0, 6), gear.slice(0, 6), mail.slice(0, 3)], [["svg", "true", true, 24, 24, true], ["svg", "true", true, 24, 24, true], ["I", "true", "mailbox"]], `${width}`);
      ok(inbox[6] !== gear[6], `${width}: the current link's icon takes its own colour`);
      await page.addStyleTag({ content: css(defaultPair, { current: "fill" }) });
      const strokes = await page.locator(within).locator("svg.sdi").evaluateAll((es) => es.map((e) => [getComputedStyle(e).stroke, getComputedStyle(e.closest(".sdk")).color]));
      deepStrictEqual(strokes.map(([s, ink]) => s === ink), [true, false], `${width}: with the soft fill the selected icon takes the text colour, the rest stay muted`);
      ok(strokes[0][0] !== strokes[1][0], `${width}: the selected icon stands out`);
      await page.close();
    }
  });
}

test("mic, phone and send draw as built-in line icons, not their words", async () => {
  const links = [
    { label: "Dictate", href: "#mic", icon: "mic" },
    { label: "Call", href: "#call", icon: "phone" },
    { label: "Send", href: "#send", icon: "send" },
  ];
  const screen = { ...SCREEN, blocks: [{ type: "sidebar", id: "side", label: "main", groups: [{ links }] }, SCREEN.blocks[1]] };
  const page = await open(1440, "html", screen);
  const drawn = await Promise.all(links.map(({ label }) => page.locator(".sdp").getByRole("link", { name: label, exact: true }).locator(".sdi").evaluate((e) => [e.tagName, e.querySelectorAll("polyline,polygon,rect,circle").length > 0, e.textContent])));
  deepStrictEqual(drawn, [["svg", true, ""], ["svg", true, ""], ["svg", true, ""]]);
  await page.close();
});

const accountMenu = [
  { label: "Settings", tap: { url: "#settings" } },
  { label: "OneDrive · connected", action: "onedrive" },
  { label: "Sign out", action: "signout", tone: "bad" },
];
const withAccount = (n, extra = {}) => {
  const links = Array.from({ length: n }, (_, i) => ({ label: `P${i}`, href: `#p${i}`, icon: "•" }));
  const nav = { type: "sidebar", id: "side", label: "main", groups: [{ links }], footer: [{ label: "Account", icon: "user", menu: accountMenu }], ...extra };
  return { ...SCREEN, blocks: [nav, SCREEN.blocks[1]] };
};

for (const adapter of ["html", "react"]) {
  test(`${adapter}: at 1440 a footer item with a menu opens a popover above it in the rail and open sidebar, Escape closes the menu first, and picking an entry fires its action`, async () => {
    const page = await open(1440, adapter, withAccount(6));
    const trigger = page.locator(".sdp .sdf button.sdk.mnb");
    const popId = await trigger.getAttribute("popovertarget");
    const pop = page.locator(`#${popId}`);
    deepStrictEqual([await trigger.getAttribute("title"), await trigger.getAttribute("aria-haspopup"), await trigger.getAttribute("aria-expanded")], ["Account", "menu", "false"]);
    await trigger.click();
    strictEqual(await pop.evaluate((e) => e.matches(":popover-open")), true);
    strictEqual(await trigger.getAttribute("aria-expanded"), "true");
    const [btnBox, popBox] = [await trigger.boundingBox(), await pop.boundingBox()];
    ok(popBox.y + popBox.height <= btnBox.y + 1, `popover opens above footer item: ${JSON.stringify({ popBox, btnBox })}`);
    ok(popBox.y >= 0 && popBox.x >= 0 && popBox.x + popBox.width <= 1440, `popover stays in viewport: ${JSON.stringify(popBox)}`);
    deepStrictEqual(await pop.evaluate((e) => [getComputedStyle(e, "::backdrop").backgroundColor, document.querySelectorAll("dialog[open]").length]), ["rgba(0, 0, 0, 0)", 0]);
    deepStrictEqual(
      await pop.locator("[role=menuitem], [role=separator]").evaluateAll((es) => es.map((e) => [e.getAttribute("role"), e.textContent, e.getAttribute("href"), e.classList.contains("bad")])),
      [
        ["menuitem", "Settings", "#settings", false],
        ["menuitem", "OneDrive · connected", null, false],
        ["separator", "", null, false],
        ["menuitem", "Sign out", null, true],
      ],
    );
    await pop.getByRole("menuitem", { name: "OneDrive · connected" }).click();
    strictEqual(await pop.evaluate((e) => e.matches(":popover-open")), false);
    deepStrictEqual(await page.evaluate(() => window.__sent.map((a) => [a.action, a.block])), [["onedrive", "side"]]);

    await page.mouse.move(30, 300);
    await page.clock.runFor(200);
    strictEqual(await state(page), "open");
    await trigger.click();
    const openPop = await pop.boundingBox();
    await page.mouse.move(openPop.x + openPop.width / 2, openPop.y + openPop.height / 2);
    await page.clock.runFor(400);
    deepStrictEqual([await state(page), await pop.evaluate((e) => e.matches(":popover-open"))], ["open", true], "moving into the popover keeps both sidebar and popover open");
    await page.keyboard.press("Escape");
    deepStrictEqual([await pop.evaluate((e) => e.matches(":popover-open")), await state(page)], [false, "open"], "Escape closes the popover before collapsing the open sidebar");
    await page.keyboard.press("Escape");
    strictEqual(await state(page), "rail");
    await page.close();
  });

  test(`${adapter}: at 390 a footer menu lives under More when links overflow, or as its own tab when <= 5, and fires its actions or links`, async () => {
    let page = await open(390, adapter, withAccount(6));
    deepStrictEqual(await bar(page), ["P0", "P1", "P2", "P3", "More"]);
    await page.getByRole("button", { name: "More", exact: true }).click();
    deepStrictEqual([await title(page), await sheet(page)], ["More", ["P4", "P5", "Account", "Settings", "OneDrive · connected", "Sign out"]]);
    await page.locator("dialog[open] .row", { hasText: "OneDrive · connected" }).click();
    deepStrictEqual([await shut(page), await page.evaluate(() => window.__sent.map((a) => [a.action, a.block]))], [true, [["onedrive", "side"]]]);
    await page.getByRole("button", { name: "More", exact: true }).click();
    await page.locator("dialog[open] .row", { hasText: "Settings" }).click();
    deepStrictEqual([await shut(page), await page.evaluate(() => location.hash)], [true, "#settings"]);
    await page.close();

    page = await open(390, adapter, withAccount(3));
    deepStrictEqual(await bar(page), ["P0", "P1", "P2", "Account"]);
    await page.locator(".sdtb").getByRole("button", { name: "Account" }).click();
    deepStrictEqual([await title(page), await sheet(page)], ["Account", ["Settings", "OneDrive · connected", "Sign out"]]);
    await page.locator("dialog[open] .row", { hasText: "Sign out" }).click();
    deepStrictEqual([await shut(page), await page.evaluate(() => window.__sent.map((a) => [a.action, a.block]))], [true, [["signout", "side"]]]);
    await page.close();
  });

  test(`${adapter}: at 390 phone drawer opens the footer menu popover above it and fires its action`, async () => {
    const page = await open(390, adapter, withAccount(3, { phone: "drawer" }));
    await page.locator(".sdo").click();
    const trigger = page.locator(".sdp .sdf button.sdk.mnb");
    const pop = page.locator(`#${await trigger.getAttribute("popovertarget")}`);
    await trigger.click();
    strictEqual(await pop.evaluate((e) => e.matches(":popover-open")), true);
    const [btnBox, popBox] = [await trigger.boundingBox(), await pop.boundingBox()];
    ok(popBox.y + popBox.height <= btnBox.y + 1, `drawer footer popover opens above trigger: ${JSON.stringify({ popBox, btnBox })}`);
    await pop.getByRole("menuitem", { name: "OneDrive · connected" }).click();
    strictEqual(await pop.evaluate((e) => e.matches(":popover-open")), false);
    deepStrictEqual(await page.evaluate(() => window.__sent.map((a) => [a.action, a.block])), [["onedrive", "side"]]);
    await page.close();
  });

  test(`${adapter}: at 390 a disabled footer menu act renders inactive in the phone sheet and does not fire`, async () => {
    const guarded = [
      { label: "Settings", tap: { url: "#settings" } },
      { label: "OneDrive · connected", action: "onedrive", enabled: { get: "ok" } },
      { label: "Sign out", action: "signout", tone: "bad" },
    ];
    const screen = {
      ...withAccount(3),
      state: { ok: false },
      blocks: [{ ...withAccount(3).blocks[0], footer: [{ label: "Account", icon: "user", menu: guarded }] }, SCREEN.blocks[1]],
    };
    const page = await open(390, adapter, screen);
    await page.locator(".sdtb").getByRole("button", { name: "Account" }).click();
    const row = page.locator("dialog[open] .row", { hasText: "OneDrive · connected" });
    deepStrictEqual(await row.evaluate((e) => [e.classList.contains("tap"), e.querySelector(".rc") !== null]), [false, false]);
    await row.click();
    deepStrictEqual([await shut(page), await page.evaluate(() => window.__sent)], [false, []]);
    await page.locator("dialog[open] .row", { hasText: "Sign out" }).click();
    deepStrictEqual([await shut(page), await page.evaluate(() => window.__sent.map((a) => [a.action, a.block]))], [true, [["signout", "side"]]]);
    await page.close();
  });
}

test("pinned clean theme (current: fill) passes render/contrast on active nav badges at 1440 and 390 in light and dark", async () => {
  const cssPath = fileURLToPath(new URL("../../../fixtures/theme-repo/gen/clean.neutral.css", import.meta.url));
  const screen = {
    type: "screen",
    id: "pinned-clean",
    title: "Rollouts",
    blocks: [
      {
        type: "nav",
        id: "workspace-nav",
        label: "Workspace",
        pinned: true,
        brand: { label: "Northstar", href: "#overview", icon: "grid" },
        groups: [
          {
            links: [
              { label: "Overview", href: "#overview", icon: "home" },
              { label: "Rollouts", href: "#rollouts", icon: "list", current: true, badge: { count: 12 } },
              { label: "Inbox", href: "#inbox", icon: "inbox", badge: { count: 3, tone: "bad" } },
            ],
          },
        ],
      },
      {
        type: "stat",
        id: "metrics",
        items: [{ value: "3", of: "12", label: "Open Warnings", tone: "warn" }],
      },
    ],
  };
  for (const scheme of ["light", "dark"]) {
    for (const size of ["1440x900", "390x844"]) {
      const r = await shot({ browser, screen, size, probes: true, scheme, theme: { css: cssPath } });
      const contrast = r.seen.filter((x) => x.rule === "render/contrast");
      deepStrictEqual(contrast, [], `${scheme} ${size}`);
    }
  }
});
