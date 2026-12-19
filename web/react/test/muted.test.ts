import { deepStrictEqual } from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { webkit } from "playwright";
import { drawn } from "./pair.ts";

const block = (name) => JSON.parse(readFileSync(new URL(`../../../fixtures/blocks/${name}.json`, import.meta.url), "utf8"));
let browser;
before(async () => (browser = await webkit.launch()));
after(() => browser.close());

const state = (p) =>
  p.evaluate(() => {
    const ink = (e) => getComputedStyle(e).color;
    const probe = Object.assign(document.createElement("i"), { style: "color:var(--mute)" });
    document.body.append(probe);
    const mute = ink(probe);
    probe.remove();
    const shown = [...document.querySelectorAll('[aria-label="Codex, unavailable"]')].filter((e) => e.getClientRects().length > 0);
    return {
      muted: shown.length > 0 && shown.every((e) => ink(e) === mute && !e.hasAttribute("aria-pressed") && !e.hasAttribute("aria-current")),
      picked: [...document.querySelectorAll("[aria-pressed=true], [aria-current=page]")].map((e) => e.textContent.replace(/[^\p{L}]/gu, "")).filter((t, i, all) => all.indexOf(t) === i),
    };
  });

for (const r of ["html", "react"] as const)
  for (const width of [390, 1440])
    for (const [name, picked] of [["nav-muted", ["Claude"]], ["choice-muted", ["Claude"]], ["row-muted", []]] as const)
      test(`${r} at ${width}: ${name}'s muted item draws in the mute tone, is named unavailable, and a tap sends its own action, never a pick`, async () => {
        const p = await drawn(browser, r, block(name), { width, height: 844 });
        deepStrictEqual(await state(p), { muted: true, picked: [...picked] });
        await p.locator('[aria-label="Codex, unavailable"]').filter({ visible: true }).first().click();
        const sent = await p.evaluate(() => window.sent.map((a) => a.action));
        deepStrictEqual(sent, ["sign-in-codex"]);
        deepStrictEqual((await state(p)).picked, [...picked]);
        await p.close();
      });
