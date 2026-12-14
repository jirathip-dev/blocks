import { deepStrictEqual, ok, strictEqual } from "node:assert/strict";
import { test } from "node:test";
import { fixture, open } from "./webkit.ts";

const wide = open({ width: 1440, height: 900 });
const phone = open({ width: 390, height: 844 });

const draw = (held, blocks, press = null) =>
  held.page.evaluate(
    async ([blocks, press]) => {
      const B = window.B;
      const sent = [];
      const ctx = { screen: "s", act: async (a) => (sent.push(a), true), tap: () => {}, open: new Set(), theme: B.plain, store: { get: () => null, put: () => {} } };
      document.getElementById("root").replaceChildren(B.render({ type: "screen", id: "s", blocks }, ctx));
      const al = [...document.querySelectorAll(".b-alert")];
      const look = (a) => ({
        role: a.getAttribute("role"),
        name: a.getAttribute("aria-label"),
        mark: a.querySelector(".alg").textContent,
        markHidden: a.querySelector(".alg").getAttribute("aria-hidden"),
        body: a.querySelector(".alb") ? [...a.querySelector(".alb").childNodes].map((n) => `${n.nodeName}:${n.textContent}`) : null,
        acts: [...a.querySelectorAll(".ala button")].map((b) => [b.textContent, b.className]),
        x: a.querySelector(".alx")?.getAttribute("aria-label") ?? null,
        hits: [...a.querySelectorAll("button")].map((b) => [Math.round(b.getBoundingClientRect().width), Math.round(b.getBoundingClientRect().height)]),
        wide: a.scrollWidth <= a.clientWidth,
      });
      const before = al.map(look);
      if (press) document.querySelector(press).click();
      for (let i = 0; i < 4; i++) await Promise.resolve();
      return { before, sent, hidden: al.map((a) => a.hidden) };
    },
    [blocks, press],
  );

test("a bad alert is announced as an alert named by its title, its tone's mark hidden, its markdown body and its first action primary", async () => {
  const { before } = await draw(wide, [fixture("alert")]);
  deepStrictEqual(before[0].role, "alert");
  strictEqual(before[0].name, "Dispatch failed");
  deepStrictEqual([before[0].mark, before[0].markHidden], ["×", "true"]);
  deepStrictEqual(before[0].body, ["#text:Runner ", "B:mini-2", "#text: stopped answering at ", "CODE:14:32", "#text:. The queued jobs are safe."]);
  deepStrictEqual(before[0].acts, [["Retry dispatch", "primary"], ["Daemon logs", ""]]);
  strictEqual(before[0].x, "Dismiss Dispatch failed");
});

test("a warn alert is a status; a tone left out is info with its i mark", async () => {
  const { before } = await draw(wide, [fixture("alert-stale"), { type: "alert", id: "i", title: "Heads up" }]);
  deepStrictEqual([before[0].role, before[0].mark], ["status", "!"]);
  deepStrictEqual([before[1].role, before[1].mark, before[1].x, before[1].acts], ["status", "i", null, []]);
});

test("dismiss true hides the alert where it is and sends nothing", async () => {
  const { sent, hidden } = await draw(wide, [fixture("alert")], ".alx");
  deepStrictEqual(sent, []);
  deepStrictEqual(hidden, [true]);
});

test("dismiss naming an action sends it with the alert's id, then hides it", async () => {
  const { sent, hidden } = await draw(wide, [fixture("alert-stale")], ".alx");
  deepStrictEqual(sent, [{ action: "hide-stale", block: "stale", values: { id: "stale" } }]);
  deepStrictEqual(hidden, [true]);
});

test("an action sends its own action with the alert as its block", async () => {
  const { sent, hidden } = await draw(wide, [fixture("alert")], ".ala button");
  strictEqual(sent[0].action, "retry");
  strictEqual(sent[0].block, "failed");
  deepStrictEqual(hidden, [false]);
});

for (const [name, held] of [["1440", wide], ["390", phone]]) {
  test(`at ${name} px every action and the × is at least 44 px tall, the × 44 px wide, with no sideways overflow`, async () => {
    const { before } = await draw(held, [fixture("alert"), fixture("alert-stale")]);
    for (const a of before) {
      ok(a.wide, JSON.stringify(a));
      for (const [w, h] of a.hits) ok(h >= 44 && w >= 44, JSON.stringify(a.hits));
    }
  });
}
