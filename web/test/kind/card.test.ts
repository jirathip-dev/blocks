import { deepStrictEqual, notStrictEqual, ok, strictEqual } from "node:assert/strict";
import { test } from "node:test";
import { open } from "./webkit.ts";

const web = open({ width: 390, height: 900 });

const pipeline = {
  type: "card",
  id: "deal",
  dot: "ok",
  title: "ACME Conveyor Line",
  tone: "bad",
  avatars: ["JK", "AL"],
  badges: [
    { text: "Quoted", tone: "info" },
    { text: "CR-2611-09", mono: true },
    { text: "SC", tone: "ok", glyph: "✓" },
    { text: "QU", tone: "warn", glyph: "⏳" },
    { text: "JO", tone: "bad", glyph: "✕" },
    { text: "Costing", glyph: "📄" },
    { text: "Technical", glyph: "🔧" },
  ],
  subtitle: "Overdue by 3 days",
};

const probeTokens = () =>
  web.page.evaluate(() => {
    const probe = (prop, token) => {
      const el = document.createElement("i");
      el.style[prop] = `var(${token})`;
      document.body.append(el);
      const val = getComputedStyle(el)[prop];
      el.remove();
      return val;
    };
    return {
      card: probe("backgroundColor", "--card"),
      edge: probe("borderTopColor", "--edge"),
      r: probe("borderTopColor", "--r"),
      g: probe("backgroundColor", "--g"),
      c: probe("color", "--c"),
      a: probe("color", "--a"),
      mute: probe("color", "--mute"),
      fkA: probe("color", "--fk-a"),
    };
  });

const mountCard = (block, width) =>
  web.page.evaluate(
    ([block, width]) => {
      const B = window.B;
      const ctx = { screen: "s", act: async () => true, tap: () => {}, open: new Set(), theme: B.plain, store: { get: () => null, put: () => {} } };
      const root = document.getElementById("root");
      root.style.width = `${width}px`;
      root.replaceChildren(B.render({ type: "screen", id: "s", blocks: [block] }, ctx));
      const card = root.querySelector(".card");
      const r = card.getBoundingClientRect();
      const cs = getComputedStyle(card);
      return {
        cardBox: { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height },
        cardBg: cs.backgroundColor,
        cardBorders: [cs.borderTopColor, cs.borderRightColor, cs.borderBottomColor, cs.borderLeftColor],
        cardShadow: cs.boxShadow,
      };
    },
    [block, width],
  );

const readParts = () =>
  web.page.evaluate(() => {
    const card = document.getElementById("root").querySelector(".card");
    const box = (e) => {
      const r = e.getBoundingClientRect();
      return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height };
    };
    const dot = card.querySelector(".b-card__dot");
    const title = card.querySelector(".b-card__title");
    const badgesRow = card.querySelector(".b-card__badges");
    const avs = [...card.querySelectorAll(".b-card__avatar")];
    const pills = [...card.querySelectorAll(".b-card__badges .b-card__badge")];
    return {
      dot: dot ? { ariaHidden: dot.getAttribute("aria-hidden"), bg: getComputedStyle(dot).backgroundColor, box: box(dot) } : null,
      titleBox: title ? box(title) : null,
      avatars: avs.map((e) => ({ text: e.textContent, box: box(e), radius: getComputedStyle(e).borderRadius })),
      badgesBox: badgesRow ? box(badgesRow) : null,
      pills: pills.map((e) => ({
        text: e.textContent,
        glyph: e.querySelector(".tgg")?.textContent ?? null,
        glyphHidden: e.querySelector(".tgg")?.getAttribute("aria-hidden") ?? null,
        mono: e.classList.contains("mono"),
        font: getComputedStyle(e).fontFamily,
        color: getComputedStyle(e).color,
        box: box(e),
      })),
    };
  });

const draw = async (block, width = 360) => {
  const card = await mountCard(block, width);
  return { ...card, tokens: await probeTokens(), ...(await readParts()) };
};

test("a card draws its phase dot before the title, initials circles pushed right, and a wrapping row of toned/mono/glyph badges below", async () => {
  const r = await draw(pipeline, 260);
  ok(r.dot, "dot drawn");
  strictEqual(r.dot.ariaHidden, "true");
  strictEqual(r.dot.bg, r.tokens.g, "ok dot uses --g");
  ok(r.dot.box.width >= 6 && r.dot.box.height >= 6);
  ok(r.dot.box.right <= r.titleBox.left + 1, "dot sits before the title");
  ok(Math.abs(r.dot.box.top + r.dot.box.height / 2 - (r.titleBox.top + r.titleBox.height / 2)) < 4, "dot aligns with title");

  deepStrictEqual(r.avatars.map((a) => a.text), ["JK", "AL"]);
  ok(r.avatars[0].box.left >= r.titleBox.right, "avatars sit after the title");
  ok(r.avatars[1].box.right > r.cardBox.left + r.cardBox.width * 0.7, "avatars are pushed to the right");
  ok(parseFloat(r.avatars[0].radius) >= 10, "avatars are circular");

  ok(r.badgesBox.top >= r.titleBox.bottom - 1, "badges row sits under the title");
  strictEqual(r.pills.length, 7);
  strictEqual(r.pills[0].text, "Quoted");
  strictEqual(r.pills[0].color, r.tokens.c, "info pill uses --c");
  strictEqual(r.pills[1].mono, true);
  notStrictEqual(r.pills[1].font, r.pills[0].font, "mono pill uses a monospace face");
  strictEqual(r.pills[2].glyph, "✓");
  strictEqual(r.pills[2].glyphHidden, "true");
  strictEqual(r.pills[3].glyph, "⏳", "explicit glyph overrides warn default");
  strictEqual(r.pills[3].color, r.tokens.fkA, "warn pill uses --fk-a");
  strictEqual(r.pills[4].glyph, "✕", "explicit glyph overrides bad default");
  strictEqual(r.pills[5].glyph, "📄");
  strictEqual(r.pills[6].glyph, "🔧");

  const lines = new Set(r.pills.map((p) => Math.round(p.box.top)));
  ok(lines.size >= 2, `badges wrap onto multiple lines at 260px: ${[...lines]}`);
  ok(r.pills.every((p) => p.box.right <= r.cardBox.right + 1), "badges stay inside the card");
});

test("card.tone bad colours all four border edges in --r and adds a faint danger wash distinct from a plain card", async () => {
  const bad = await draw({ type: "card", id: "b", title: "Overdue", tone: "bad" });
  const plain = await draw({ type: "card", id: "p", title: "Normal" });

  deepStrictEqual(bad.cardBorders, [bad.tokens.r, bad.tokens.r, bad.tokens.r, bad.tokens.r], "all four borders are --r");
  deepStrictEqual(plain.cardBorders, [plain.tokens.edge, plain.tokens.edge, plain.tokens.edge, plain.tokens.edge], "plain card keeps --edge");
  strictEqual(plain.cardBg, plain.tokens.card, "plain card keeps --card fill");
  notStrictEqual(bad.cardBg, plain.cardBg, "bad card adds a faint wash over --card");
  strictEqual(plain.dot, null);
  strictEqual(plain.avatars.length, 0);
  strictEqual(plain.pills.length, 0);
});

test("card.tone ok, info, mute and warn each draw a 3px left edge in their tone colour; a plain card draws none", async () => {
  const plain = await draw({ type: "card", id: "p", title: "Normal" });
  strictEqual(plain.cardShadow, "none", "plain card has no edge");
  const want = { ok: "g", info: "c", mute: "mute", warn: "a" };
  for (const [tone, token] of Object.entries(want)) {
    const r = await draw({ type: "card", id: tone, title: tone, tone });
    strictEqual(r.cardShadow, `${r.tokens[token]} 3px 0px 0px 0px inset`, `${tone} card edge is --${token}`);
  }
});

const makeCrewCard = (buttonsAt = "") => ({
  type: "card",
  id: "crew",
  title: "Crew",
  ...(buttonsAt ? { buttons_at: buttonsAt } : {}),
  menu: [{ label: "Export", action: "crew.export" }],
  buttons: [
    { type: "button", id: "planner", label: "Planner crew", action: "crew.planner" },
    { type: "button", id: "team", label: "Team", action: "crew.team" },
    { type: "button", id: "pick", label: "Pick people", action: "crew.pick" },
  ],
  blocks: [{ type: "row", id: "m1", title: "Somchai", value: "Lead" }],
});

const measureActions = async (block, width) => {
  await web.page.setViewportSize({ width, height: 900 });
  return web.page.evaluate(
    ([block, width]) => {
      const B = window.B;
      const sent = [];
      const ctx = {
        screen: "s",
        act: async (a) => {
          sent.push(a.action);
          return true;
        },
        tap: () => {},
        open: new Set(),
        theme: B.plain,
        store: { get: () => null, put: () => {} },
      };
      const root = document.getElementById("root");
      root.style.width = `${width}px`;
      root.replaceChildren(B.render({ type: "screen", id: "s", blocks: [block] }, ctx));
      const box = (e) => {
        const r = e.getBoundingClientRect();
        return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height };
      };
      const card = root.querySelector(".card");
      const head = card.querySelector(".ch");
      const title = card.querySelector(".b-card__title");
      const actions = card.querySelector(".b-card__actions");
      const menu = card.querySelector(".ch > .mnb");
      const row = card.querySelector('[data-id="m1"]');
      const btns = [...actions.querySelectorAll("button")];
      btns[0].click();
      return {
        inHead: head.contains(actions),
        cardBox: box(card),
        titleBox: box(title),
        menuBox: menu ? box(menu) : null,
        rowBox: box(row),
        btns: btns.map((b) => ({ text: b.textContent, box: box(b) })),
        sent,
      };
    },
    [block, width],
  );
};

test("card buttons_at header places buttons beside the title at 1440, wraps under it above blocks at 390 with 44 px targets, and defaults to footer", async () => {
  const wide = await measureActions(makeCrewCard("header"), 1440);
  strictEqual(wide.inHead, true);
  ok(wide.btns[0].box.left >= wide.titleBox.right, "buttons sit after title at 1440");
  ok(Math.abs(wide.btns[0].box.top + wide.btns[0].box.height / 2 - (wide.titleBox.top + wide.titleBox.height / 2)) < 8, "buttons align with title at 1440");
  ok(wide.btns.every((b) => b.box.bottom <= wide.rowBox.top + 1), "header buttons stay above blocks at 1440");
  deepStrictEqual(wide.sent, ["crew.planner"]);

  const phone = await measureActions(makeCrewCard("header"), 390);
  strictEqual(phone.inHead, true);
  ok(phone.menuBox && phone.menuBox.left >= phone.titleBox.right && Math.abs(phone.menuBox.top - phone.titleBox.top) < 20, "menu stays beside title at 390");
  for (const b of phone.btns) {
    ok(b.box.top >= phone.titleBox.bottom - 1, `${b.text} wraps under title at 390`);
    ok(b.box.bottom <= phone.rowBox.top + 1, `${b.text} stays above blocks at 390`);
    ok(b.box.right <= phone.cardBox.right + 1, `${b.text} stays inside card at 390`);
    ok(b.box.width >= 44 && b.box.height >= 44, `${b.text} tap target >= 44px at 390: ${b.box.width}x${b.box.height}`);
  }
  deepStrictEqual(phone.sent, ["crew.planner"]);

  const footer = await measureActions(makeCrewCard(), 1440);
  strictEqual(footer.inHead, false);
  ok(footer.btns.every((b) => b.box.top >= footer.rowBox.bottom - 1), "default buttons stay in footer below blocks");

  await web.page.setViewportSize({ width: 390, height: 900 });
});

test("a card opens its sheet from its title, keyboard and background without stealing a nested action", async () => {
  const p = web.page;
  await p.evaluate(() => {
    const root = document.getElementById("root");
    const tap = (t) => (root.dataset.calls = (root.dataset.calls ?? "") + t.sheet);
    const ctx = { screen: "s", act: async () => true, tap, open: new Set(), theme: window.B.plain, store: { get: () => null, put: () => {} } };
    const card = { type: "card", id: "task", title: "Deliver", subtitle: "Queued", tap: { sheet: "/history" }, buttons: [{ type: "button", label: "Edit", tap: { sheet: "/edit" } }] };
    root.replaceChildren(window.B.render({ type: "screen", id: "s", blocks: [card] }, ctx));
  });
  await p.getByText("Deliver", { exact: true }).click();
  await p.getByRole("button", { name: "Deliver" }).press("Enter");
  await p.getByText("Queued", { exact: true }).click();
  await p.getByRole("button", { name: "Edit" }).click();
  strictEqual(await p.locator("#root").getAttribute("data-calls"), "/history/history/history/edit");
});
