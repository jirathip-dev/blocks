import { deepStrictEqual, ok, strictEqual } from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { webkit } from "playwright";
import { shot } from "../../shot/shot.ts";
import { all, ctx, fixture, part, render } from "../kit.ts";
import { open } from "./webkit.ts";
import { assertOwnerMessage } from "./message.ts";
import { defaultStyle } from "../../src/gen/schemes.ts";

const activity = (name) => JSON.parse(readFileSync(new URL(`../../../fixtures/activity/${name}.json`, import.meta.url), "utf8"));
const text = (e) => (e?.textContent ?? "").replace(/\s+/g, " ").trim();
const phrases = (e) => all(e).filter((x) => x.classList.contains("map"));
const merged = (b, fields) => ({ ...b, ...fields });

test("a working message draws its phrase as the body's last line in a polite status, read out once it has stayed 1 s", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout", "setInterval", "Date"], now: Date.parse("2026-01-01T09:00:00Z") });
  const e = render(fixture("message-activity"), ctx({ screen: `s-${Math.random()}` }));
  const row = part(e, "mact");
  strictEqual(part(e, "mb").children.at(-1), row);
  deepStrictEqual(["role", "aria-live", "aria-atomic"].map((k) => row.getAttribute(k)), ["status", "polite", "true"]);
  const [p] = phrases(e);
  deepStrictEqual([text(p), p.title, p.getAttribute("aria-hidden")], ["Reading both files", "Reading both files", "true"]);
  strictEqual(text(part(e, "b-sr")), "");
  t.mock.timers.tick(999);
  strictEqual(text(part(e, "b-sr")), "");
  t.mock.timers.tick(1);
  strictEqual(text(part(e, "b-sr")), "Scout: Reading both files");
  strictEqual(text(part(e, "mat")), "");
});

test("a new phrase is drawn over the leaving one, hidden from readers; one that lived under 1 s is never read out", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout", "setInterval", "Date"], now: Date.parse("2026-01-01T09:00:00Z") });
  const c = ctx({ screen: `s-${Math.random()}` });
  const b = fixture("message-activity");
  render(b, c);
  t.mock.timers.tick(1000);
  const doing = (phrase) => render(merged(b, { activity: { ...b.activity, phrase } }), c);
  const mid = doing("Writing the fix");
  deepStrictEqual(
    phrases(mid).map((p) => [text(p), p.className, p.getAttribute("aria-hidden")]),
    [
      ["Reading both files", "map mao", "true"],
      ["Writing the fix", "map mai", "true"],
    ],
  );
  strictEqual(text(part(mid, "b-sr")), "");
  t.mock.timers.tick(500);
  const third = doing("Running the tests");
  strictEqual(phrases(third).length, 2);
  t.mock.timers.tick(1000);
  strictEqual(text(part(mid, "b-sr")), "");
  strictEqual(text(part(third, "b-sr")), "Scout: Running the tests");
  const same = doing("Running the tests");
  deepStrictEqual(phrases(same).map((p) => p.className), ["map"]);
  strictEqual(text(part(same, "b-sr")), "Scout: Running the tests");
});

test("a phrase past 10 s shows its own clock, hidden from readers", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout", "setInterval", "Date"], now: Date.parse("2026-01-01T09:00:42Z") });
  const e = render(fixture("message-activity"), ctx({ screen: `s-${Math.random()}` }));
  deepStrictEqual([text(part(e, "mat")), part(e, "mat").getAttribute("aria-hidden")], ["· 42s", "true"]);
});

test("the hand-off: the same message with its reply drops the status, its phrase fading out hidden over the reply", () => {
  const c = ctx({ screen: `s-${Math.random()}` });
  const b = fixture("message-activity");
  render(b, c);
  const reply = { type: "text", id: "reply-t", markdown: "Both fail on the same line." };
  const e = render(merged(b, { activity: null, blocks: [reply] }), c);
  ok(!all(e).some((x) => x.getAttribute("role") === "status"));
  const gone = part(e, "mact");
  deepStrictEqual([gone.className, gone.getAttribute("aria-hidden"), text(gone)], ["mact mao", "true", "Reading both files"]);
  ok(part(e, "mb").classList.contains("mho"));
  strictEqual(part(e, "mb").children[0].dataset.id, "reply-t");
  const later = render(merged(b, { activity: null, blocks: [reply] }), c);
  strictEqual(part(later, "mact"), undefined);
});

test("the activity script in WebKit at 390 and 1440: the row keeps its height through the swap, then the reply takes its place", async () => {
  const browser = await webkit.launch();
  try {
    for (const size of ["390x844", "1440x900"]) {
      const run = await shot({ browser, screen: activity("screen"), steps: activity("steps"), size, check: true, name: "activity" });
      deepStrictEqual(run.faults, [], size);
      deepStrictEqual(run.report.shots, ["first", "change", "handoff"]);
      const reply = (n) => run.trees[n].children[0].children[1];
      deepStrictEqual(["first", "change", "handoff"].map((n) => reply(n).id), ["reply", "reply", "reply"]);
      ok(reply("first").text.endsWith("Reading both files"), reply("first").text);
      ok(reply("change").text.endsWith("Writing the fix") && !reply("change").text.includes("Reading"), reply("change").text);
      strictEqual(reply("change").rect[3], reply("first").rect[3], size);
      ok(reply("handoff").text.includes("the lockfile pins serde twice") && !reply("handoff").text.includes("Writing the fix"), reply("handoff").text);
    }
  } finally {
    await browser.close();
  }
});

const chipsOf = (e) => all(e).filter((x) => x.classList.contains("rxc") && !x.classList.contains("rxa"));

test("reactions draw as pressed chips named by emoji, CLDR name, count and mine, then the add chip; none pops on first paint", () => {
  const e = render(fixture("message-reactions"), ctx({ screen: `s-${Math.random()}` }));
  const chips = chipsOf(e);
  deepStrictEqual(
    chips.map((c) => [c.tagName, c.getAttribute("aria-label"), c.getAttribute("aria-pressed"), c.className]),
    [
      ["BUTTON", "👍 thumbs up, 3, you reacted", "true", "rxc mine"],
      ["BUTTON", "🎉 party popper, 2", "false", "rxc"],
      ["BUTTON", "👀 eyes, 1", "false", "rxc"],
    ],
  );
  const add = part(e, "rxa");
  deepStrictEqual([add.getAttribute("aria-label"), add.getAttribute("aria-haspopup"), part(e, "rxr").lastElementChild ?? part(e, "rxr").children.at(-1)], ["Add reaction", "dialog", add]);
  strictEqual(text(chips[0]), "✓👍3");
});

test("a chip tap sends react with the emoji and its flip, moves the count at once and pops only the rise; a refused post puts it back", async () => {
  const sent = [];
  let answer = true;
  const c = ctx({ screen: `s-${Math.random()}`, act: async (a) => (sent.push(a), answer) });
  const e = render(fixture("message-reactions"), c);
  chipsOf(e)[1].onclick();
  deepStrictEqual(sent, [{ action: "react", block: "reactions", values: { emoji: "🎉", on: true } }]);
  deepStrictEqual(chipsOf(e).map((x) => [x.getAttribute("aria-label"), x.className]), [
    ["👍 thumbs up, 3, you reacted", "rxc mine"],
    ["🎉 party popper, 3, you reacted", "rxc mine up"],
    ["👀 eyes, 1", "rxc"],
  ]);
  chipsOf(e)[0].onclick();
  deepStrictEqual(sent[1].values, { emoji: "👍", on: false });
  deepStrictEqual(chipsOf(e).map((x) => [text(x), x.className]), [["👍2", "rxc"], ["✓🎉3", "rxc mine"], ["👀1", "rxc"]]);
  answer = false;
  chipsOf(e)[2].onclick();
  strictEqual(text(chipsOf(e)[2]), "✓👀2");
  await Promise.resolve();
  strictEqual(text(chipsOf(e)[2]), "👀1");
});

test("a chip at 0 is not drawn, counts read 1.2k then 12k, and with no react the chips are read-only images with no add chip or menu entry", () => {
  const b = { ...fixture("message-reactions"), react: null, menu: null, reactions: [{ emoji: "👍", count: 0 }, { emoji: "🎉", count: 1234 }, { emoji: "👀", count: 12345, mine: true }] };
  const e = render(b, ctx({ screen: `s-${Math.random()}` }));
  deepStrictEqual(chipsOf(e).map((x) => [x.tagName, x.getAttribute("role"), text(x)]), [["SPAN", "img", "🎉1.2k"], ["SPAN", "img", "✓👀12k"]]);
  strictEqual(part(e, "rxa"), undefined);
  strictEqual(part(e, "mmo"), undefined);
});

test("the message menu is a ⋯ button over menu.ts's popover; react adds Add reaction… first once it opens", () => {
  const e = render(fixture("message-reactions"), ctx({ screen: `s-${Math.random()}` }));
  const more = part(e, "mmo");
  deepStrictEqual([more.getAttribute("aria-label"), more.getAttribute("aria-haspopup")], ["More: Mira", "menu"]);
  const pop = part(e, "mnu");
  deepStrictEqual(all(pop).filter((x) => x.getAttribute("role") === "menuitem").map(text), ["Reply", "Copy"]);
  pop.listeners.filter(([t]) => t === "beforetoggle").forEach(([, f]) => f());
  deepStrictEqual(all(pop).filter((x) => x.getAttribute("role") === "menuitem").map(text), ["Add reaction…", "Reply", "Copy"]);
});

test("a system message is a divider: plain is an article with hidden hairlines; tap is a button with ›; menu a ⋯ More: <label> button", () => {
  const day = render(fixture("message-day"), ctx());
  deepStrictEqual([day.tagName, day.className.split(" ").slice(0, 2), day.getAttribute("aria-label")], ["ARTICLE", ["msg", "dv"], "Yesterday"]);
  deepStrictEqual(all(day).filter((x) => x.classList.contains("dvl")).map((x) => x.getAttribute("aria-hidden")), ["true", "true"]);
  ok(!all(day).some((x) => x.tagName === "BUTTON"));
  const taps = [];
  const d = render(fixture("message-divider"), ctx({ tap: (t) => taps.push(t) }));
  const label = part(d, "dvt");
  deepStrictEqual([label.tagName, label.getAttribute("aria-label"), text(label)], ["BUTTON", "Fresh start · earlier summarized", "Fresh start · earlier summarized ›"]);
  label.onclick();
  deepStrictEqual(taps, [{ action: "open-summary" }]);
  strictEqual(part(d, "dvm").getAttribute("aria-label"), "More: Fresh start · earlier summarized");
  ok(d.listeners.some(([t]) => t === "contextmenu") && d.listeners.some(([t]) => t === "pointerdown"));
});

test("the group look: name in the sender's --cat colour, a face for the run's last only, mine with no name or face; the hue is color's, else the name's code points mod 12", () => {
  const b = fixture("message-group");
  const e = render(b, ctx());
  deepStrictEqual([e.className.split(" ").slice(0, 3), e.style["--who"], part(e, "gav").getAttribute("aria-hidden"), text(part(e, "gav"))], [["msg", "grp", "run-end"], "var(--cat-7)", "true", "M"]);
  strictEqual(part(e, "mr"), undefined);
  strictEqual(render({ ...b, color: null }, ctx()).style["--who"], "var(--cat-9)");
  strictEqual(render({ ...b, color: "teal", name: "Kit" }, ctx()).style["--who"], "var(--cat-1)");
  strictEqual(render({ ...b, color: null, name: "Kit" }, ctx()).style["--who"], "var(--cat-8)");
  strictEqual(render({ ...b, color: null, name: "😀a" }, ctx()).style["--who"], "var(--cat-5)");
  strictEqual(render({ ...b, color: 14 }, ctx()).style["--who"], "var(--cat-2)");
  const mine = render(fixture("message-mine"), ctx());
  ok(!part(mine, "mh") && !part(mine, "gav") && !part(mine, "mav"));
  const run = render({ type: "screen", id: "s", blocks: [b, { ...b, id: "g2" }, fixture("message-day"), { ...b, id: "g3" }] }, ctx());
  deepStrictEqual(all(run).filter((x) => x.dataset.block === "message").map((x) => [x.dataset.id, x.classList.contains("cont"), x.classList.contains("run-end")]), [["group", false, false], ["g2", true, true], ["day", false, false], ["g3", false, true]]);
});

test("the shimmer line: no name or face, the phrase in title, a polite status, and its sheen a hidden copy with no text", () => {
  const e = render(fixture("message-working"), ctx({ screen: `s-${Math.random()}` }));
  ok(e.classList.contains("shimmer") && !part(e, "mh") && !part(e, "gav"));
  const row = part(e, "mact");
  deepStrictEqual([row.getAttribute("role"), row.getAttribute("aria-live"), row.title], ["status", "polite", "Mira and Scout are working…"]);
  const sheen = part(e, "msw");
  deepStrictEqual([sheen.getAttribute("aria-hidden"), sheen.dataset.p, sheen.textContent], ["true", "Mira and Scout are working…", ""]);
});

test("default activity draws sheen while keeping avatar, header and clock intact, and shimmer: false disables sheen", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout", "setInterval", "Date"], now: Date.parse("2026-01-01T09:00:42Z") });
  const b = fixture("message-activity");
  const e = render(b, ctx({ screen: `s-${Math.random()}` }));
  ok(!e.classList.contains("shimmer") && part(e, "mav") && part(e, "mh"));
  ok(part(e, "mact").classList.contains("msh"));
  deepStrictEqual([part(e, "msw").getAttribute("aria-hidden"), part(e, "msw").dataset.p], ["true", "Reading both files"]);
  strictEqual(text(part(e, "mat")), "· 42s");
  const off = render(merged(b, { activity: { ...b.activity, shimmer: false } }), ctx({ screen: `s-${Math.random()}` }));
  ok(!off.classList.contains("shimmer") && part(off, "mav") && part(off, "mh"));
  ok(!part(off, "mact").classList.contains("msh") && part(off, "msw") === undefined);
  strictEqual(text(part(off, "mat")), "· 42s");
});

const web = open({ width: 1440, height: 900 });

const drawn = (blocks, size = { width: 1440, height: 900 }) =>
  web.page.setViewportSize(size).then(() =>
    web.page.evaluate(([blocks, style]) => {
      for (const [k, v] of Object.entries(style)) document.documentElement.style.setProperty(k, v);
      const B = window.B;
      window.sent = [];
      const ctx = { screen: "s", act: async (a) => (window.sent.push(a), true), tap: () => {}, open: new Set(), theme: B.plain, store: { get: () => null, put: () => {} } };
      document.getElementById("root").replaceChildren(B.render({ type: "screen", id: "s", blocks }, ctx));
    }, [blocks, defaultStyle]),
  );
const picker = () =>
  web.page.evaluate(() => {
    const p = document.querySelector(".rxp");
    if (!p) return null;
    const r = p.getBoundingClientRect();
    const a = document.activeElement;
    return { open: p.matches(":popover-open"), role: p.getAttribute("role"), name: p.getAttribute("aria-label"), focus: a?.getAttribute("aria-label") ?? a?.className, rect: [r.left, r.top, r.right, r.bottom].map(Math.round), quick: [...p.querySelectorAll(".rxq .rxk")].map((x) => [x.textContent, x.getAttribute("aria-pressed")]) };
  });
const sent = () => web.page.evaluate(() => window.sent);

test("the add chip opens the picker under it at 1440: quick picks (mine pressed), the search focused; a pick sends react on and closes, giving the chip the focus", async () => {
  await drawn([fixture("message-reactions")]);
  await web.page.click(".rxa");
  const p = await picker();
  deepStrictEqual([p.open, p.role, p.name, p.focus], [true, "dialog", "Add reaction", "Search emoji"]);
  deepStrictEqual(p.quick.slice(0, 2), [["👍", "true"], ["❤️", "false"]]);
  const add = await web.page.$eval(".rxa", (a) => a.getBoundingClientRect().bottom);
  ok(p.rect[1] >= add && p.rect[1] - add < 10 && p.rect[2] - p.rect[0] < 400, JSON.stringify(p.rect));
  await web.page.keyboard.type("party");
  deepStrictEqual(await web.page.$$eval(".rxg button", (xs) => xs.map((x) => x.getAttribute("aria-label"))), ["🥳 partying face", "🎉 party popper"]);
  await web.page.keyboard.press("Enter");
  deepStrictEqual(await sent(), [{ action: "react", block: "reactions", values: { emoji: "🥳", on: true } }]);
  strictEqual(await picker(), null);
  strictEqual(await web.page.evaluate(() => document.activeElement.getAttribute("aria-label")), "Add reaction");
  strictEqual(await web.page.$eval(".rxc.pop", (x) => x.getAttribute("aria-label")), "🥳 partying face, 1, you reacted");
});

test("in the picker the arrow keys move through a grid of named buttons, Esc closes it and returns focus, and picking one already mine sends nothing", async () => {
  await drawn([fixture("message-reactions")]);
  await web.page.click(".rxa");
  await web.page.keyboard.press("Tab");
  await web.page.focus(".rxg button");
  for (const k of ["ArrowRight", "ArrowRight", "ArrowDown", "ArrowLeft"]) await web.page.keyboard.press(k);
  strictEqual(await web.page.evaluate(() => document.activeElement.getAttribute("aria-label")), "🙂 slightly smiling face");
  strictEqual(await web.page.$eval(".rxg", (g) => [g.getAttribute("role"), g.querySelector("[role=row] > [role=gridcell] > button") !== null].join()), "grid,true");
  await web.page.keyboard.press("Escape");
  strictEqual(await picker(), null);
  strictEqual(await web.page.evaluate(() => document.activeElement.getAttribute("aria-label")), "Add reaction");
  await web.page.click(".rxa");
  await web.page.click(".rxq .rxk.mine");
  deepStrictEqual([await picker(), await sent()], [null, []]);
});

test("the picker is a bottom sheet at 390, and opens from a right-click, a 500 ms press once let go, and the menu's Add reaction…", async () => {
  await drawn([fixture("message-reactions")], { width: 390, height: 844 });
  await web.page.click(".msg > .mb", { button: "right" });
  const p = await picker();
  deepStrictEqual([p.rect[0], p.rect[2], p.rect[3]], [0, 390, 844]);
  await web.page.keyboard.press("Escape");
  await web.page.clock.install({ time: 0 });
  await web.page.clock.pauseAt(1000);
  const box = await web.page.$eval(".msg > .mb", (m) => { const r = m.getBoundingClientRect(); return [r.left + 10, r.top + 10]; });
  await web.page.mouse.move(box[0], box[1]);
  await web.page.mouse.down();
  await web.page.clock.runFor(499);
  strictEqual(await picker(), null);
  await web.page.clock.runFor(1);
  strictEqual(await picker(), null);
  await web.page.mouse.up();
  strictEqual((await picker())?.open, true);
  await web.page.keyboard.press("Escape");
  await web.page.click(".mmo");
  deepStrictEqual(await web.page.$$eval(".mnu [role=menuitem]", (xs) => xs.map((x) => x.textContent)), ["Add reaction…", "Reply", "Copy"]);
  await web.page.click(".mnu .mnf");
  strictEqual((await picker())?.open, true);
});

test("a rising count pops by transform and opacity only, a new chip only fades under reduced motion, and the shimmer sheen stops", async () => {
  const anim = (sel) => web.page.$eval(sel, (x) => getComputedStyle(x).animationName);
  await drawn([fixture("message-reactions"), fixture("message-working")]);
  await web.page.click(".rxc:nth-child(2)");
  deepStrictEqual([await anim(".rxc.up > .rxpill"), await anim(".msw")], ["rx-up", "msh-win"]);
  await web.page.emulateMedia({ reducedMotion: "reduce" });
  await drawn([fixture("message-reactions"), fixture("message-working")]);
  await web.page.click(".rxc:nth-child(2)");
  deepStrictEqual([await anim(".rxc.up > .rxpill"), await web.page.$eval(".msw", (x) => getComputedStyle(x).display)], ["none", "none"]);
  await web.page.emulateMedia({ reducedMotion: "no-preference" });
});

test("a one-line group bubble is its text's line plus the bubble's padding, with no text margin inside it", async () => {
  await drawn([merged(fixture("message-group"), { blocks: [{ type: "text", id: "group-t", markdown: "Morning! Clean tokens are up on staging." }] })]);
  const got = await web.page.$eval(".msg.grp > .mb", (b) => {
    const t = b.firstElementChild;
    const s = getComputedStyle(b);
    return Math.round(b.getBoundingClientRect().height - t.getBoundingClientRect().height - parseFloat(s.paddingTop) - parseFloat(s.paddingBottom));
  });
  strictEqual(got, 0);
});

test("a default-look owner message omits avatar and head and places its files and time after its bubble", () => {
  const e = render(fixture("message-owner"), ctx());
  strictEqual(e.getAttribute("data-variant"), "owner");
  strictEqual(part(e, "mav"), undefined);
  strictEqual(part(e, "mh"), undefined);
  deepStrictEqual(e.children.map((c) => c.className.split(" ")[0]), ["mb", "mf", "mt"]);
  strictEqual(text(part(e, "mt")), "14:35");
  const filesOnly = render({ ...fixture("message-owner"), blocks: [] }, ctx());
  deepStrictEqual(filesOnly.children.map((c) => c.className.split(" ")[0]), ["mb", "mf", "mt"]);
});

test("an owner message draws right-aligned in an accent-tinted bubble with trailing files and time at 390 and 1440", async () => {
  for (const size of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
    await drawn([...fixture("screen-chat").blocks, fixture("message-owner")], size);
    await web.page.evaluate(() => {
      document.documentElement.style.setProperty("--l", "#2563eb");
      document.documentElement.style.setProperty("--radius", "8px");
    });
    await assertOwnerMessage(web.page, size.width);
  }
});
