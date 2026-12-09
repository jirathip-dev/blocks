import { deepStrictEqual } from "node:assert/strict";
import { test } from "node:test";
import { defaultPair } from "../../src/gen/schemes.ts";
import { css } from "../../src/theme.ts";
import { fixture, open } from "./webkit.ts";

const web = open({ width: 1440, height: 900 });

const screen = {
  type: "screen",
  id: "s",
  title: "Books",
  actions: [{ label: "Accountant view", action: "view" }],
  blocks: [
    { type: "composer", id: "c", action: "ask", label: "Ask" },
    { type: "section", id: "f", header: "Show entry", fold: { open: false } },
    { type: "row", id: "r", title: "Rent", button: { label: "Change", action: "change" } },
    fixture("table"),
  ],
};

const drawn = (labels) =>
  web.page.evaluate(
    ([screen, sheet]) => {
      const B = window.B;
      document.getElementById("style")?.remove();
      document.head.append(Object.assign(document.createElement("style"), { id: "style", textContent: sheet }));
      const ctx = { screen: "s", act: async () => true, tap: () => {}, open: new Set(), theme: B.plain, store: { get: () => null, put: () => {} } };
      document.getElementById("root").replaceChildren(B.render(screen, ctx));
      const said = (q) => document.querySelector(q).innerText.trim();
      return [said(".b-screen__actions"), said(".cmp .primary"), said("[data-id=f] h3 button"), said(".b-row__trail button"), said(".tbh button[aria-expanded]")];
    },
    [screen, css(defaultPair, { labels })],
  );

test("a style's button and header label case reaches the screen's actions, the composer's send, a fold header, a row's button and the table's columns", async () => {
  deepStrictEqual(await drawn({ button: { case: "as-is" }, header: { case: "as-is" } }), ["Accountant view", "Ask", "Show entry", "Change", "columns"]);
  deepStrictEqual(await drawn({ button: { case: "upper" }, header: { case: "upper" } }), ["ACCOUNTANT VIEW", "ASK", "SHOW ENTRY", "CHANGE", "COLUMNS"]);
});
