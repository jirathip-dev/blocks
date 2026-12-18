import { deepStrictEqual, ok } from "node:assert/strict";
import { test } from "node:test";
import { webkit } from "playwright";
import { drawn } from "./pair.ts";

const round = (id: string, label: string, icon: string, url: string) => ({ type: "button", id, label, icon, icon_only: true, tap: { url } });
const contact = {
  type: "card",
  id: "contact",
  title: "Ada Lovelace",
  buttons: [
    round("call", "Call Ada", "phone", "tel:+441234567890"),
    round("mail", "Email Ada", "mail", "mailto:ada@example.com"),
    round("web", "Open Ada's website", "globe", "https://example.com"),
  ],
};

for (const [adapter, width] of [["html", 390], ["react", 390], ["html", 1440], ["react", 1440]] as const) {
  test(adapter + " draws call, mail and web as labelled round links in one row at " + width + "px", async (t) => {
    const browser = await webkit.launch();
    t.after(() => browser.close());
    const p = await drawn(browser, adapter, contact, { width, height: 844 });
    const want = [
      ["Call Ada", "tel:+441234567890"],
      ["Email Ada", "mailto:ada@example.com"],
      ["Open Ada's website", "https://example.com"],
    ];
    const tops = [];
    for (const [name, href] of want) {
      const link = p.getByRole("link", { name, exact: true });
      const rect = await link.boundingBox({ timeout: 3000 });
      ok(rect && rect.width === rect.height && rect.height >= 44, name + " is a round 44px target");
      tops.push(rect.y);
      deepStrictEqual(await link.getAttribute("href"), href);
      deepStrictEqual(await link.getAttribute("title"), name);
      deepStrictEqual(await link.locator(".as-button-label").isVisible(), false);
      ok(await link.locator("svg.b-ic-btn").isVisible(), name + " shows its icon");
    }
    deepStrictEqual(new Set(tops).size, 1);
  });
}
