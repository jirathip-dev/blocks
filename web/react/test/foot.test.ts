import { deepStrictEqual, ok, strictEqual } from "node:assert/strict";
import { test } from "node:test";
import { webkit } from "playwright";
import { fixture, paired } from "./pair.ts";

const screen = fixture("split-footer");

async function drawn(p, s) {
  await p.evaluate((s) => {
    window.sent = { "#html": [], "#react": [] };
    const ctx = { screen: s.id, act: async (a) => (window.sent["#html"].push({ action: a.action, values: a.values }), true), tap: () => {}, open: new Set(), theme: window.H.plain, store: { get: () => null, put: () => {} }, held: new Map() };
    document.getElementById("html").replaceChildren(window.H.render(s, ctx));
    if (window.view) window.view.set(s);
    else window.view = window.R.boot(document.getElementById("react"), s, { sent: (a) => (window.sent["#react"].push({ action: a.action, values: a.values }), true), dropped: () => {} });
  }, s);
  await p.waitForFunction(() => document.querySelector("#react .b-form"));
}

const press = (p, sel) => p.evaluate((sel) => document.querySelector(sel).click(), sel);
const sent = (p, root) => p.evaluate((root) => window.sent[root], root);

test("a form's beside act and its submit sit side by side at equal width in HTML and React, each sends its own act, the submit still checks its fields", async () => {
  const browser = await webkit.launch();
  try {
    const p = await paired(browser);
    await drawn(p, screen);
    for (const root of ["#html", "#react"]) {
      const seen = await p.evaluate((root) => {
        const bs = [...document.querySelectorAll(`${root} .b-form .foot > button`)];
        return bs.map((b) => {
          const r = b.getBoundingClientRect();
          return { text: b.textContent, action: b.getAttribute("data-action"), left: r.left, top: r.top, w: r.width };
        });
      }, root);
      deepStrictEqual(
        seen.map((b) => [b.text, b.action]),
        [
          ["Reject the delivery and return every crate", "reject"],
          ["Accept", "accept"],
        ],
        root,
      );
      const [beside, go] = seen;
      ok(beside.top === go.top && beside.left < go.left, `${root}: one line, the submit at the trailing edge`);
      ok(Math.abs(beside.w - go.w) <= 1, `${root}: equal width (${beside.w} and ${go.w})`);
      ok(beside.left + beside.w <= go.left && go.left + go.w <= 390, `${root}: the long label does not push the submit out`);

      await press(p, `${root} .foot > button[data-action=reject]`);
      await p.waitForFunction((root) => window.sent[root].length === 1, root);
      deepStrictEqual(await sent(p, root), [{ action: "reject", values: { stop: "3" } }], `${root}: beside sends its own act`);

      await p.fill(`${root} input[name=signed]`, "A");
      await press(p, `${root} .foot > button[data-action=accept]`);
      strictEqual((await sent(p, root)).length, 1, `${root}: a failing check keeps the submit from sending`);

      await p.fill(`${root} input[name=signed]`, "Ana");
      await press(p, `${root} .foot > button[data-action=accept]`);
      await p.waitForFunction((root) => window.sent[root].length === 2, root);
      deepStrictEqual((await sent(p, root))[1], { action: "accept", values: { stop: "3", signed: "Ana" } }, `${root}: the submit sends its act with the fields`);
    }
    const one = structuredClone(screen);
    delete one.blocks[1].beside;
    await drawn(p, one);
    for (const root of ["#html", "#react"]) {
      deepStrictEqual(
        await p.evaluate((root) => [document.querySelectorAll(`${root} .foot`).length, [...document.querySelectorAll(`${root} .b-form > button`)].map((b) => b.textContent)], root),
        [0, ["Accept"]],
        `${root}: one button draws as before`,
      );
    }
  } finally {
    await browser.close();
  }
});
