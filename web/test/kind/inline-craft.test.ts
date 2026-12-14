import { deepStrictEqual, ok, strictEqual } from "node:assert/strict";
import { test } from "node:test";
import { affixParts, kbdAriaLabel, kbdAriaShortcuts, kbdKey } from "../../src/core/keys.ts";
import { open } from "./webkit.ts";

const web = open({ width: 1440, height: 900 });

const mount = (blocks: unknown[], width = 1440) =>
  web.page.evaluate(
    ([blocks, width]) => {
      const B = window.B;
      const sent: unknown[] = [];
      const root = document.getElementById("root");
      if (!root) throw new Error("missing #root");
      const ctx = {
        screen: "s",
        act: async (payload: unknown) => {
          sent.push(payload);
          root.dataset["sent"] = JSON.stringify(sent);
          return true;
        },
        tap: () => {},
        open: new Set(),
        theme: B.plain,
        store: { get: () => null, put: () => {} },
      };
      root.dataset["sent"] = "[]";
      root.style.width = `${width}px`;
      const screen = { type: "screen", id: "s", blocks };
      root.replaceChildren(B.render(screen, ctx));
      B.behave(root, () => screen)();
    },
    [blocks, width],
  );

test("kbd helpers resolve mod per platform and build ARIA shortcut and label text", () => {
  strictEqual(kbdKey("mod", true), "⌘");
  strictEqual(kbdKey("mod", false), "Ctrl");
  strictEqual(kbdKey("K", true), "K");
  strictEqual(kbdAriaShortcuts(["mod", "⇧", "Enter"], true), "Meta+Shift+Enter");
  strictEqual(kbdAriaShortcuts(["mod", "K"], false), "Control+K");
  strictEqual(kbdAriaLabel(["mod", "⇧", "↩"], true), "Command Shift Return");
  strictEqual(kbdAriaLabel(["mod", "Esc"], false), "Control Escape");
  deepStrictEqual(affixParts("https://"), { text: "https://" });
  deepStrictEqual(affixParts({ icon: "search" }), { icon: "search" });
  deepStrictEqual(affixParts({ kbd: ["mod", "K"] }), { kbd: ["mod", "K"] });
  strictEqual(affixParts(""), null);
  strictEqual(affixParts(null), null);
  strictEqual(affixParts(), null);
});

const splitButtons = [
  {
    type: "button",
    id: "split",
    label: "Merge",
    style: "primary",
    action: "merge",
    kbd: ["mod", "Enter"],
    menu: [
      { label: "Squash", action: "squash", kbd: ["mod", "⇧", "Enter"] },
      { label: "Rebase", action: "rebase" },
    ],
  },
  {
    type: "button",
    id: "split-off",
    label: "Locked merge",
    style: "primary",
    action: "merge-locked",
    enabled: false,
    menu: [{ label: "Squash", action: "squash-locked" }],
  },
];

test("button renders icon, kbd keycaps, pressed state, and menu dropdown chevron", async () => {
  await mount([
    { type: "button", id: "deploy", label: "Deploy", style: "primary", action: "deploy", icon: "send", kbd: ["mod", "Enter"], pressed: true },
    { type: "button", id: "exp", label: "Export", menu: [{ label: "CSV", action: "csv" }] },
  ]);

  const info = await web.page.evaluate(() => {
    const deploy = document.querySelector<HTMLElement>('[data-id="deploy"]');
    const exp = document.querySelector<HTMLElement>('[data-id="exp"]');
    if (!deploy || !exp) throw new Error("missing buttons");
    return {
      deployPressed: deploy.getAttribute("aria-pressed"),
      deployShortcuts: deploy.getAttribute("aria-keyshortcuts"),
      deployHasIcon: Boolean(deploy.querySelector("svg.b-ic")),
      deployCaps: [...deploy.querySelectorAll(".b-kbd")].map((e) => e.textContent),
      expPopup: exp.getAttribute("aria-haspopup"),
      expChevron: Boolean(exp.querySelector("svg.b-ic")),
    };
  });

  strictEqual(info.deployPressed, "true");
  strictEqual(info.deployShortcuts, "Meta+Enter");
  strictEqual(info.deployHasIcon, true);
  deepStrictEqual(info.deployCaps, ["⌘", "Enter"]);
  strictEqual(info.expPopup, "menu");
  strictEqual(info.expChevron, true);
});

test("split button renders a connected group with a labelled menu trigger and both halves disabled together", async () => {
  await mount(splitButtons);

  const info = await web.page.evaluate(() => {
    const split = document.querySelector<HTMLElement>('[data-id="split"]');
    const splitOff = document.querySelector<HTMLElement>('[data-id="split-off"]');
    if (!split || !splitOff) throw new Error("missing buttons");
    const splitBtns = [...split.querySelectorAll<HTMLButtonElement>(":scope > button")];
    const primaryBox = splitBtns[0]?.getBoundingClientRect();
    const triggerBox = splitBtns[1]?.getBoundingClientRect();
    if (!primaryBox || !triggerBox) throw new Error("missing split boxes");
    return {
      splitRole: split.getAttribute("role"),
      splitClass: split.classList.contains("b-btng"),
      splitCount: splitBtns.length,
      splitMenuPopup: splitBtns[1]?.getAttribute("aria-haspopup"),
      splitMenuExpanded: splitBtns[1]?.getAttribute("aria-expanded"),
      splitMenuLabel: splitBtns[1]?.getAttribute("aria-label"),
      splitNoOverlap: triggerBox.left >= primaryBox.right - 0.5,
      splitOffDisabled: [...splitOff.querySelectorAll<HTMLButtonElement>(":scope > button")].map((b) => b.disabled),
    };
  });

  strictEqual(info.splitRole, "group");
  strictEqual(info.splitClass, true);
  strictEqual(info.splitCount, 2);
  strictEqual(info.splitMenuPopup, "menu");
  strictEqual(info.splitMenuExpanded, "false");
  strictEqual(info.splitMenuLabel, "More Merge");
  strictEqual(info.splitNoOverlap, true);
  deepStrictEqual(info.splitOffDisabled, [true, true]);
});

test("split button menu shows keycaps and sends the picked action", async () => {
  await mount(splitButtons);
  await web.page.click('[data-id="split"] > button.b-split__menu');
  const menuCaps = await web.page.evaluate(() => [...document.querySelectorAll(".mnu .b-kbd")].map((e) => e.textContent));
  deepStrictEqual(menuCaps, ["⌘", "⇧", "Enter"]);
  await web.page.click(".mnu .mni");
  const sentRaw = await web.page.evaluate(() => document.getElementById("root")?.dataset["sent"] ?? "[]");
  const sent: unknown = JSON.parse(sentRaw);
  ok(Array.isArray(sent) && sent.length > 0);
  const first = sent[0];
  ok(typeof first === "object" && first !== null && "action" in first);
  strictEqual(first.action, "squash");
});

test("button group wraps adjacent runs of 2+ matching buttons and leaves solo buttons unwrapped", async () => {
  await mount([
    { type: "button", id: "a", label: "Day", action: "day", group: "range", pressed: true },
    { type: "button", id: "b", label: "Week", action: "week", group: "range" },
    { type: "button", id: "solo", label: "Solo", action: "solo", group: "alone" },
    { type: "button", id: "c", label: "Month", action: "month", group: "range" },
  ]);

  const runs = await web.page.evaluate(() => {
    const groups = [...document.querySelectorAll(".b-btng")];
    return {
      groupCount: groups.length,
      groupIds: groups.map((g) => [...g.querySelectorAll(":scope > button")].map((b) => b.getAttribute("data-id"))),
      soloInGroup: Boolean(document.querySelector('[data-id="solo"]')?.closest(".b-btng")),
      monthInGroup: Boolean(document.querySelector('[data-id="c"]')?.closest(".b-btng")),
    };
  });

  strictEqual(runs.groupCount, 1);
  deepStrictEqual(runs.groupIds, [["a", "b"]]);
  strictEqual(runs.soloInGroup, false);
  strictEqual(runs.monthInGroup, false);
});

test("card and row buttons_joined connect buttons without overlap and prose spans render kbd keycaps", async () => {
  await mount([
    {
      type: "card",
      id: "joined-card",
      title: "View",
      buttons_joined: true,
      buttons: [
        { type: "button", id: "b1", label: "Split", action: "split", pressed: true },
        { type: "button", id: "b2", label: "Preview", action: "preview" },
        { type: "button", id: "b3", label: "Code", action: "code" },
      ],
      blocks: [
        {
          type: "text",
          id: "hint-prose",
          parts: [{ part: "para", spans: [{ text: "Press " }, { text: "", kbd: ["mod", "K"] }, { text: " to search." }] }],
        },
      ],
    },
    {
      type: "row",
      id: "joined-row",
      title: "Range",
      buttons_joined: true,
      buttons: [
        { label: "Day", action: "day", pressed: true },
        { label: "Week", action: "week", kbd: ["W"] },
      ],
    },
  ]);

  const data = await web.page.evaluate(() => {
    const cardBtns = [...document.querySelectorAll('[data-id="joined-card"] .b-card__actions.b-btng > button')];
    const rowBtns = [...document.querySelectorAll('[data-id="joined-row"] .b-btng > button')];
    const proseKbds = document.querySelector('[data-id="hint-prose"] .b-kbds');
    const [b0, b1, b2] = cardBtns.map((b) => b.getBoundingClientRect());
    return {
      cardCount: cardBtns.length,
      cardNoOverlap: Boolean(b0 && b1 && b2 && b1.left >= b0.right - 0.5 && b2.left >= b1.right - 0.5),
      rowCount: rowBtns.length,
      proseAria: proseKbds?.getAttribute("aria-label"),
      proseKeys: [...(proseKbds?.querySelectorAll(".b-kbd") ?? [])].map((k) => k.textContent),
    };
  });

  strictEqual(data.cardCount, 3);
  strictEqual(data.cardNoOverlap, true);
  strictEqual(data.rowCount, 2);
  strictEqual(data.proseAria, "Command K");
  deepStrictEqual(data.proseKeys, ["⌘", "K"]);
});

test("text, search, and secret fields render unified input groups and search hides kbd suffix when non-empty", async () => {
  await mount([
    {
      type: "form",
      id: "affix",
      action: "save",
      fields: [
        { type: "text", name: "domain", label: "Domain", value: "app", prefix: "https://", suffix: ".blocks.dev" },
        { type: "text", name: "price", label: "Price", value: 49, currency: "USD", suffix: "/mo" },
        { type: "search", name: "q", label: "Filter", prefix: { icon: "search" }, suffix: { kbd: ["mod", "K"] } },
        { type: "secret", name: "tok", label: "Token", set: true, reveal: true, value: "sk_1", prefix: { icon: "gear" }, suffix: "API" },
      ],
    },
  ]);

  const initial = await web.page.evaluate(() => {
    const domain = document.querySelector<HTMLInputElement>('input[name="domain"]');
    const price = document.querySelector<HTMLInputElement>('input[name="price"]');
    const q = document.querySelector<HTMLInputElement>('input[name="q"]');
    const tok = document.querySelector<HTMLInputElement>('input[name="tok"]');
    if (!domain || !price || !q || !tok) throw new Error("missing inputs");
    const qSuf = q.closest(".sb")?.querySelector<HTMLElement>(".fda-suf");
    return {
      domainInFed: Boolean(domain.closest(".fed")),
      domainDescribed: domain.getAttribute("aria-describedby")?.split(" ").length ?? 0,
      priceCurAndSuf: Boolean(price.closest(".fed.cur")) && price.closest(".fed.cur")?.querySelector(".fda-suf")?.textContent === "/mo",
      qKeyShortcuts: q.getAttribute("aria-keyshortcuts"),
      qSufHidden: qSuf?.hidden,
      tokInFed: Boolean(tok.closest(".fed")),
      tokIcon: Boolean(tok.closest(".fed")?.querySelector(".fda-pre svg.b-ic")),
      tokSuf: tok.closest(".fed")?.querySelector(".fda-suf")?.textContent,
    };
  });

  strictEqual(initial.domainInFed, true);
  strictEqual(initial.domainDescribed, 2);
  strictEqual(initial.priceCurAndSuf, true);
  strictEqual(initial.qKeyShortcuts, "Meta+K");
  strictEqual(initial.qSufHidden, false);
  strictEqual(initial.tokInFed, true);
  strictEqual(initial.tokIcon, true);
  strictEqual(initial.tokSuf, "API");

  await web.page.fill('input[name="q"]', "deploy");
  strictEqual(await web.page.evaluate(() => document.querySelector('input[name="q"]')?.closest(".sb")?.querySelector<HTMLElement>(".fda-suf")?.hidden), true);

  await web.page.click(".sb button.sbx");
  strictEqual(await web.page.evaluate(() => document.querySelector('input[name="q"]')?.closest(".sb")?.querySelector<HTMLElement>(".fda-suf")?.hidden), false);
});
