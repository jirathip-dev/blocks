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
  strictEqual(r.pills[3].color, r.tokens.a, "warn pill uses --a");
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
