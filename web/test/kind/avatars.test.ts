import { deepStrictEqual, ok, strictEqual } from "node:assert/strict";
import { test } from "node:test";
import { said, stack } from "../../src/core/stack.ts";
import { defaultStyle } from "../../src/gen/schemes.ts";
import { fixture, open } from "./webkit.ts";

const web = open({ width: 390, height: 900 });
const people = (...names) => ({ avatars: names.map((name) => ({ name })) });

test("a stack shows every face up to its limit, else the limit less one and +N; it reads as one name in English and Thai", () => {
  strictEqual(said(people("Ana", "Ben")), "Ana and Ben");
  strictEqual(said(people("Ana", "Ben", "Chai")), "Ana, Ben and Chai");
  strictEqual(said(people("Ana", "Ben", "Chai", "Dao", "Eve", "Fah")), "Ana, Ben and 4 more");
  strictEqual(said({ ...people("Ana", "Ben"), count: 240 }), "Ana, Ben and 238 more");
  strictEqual(said(people("Ana", "Ben", "Chai", "Dao"), true), "Ana, Ben และอีก 2 คน");
  deepStrictEqual(stack({ ...people("Ana", "Ben", "Chai", "Dao"), limit: 4 }).more, null);
});

const draw = (blocks, screen = "s") =>
  web.page.evaluate(
    ([blocks, screen]) => {
      const B = window.B;
      window.sent = [];
      const ctx = { screen, act: async (a) => (window.sent.push(a.action), true), tap: (t) => window.sent.push(t), open: new Set(), theme: B.plain, store: { get: () => null, put: () => {} } };
      document.getElementById("root").replaceChildren(B.render({ type: "screen", id: screen, blocks }, ctx));
    },
    [blocks, screen],
  );

test("a row's stack of six is one image named for all of them, its faces hidden, two letters and +4 drawn at 36 px", async () => {
  await draw([fixture("row-peek")]);
  const r = await web.page.evaluate(() => {
    const s = document.querySelector(".b-row .b-stack");
    return {
      role: s.getAttribute("role"),
      name: s.getAttribute("aria-label"),
      faces: [...s.children].map((f) => [f.textContent, f.getAttribute("aria-hidden"), Math.round(f.getBoundingClientRect().width)]),
    };
  });
  strictEqual(r.role, "img");
  strictEqual(r.name, "Ana, Ben and 4 more");
  deepStrictEqual(r.faces, [["A", "true", 36], ["B", "true", 36], ["+4", "true", 36]]);
});

test("a screen's header draws its stack before the title", async () => {
  await web.page.evaluate((b) => {
    const B = window.B;
    const ctx = { screen: "six", act: async () => true, tap: () => {}, open: new Set(), theme: B.plain, store: { get: () => null, put: () => {} } };
    document.getElementById("root").replaceChildren(B.render(b, ctx));
  }, fixture("screen-six"));
  const r = await web.page.evaluate(() => {
    const s = document.querySelector(".tabh .b-stack");
    return { name: s.getAttribute("aria-label"), before: s.nextElementSibling.classList.contains("b-screen__title"), size: Math.round(s.firstElementChild.getBoundingClientRect().width) };
  });
  deepStrictEqual(r, { name: "Ana, Ben and 4 more", before: true, size: 28 });
});

test("rows of a list start their titles in one column after the widest stack", async () => {
  const row = (id, n) => ({ type: "row", id, title: id, figure: people(..."ABCDEF".slice(0, n).split("")) });
  await draw([{ type: "list", id: "l", rows: [row("one", 1), row("two", 2), row("six", 6)] }]);
  const xs = await web.page.evaluate(() => [...document.querySelectorAll(".b-row__title")].map((t) => Math.round(t.getBoundingClientRect().left)));
  strictEqual(new Set(xs).size, 1, `${xs}`);
});

test("a top row lays its tiles side by side, each a named button at least 44 px that posts its tap", async () => {
  await draw([fixture("list-across")]);
  const r = await web.page.evaluate(() =>
    [...document.querySelectorAll(".list.across > .row")].map((t) => {
      const b = t.getBoundingClientRect();
      return { role: t.getAttribute("role"), name: `${t.getAttribute("aria-label")}, ${t.getAttribute("aria-description")}`, top: Math.round(b.top), w: b.width, h: b.height };
    }),
  );
  strictEqual(r.length, 6);
  strictEqual(new Set(r.map((t) => t.top)).size, 1, "one line");
  ok(r.every((t) => t.role === "button" && t.w >= 44 && t.h >= 44), JSON.stringify(r));
  strictEqual(r[1].name, "Ana, 2 unread");
  await web.page.click('.list.across > .row[data-id="t-ana"]');
  deepStrictEqual(await web.page.evaluate(() => window.sent), [{ action: "open-t-ana" }]);
});

const arriving = () => web.page.evaluate(() => [...document.querySelectorAll("[data-arriving]")].map((e) => e.dataset.arriving));

test("an arriving face plays once: playing on the first draw, done on a redraw, and again once it was cleared and set", async () => {
  const nori = (on) => ({ type: "list", id: "l", rows: [{ type: "row", id: "n", title: "Nori", figure: { avatars: [{ name: "Nori", arriving: on }] } }] });
  const msg = { ...fixture("message-arriving") };
  await draw([nori(true), msg], "arrive");
  deepStrictEqual(await arriving(), ["playing", "playing"]);
  await draw([nori(true), msg], "arrive");
  deepStrictEqual(await arriving(), ["done", "done"]);
  await draw([nori(false), { ...msg, arriving: false }], "arrive");
  deepStrictEqual(await arriving(), []);
  await draw([nori(true), msg], "arrive");
  deepStrictEqual(await arriving(), ["playing", "playing"]);
});

test("an arriving face starts as an empty slot, no letter showing, that fades to the face on opacity alone, with or without reduced motion", async () => {
  const slot = (screen) =>
    web.page.evaluate((b) => {
      for (const [k, v] of Object.entries(b.style)) document.documentElement.style.setProperty(k, v);
      const B = window.B;
      const ctx = { screen: b.id, act: async () => true, tap: () => {}, open: new Set(), theme: B.plain, store: { get: () => null, put: () => {} } };
      document.getElementById("root").replaceChildren(B.render({ type: "screen", id: b.id, blocks: [b.m, { type: "list", id: "l", rows: [{ type: "row", id: "n", title: "Nori", figure: { avatars: [{ name: "Nori", arriving: true }] } }] }] }, ctx));
      return [...document.querySelectorAll("[data-arriving=playing]")].map((e) => {
        for (const a of e.getAnimations({ subtree: true })) {
          a.pause();
          a.currentTime = 0;
        }
        const s = getComputedStyle(e);
        const after = getComputedStyle(e, "::after");
        return [s.animationName, s.opacity, after.animationName, after.opacity, after.backgroundColor];
      });
    }, { id: screen, m: fixture("message-arriving"), style: defaultStyle });
  const card = await web.page.evaluate(() => {
    const x = document.createElement("i");
    x.style.color = "var(--card)";
    document.body.append(x);
    const c = getComputedStyle(x).color;
    x.remove();
    return c;
  });
  const want = ["none", "1", "b-slot", "1", card];
  deepStrictEqual(await slot("fade"), [want, want]);
  await web.page.emulateMedia({ reducedMotion: "reduce" });
  deepStrictEqual(await slot("fade2"), [want, want]);
  await web.page.emulateMedia({ reducedMotion: "no-preference" });
});

const peek = () =>
  web.page.evaluate(() => {
    const d = document.querySelector("dialog.pk[open]");
    return d && { open: d.open, preview: d.querySelector(".pkp").getAttribute("aria-label"), body: d.querySelector(".pkb").textContent, menu: [...d.querySelectorAll(".pkm [role=menuitem]")].map((x) => x.textContent), blur: [...d.parentElement.children].filter((e) => e !== d).map((e) => getComputedStyle(e).filter).join() };
  });

test("a right-click on a row with a peek lifts its recent messages above its menu over a blurred screen; a tap on the preview sends the row's tap and closes", async () => {
  await draw([{ type: "list", id: "l", rows: [fixture("row-peek")] }]);
  strictEqual(await peek(), null, "closed at rest");
  await web.page.click(".b-row[data-peek]", { button: "right" });
  const p = await peek();
  ok(p.open);
  strictEqual(p.preview, "Open Design crit");
  ok(p.body.includes("Pushed the new header.") && p.body.includes("Looks good on the phone."), p.body);
  deepStrictEqual(p.menu, ["Mark unread", "Pin", "Rename", "Hide"]);
  ok(String(p.blur).includes("blur"), String(p.blur));
  await web.page.click("dialog.pk .pkp");
  strictEqual(await peek(), null, "closed after the pick");
  deepStrictEqual(await web.page.evaluate(() => window.sent), [{ action: "open-crit" }]);
  strictEqual(await web.page.evaluate(() => document.activeElement.dataset.id), "peek", "focus back on the row");
});

test("a held top-row face lifts its peek at the tile, outside the top row, with a 28 px face over a blurred screen", async () => {
  const ana = { type: "row", id: "t-ana", title: "Ana", tap: { action: "open-ana" }, figure: people("Ana"), peek: fixture("row-peek").peek, menu: [{ label: "Pin", action: "pin" }] };
  await draw([{ type: "list", id: "top", across: true, rows: [ana] }]);
  await web.page.click('.list.across > .row[data-id="t-ana"]', { button: "right" });
  const r = await web.page.evaluate(() => {
    const d = document.querySelector("dialog.pk[open]");
    const tile = document.querySelector('[data-id="t-ana"]').getBoundingClientRect();
    return { inside: !!d.closest(".list"), face: d.querySelector(".pkh .b-avatar").offsetWidth, near: Math.abs(d.getBoundingClientRect().left - tile.left) <= 16, blur: getComputedStyle(document.querySelector(".list.across")).filter };
  });
  deepStrictEqual(r, { inside: false, face: 28, near: true, blur: "blur(12px)" });
  await web.page.keyboard.press("Escape");
});

test("a top-row tile shows a one-character badge as a 12 px dot and a longer one as a pill; a row with a stack is at least 44 px", async () => {
  const tile = (id, text) => ({ type: "row", id, title: id, tap: { action: id }, badge: { text }, figure: people("Ana") });
  await draw([{ type: "list", id: "top", across: true, rows: [tile("one", "2"), tile("many", "12")] }, { type: "list", id: "l", rows: [{ type: "row", id: "r", title: "r", figure: people("Ana", "Ben") }] }]);
  const r = await web.page.evaluate(() => {
    const b = (id) => document.querySelector(`[data-id="${id}"] .b-row__badge`).getBoundingClientRect();
    return { one: [b("one").width, b("one").height], many: b("many").width > b("many").height, row: document.querySelector('[data-id="r"]').getBoundingClientRect().height >= 44 };
  });
  deepStrictEqual(r, { one: [12, 12], many: true, row: true });
});

test("Shift+F10 on a focused row opens the peek, a menu item sends its action and closes it, and Escape closes it", async () => {
  await draw([{ type: "list", id: "l", rows: [fixture("row-peek")] }]);
  await web.page.focus(".b-row[data-peek]");
  await web.page.keyboard.press("Shift+F10");
  ok((await peek()).open);
  await web.page.click("dialog.pk .pkm [role=menuitem] >> text=Pin");
  strictEqual(await peek(), null);
  deepStrictEqual(await web.page.evaluate(() => window.sent), ["pin-crit"]);
  await web.page.focus(".b-row[data-peek]");
  await web.page.keyboard.press("ContextMenu");
  ok((await peek()).open);
  await web.page.keyboard.press("Escape");
  strictEqual(await peek(), null);
});

test("a row with a menu and no peek keeps its menu button and opens nothing on a right-click", async () => {
  const { peek: _, ...plain } = fixture("row-peek");
  await draw([{ type: "list", id: "l", rows: [plain] }]);
  await web.page.click(".b-row", { button: "right" });
  strictEqual(await peek(), null);
  ok(await web.page.evaluate(() => !!document.querySelector(".b-row__trail .mnb")));
});

test("a screen's title bar at 390 keeps back, a six-face stack, the title and an action on one line", async () => {
  const tops = await web.page.evaluate(() => {
    const B = window.B;
    const ctx = { screen: "bar", act: async () => true, tap: () => {}, open: new Set(), theme: B.plain, store: { get: () => null, put: () => {} } };
    const avatars = ["Ana", "Ben", "Chai", "Dao", "Eli", "Fon"].map((name) => ({ name }));
    document.getElementById("root").replaceChildren(B.render({ type: "screen", id: "bar", title: "Launch team planning", back: "Chats", actions: [{ label: "Call", action: "call" }], figure: { avatars }, blocks: [] }, ctx));
    return [...document.querySelector(".tabh").children].map((e) => Math.round(e.getBoundingClientRect().top + e.getBoundingClientRect().height / 2));
  });
  strictEqual(tops.length, 4);
  ok(Math.max(...tops) - Math.min(...tops) <= 2, String(tops));
});

test("a top row keeps its gap and its space above and below under a look that zeroes a list's gap and padding", async () => {
  const ana = { type: "row", id: "t-ana", title: "Ana", tap: { action: "open-ana" }, figure: people("Ana") };
  await draw([{ type: "list", id: "top", across: true, rows: [ana, { ...ana, id: "t-ben", title: "Ben" }] }]);
  const r = await web.page.evaluate(() => {
    const look = Object.assign(document.createElement("style"), { textContent: ".list{gap:0;padding:0}" });
    document.head.append(look);
    const s = (v) => {
      const x = document.createElement("i");
      x.style.width = `var(${v})`;
      x.style.display = "block";
      document.body.append(x);
      const w = x.getBoundingClientRect().width;
      x.remove();
      return w;
    };
    const l = getComputedStyle(document.querySelector(".list.across"));
    const [a, b] = [...document.querySelectorAll(".list.across > .row")].map((e) => e.getBoundingClientRect());
    look.remove();
    return { gap: b.left - a.right === s("--s1"), top: parseFloat(l.paddingTop) === s("--s2"), bottom: parseFloat(l.paddingBottom) === s("--s3") };
  });
  deepStrictEqual(r, { gap: true, top: true, bottom: true });
});

test("after a long press lifts the peek, a tap on the preview still sends the row's tap; the menu keeps sentence case and only a keyboard open rings the preview", async () => {
  await web.page.clock.install();
  await draw([{ type: "list", id: "l", rows: [fixture("row-peek")] }]);
  const r = await web.page.locator(".b-row[data-peek]").boundingBox();
  await web.page.mouse.move(r.x + r.width / 2, r.y + r.height / 2);
  await web.page.mouse.down();
  await web.page.clock.runFor(500);
  await web.page.mouse.up();
  await web.page.clock.runFor(10);
  const look = () => web.page.evaluate(() => ({ ring: getComputedStyle(document.querySelector("dialog.pk .pkp")).outlineStyle, case: getComputedStyle(document.querySelector("dialog.pk .pkm [role=menuitem]")).textTransform }));
  deepStrictEqual(await look(), { ring: "none", case: "none" });
  await web.page.click("dialog.pk .pkp");
  strictEqual(await peek(), null);
  deepStrictEqual(await web.page.evaluate(() => window.sent), [{ action: "open-crit" }]);
  await web.page.focus(".b-row[data-peek]");
  await web.page.keyboard.press("Shift+F10");
  deepStrictEqual(await look(), { ring: "solid", case: "none" });
  await web.page.keyboard.press("Escape");
});

test("a stack's face takes the sender colour a group message from the same name gets, and +N stays neutral", async () => {
  await draw([
    { type: "message", id: "m", role: "agent", name: "Ana", look: "group", blocks: [{ type: "text", id: "t", parts: [{ part: "para", spans: [{ text: "Hi" }] }] }] },
    { type: "row", id: "r", title: "Crit", figure: people("Ana", "Ben", "Chai", "Dao") },
  ]);
  const r = await web.page.evaluate(() => {
    const bg = (e) => getComputedStyle(e).backgroundColor;
    const [ana, ben, more] = document.querySelectorAll(".b-row .b-avatar");
    return { msg: bg(document.querySelector(".gav")), ana: bg(ana), ben: bg(ben), more: bg(more), line: getComputedStyle(more).getPropertyValue("--line").trim() };
  });
  strictEqual(r.ana, r.msg);
  ok(r.ben !== r.ana && r.ben !== r.more, JSON.stringify(r));
  ok(r.more !== r.msg, JSON.stringify(r));
});

test("a top-row tile with a menu and no peek opens that menu alone on a right-click, Shift+F10 or a long press, and a long press sends no tap", async () => {
  await web.page.clock.install();
  const nori = { type: "row", id: "t-nori", title: "Nori", tap: { action: "open-nori" }, figure: people("Nori"), menu: [{ label: "Mark unread", action: "unread" }, { label: "Hide", action: "hide" }] };
  await draw([{ type: "list", id: "top", across: true, rows: [nori] }]);
  const tile = '.list.across > .row[data-id="t-nori"]';
  const lifted = () =>
    web.page.evaluate(() => {
      const d = document.querySelector("dialog.pk[open]");
      return d && { preview: !!d.querySelector(".pkp"), menu: [...d.querySelectorAll(".pkm [role=menuitem]")].map((x) => x.textContent), focus: document.activeElement.textContent };
    });
  const shown = { preview: false, menu: ["Mark unread", "Hide"], focus: "Mark unread" };
  await web.page.click(tile, { button: "right" });
  deepStrictEqual(await lifted(), shown);
  await web.page.keyboard.press("Escape");
  strictEqual(await lifted(), null);
  await web.page.focus(tile);
  await web.page.keyboard.press("Shift+F10");
  deepStrictEqual(await lifted(), shown);
  await web.page.click("dialog.pk .pkm [role=menuitem] >> text=Hide");
  strictEqual(await lifted(), null);
  const r = await web.page.locator(tile).boundingBox();
  await web.page.mouse.move(r.x + r.width / 2, r.y + r.height / 2);
  await web.page.mouse.down();
  await web.page.clock.runFor(500);
  await web.page.mouse.up();
  await web.page.clock.runFor(10);
  deepStrictEqual(await lifted(), shown);
  await web.page.keyboard.press("Escape");
  deepStrictEqual(await web.page.evaluate(() => window.sent), ["hide"]);
});
