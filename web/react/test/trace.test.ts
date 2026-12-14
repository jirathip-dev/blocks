import { deepStrictEqual, ok, strictEqual } from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { webkit } from "playwright";
import { drawn } from "./pair.ts";

const fixture = (name: string) =>
  JSON.parse(readFileSync(new URL(`../../../fixtures/blocks/${name}.json`, import.meta.url), "utf8"));

const screen = {
  type: "screen",
  id: "trace-parity",
  blocks: [fixture("message-trace"), fixture("section-trace")],
};

let browser: Awaited<ReturnType<typeof webkit.launch>>;
before(async () => (browser = await webkit.launch()));
after(() => browser.close());

for (const r of ["html", "react"] as const) {
  for (const width of [390, 1440]) {
    test(`${r} at ${width}: auto-grouped trace rail, explicit trace section, auto-Wrap, highlights, and raw Copy match`, async () => {
      const p = await drawn(browser, r, screen, { width, height: 844 });
      await p.evaluate(() => {
        const copied: string[] = [];
        document.body.dataset["copied"] = "[]";
        Object.defineProperty(navigator, "clipboard", {
          configurable: true,
          value: {
            writeText: async (t: string) => {
              copied.push(t);
              document.body.dataset["copied"] = JSON.stringify(copied);
            },
          },
        });
      });

      const beforeTap = await p.evaluate(() => {
        const rail = document.querySelector(".tr-rail");
        const sec = document.querySelector(".tr-sec");
        return {
          railSummary: rail?.querySelector(".tr-head")?.textContent?.replace(/\s+/g, " ").trim() ?? "",
          railOpen: rail?.querySelector(".tr-head")?.getAttribute("aria-expanded") ?? null,
          secOpen: sec?.querySelector(".tr-head")?.getAttribute("aria-expanded") ?? null,
          secSources: [...(sec?.querySelectorAll(".tr-src-idx") ?? [])].map((el) => el.textContent),
          secPlanItems: sec?.querySelectorAll(".tr-plan-item").length ?? 0,
          proseHl: [...document.querySelectorAll('[data-id="trace-code"] .cln.hl')].length,
        };
      });
      ok(beforeTap.railSummary.includes("3 tools"), beforeTap.railSummary);
      strictEqual(beforeTap.railOpen, "false");
      strictEqual(beforeTap.secOpen, "true");
      deepStrictEqual(beforeTap.secSources, ["1"]);
      strictEqual(beforeTap.secPlanItems, 2);
      strictEqual(beforeTap.proseHl, 2);

      await p.locator(".tr-rail .tr-head").click();
      strictEqual(await p.locator(".tr-rail .tr-head").getAttribute("aria-expanded"), "true");

      await p.locator('[data-id="trace-fail"] .toh').click();
      if (width === 390) {
        await p.waitForFunction(() => Boolean(document.querySelector('[data-id="trace-fail"] .wrp')));
        const shortHasWrap = await p.evaluate(
          () => Boolean(document.querySelectorAll('[data-id="trace-code"] .pcode')[0]?.querySelector(".wrp")),
        );
        strictEqual(shortHasWrap, false);
        await p.locator('[data-id="trace-fail"] .wrp').click();
        const wrappedState = await p.evaluate(() => ({
          wrapped: document.querySelector('[data-id="trace-fail"] .tob-box')?.classList.contains("is-wrapped"),
          stillVisible: Boolean(document.querySelector('[data-id="trace-fail"] .wrp')),
        }));
        deepStrictEqual(wrappedState, { wrapped: true, stillVisible: true });
      }

      await p.locator('[data-id="trace-fail"] .cpy').click();
      const rawCopied = await p.evaluate(() => document.body.dataset["copied"] ?? "[]");
      const copied = JSON.parse(rawCopied);
      strictEqual(Array.isArray(copied) ? copied.length : 0, 1);
      ok(typeof copied[0] === "string" && copied[0].includes("upstream=checkout-worker-04"), rawCopied);
      await p.close();
    });
  }
}
