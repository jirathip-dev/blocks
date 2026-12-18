import { deepStrictEqual } from "node:assert/strict";
import { test } from "node:test";
import { webkit } from "playwright";
import { drawn } from "./pair.ts";

const pane = (id, header) => ({ type: "section", id, header, blocks: [{ type: "text", id: id + "-note", markdown: header }] });
const crew = (extra) => ({ type: "section", id: "crew", columns: "tabs", blocks: [pane("seats", "Seats"), pane("needs", "Requirements")], ...extra });
const modal = (extra) => ({ type: "modal", id: "assign", title: "Assign crew", variant: "full", cancel: "close", blocks: [crew(extra)] });
const phone = { width: 390, height: 844 };
const wide = { width: 1440, height: 900 };

for (const adapter of ["html", "react"]) {
  test(adapter + " sends a tab pick, waits for the host and keeps both desktop panes", async (t) => {
    const browser = await webkit.launch();
    t.after(() => browser.close());
    const p = await drawn(browser, adapter, crew({}), phone);
    p.setDefaultTimeout(3000);
    const visible = () => p.locator(".cols > .sec:visible > .sh").allTextContents();
    deepStrictEqual(await visible(), ["Seats"]);
    deepStrictEqual(await p.locator(".col-tabs button").allTextContents(), ["Seats", "Requirements"]);
    await p.locator(".col-tabs button").last().click();
    deepStrictEqual(await p.evaluate(() => window.sent.map(({ action, block, values }) => [action, block, values])), [["fold", "crew", { tab: "needs" }]]);
    deepStrictEqual(await visible(), ["Seats"]);
    await p.setViewportSize(wide);
    deepStrictEqual(await visible(), ["Seats", "Requirements"]);
    deepStrictEqual(await p.locator(".col-tabs").isVisible(), false);
  });

  test(adapter + " draws the host's pick inside a modal and lays a wide one out as plain columns", async (t) => {
    const browser = await webkit.launch();
    t.after(() => browser.close());
    const shown = async (block, viewport) => {
      const p = await drawn(browser, adapter, block, viewport);
      return p.locator(".cols > .sec:visible").evaluateAll((els) => els.map((e) => [e.getAttribute("data-id"), ...Object.values(e.getBoundingClientRect().toJSON()).map(Math.round)]));
    };
    deepStrictEqual((await shown(modal({ pane: "needs" }), phone)).map(([id]) => id), ["needs"]);
    deepStrictEqual((await shown(modal({ pane: "gone" }), phone)).map(([id]) => id), ["seats"]);
    deepStrictEqual(await shown(modal({ pane: "needs" }), wide), await shown(modal({ columns: true }), wide));
  });
}
