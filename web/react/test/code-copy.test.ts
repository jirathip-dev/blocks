import { deepStrictEqual, strictEqual } from "node:assert/strict";
import { after, before, test } from "node:test";
import { webkit } from "playwright";
import { drawn } from "./pair.ts";

const screen = {
  type: "screen",
  id: "code-copy",
  blocks: [
    {
      type: "prose",
      id: "p",
      parts: [
        { part: "code", lang: "rust", text: "fn main() {}" },
        { part: "code", lang: "sh", text: "1\n2\n3\n4\n5", fold: 3 },
      ],
    },
    { type: "text", id: "t", markdown: "Run:\n```sh\njust gen\n```" },
  ],
};

const installFakes = (p) =>
  p.evaluate(() => {
    const copied = [], timers = [], origSet = window.setTimeout;
    window.__copied = copied;
    window.__timers = timers;
    window.__origSet = origSet;
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: async (t) => void copied.push(t) } });
    window.setTimeout = (fn, ms) => (ms === 1500 ? (timers.push(fn), timers.length) : origSet(fn, ms));
  });

const headerGeometry = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll(".pcode")].map((box) => {
      const lang = box.querySelector(".pcode-l"), btn = box.querySelector(".cpy");
      const lr = lang?.getBoundingClientRect(), br = btn?.getBoundingClientRect();
      return { lang: lang?.textContent ?? null, label: btn?.textContent ?? null, beside: Boolean(lr && br && br.left >= lr.right && Math.abs(br.top - lr.top) < br.height) };
    }),
  );

let browser;
before(async () => (browser = await webkit.launch()));
after(() => browser.close());

for (const r of ["html", "react"] as const) {
  for (const width of [390, 1440]) {
    test(`${r} at ${width}: prose and markdown code parts draw Copy beside language, copy full text, and reset after 1.5s`, async () => {
      const p = await drawn(browser, r, screen, { width, height: 844 });
      await installFakes(p);
      deepStrictEqual(await headerGeometry(p), [
        { lang: "rust", label: "Copy", beside: true },
        { lang: "sh", label: "Copy", beside: true },
        { lang: "sh", label: "Copy", beside: true },
      ]);
      const buttons = p.locator(".pcode .cpy");
      strictEqual(await buttons.count(), 3);
      for (let i = 0; i < 3; i++) await buttons.nth(i).click();
      await p.waitForFunction(() => [...document.querySelectorAll(".pcode .cpy")].every((b) => b.textContent === "Copied"));
      const during = await p.evaluate(() => ({ copied: window.__copied, timers: window.__timers.length, foldOpen: document.querySelector(".pcode.pfolded details")?.open ?? null }));
      deepStrictEqual(during, { copied: ["fn main() {}", "1\n2\n3\n4\n5", "just gen"], timers: 3, foldOpen: false });
      await p.evaluate(() => {
        for (const fn of window.__timers) fn();
        window.setTimeout = window.__origSet;
      });
      await p.waitForFunction(() => [...document.querySelectorAll(".pcode .cpy")].every((b) => b.textContent === "Copy"));
      await p.close();
    });
  }

  test(`${r}: default diff collapse, default activity sheen, and settled long code auto-fold match parity`, async () => {
    const longCode = Array.from({ length: 35 }, (_, i) => `line-${i + 1}`).join("\n");
    const parity = {
      type: "screen",
      id: "defaults",
      blocks: [
        { type: "diff", id: "d1", file: "a.rs", hunks: [{ at: "@@ -1 +1 @@", lines: ["-a", "+b"] }] },
        { type: "message", id: "m1", role: "agent", name: "Scout", activity: { phrase: "Checking" } },
        { type: "message", id: "m2", role: "agent", name: "Scout", activity: { phrase: "Static", shimmer: false } },
        { type: "prose", id: "p1", parts: [{ part: "code", lang: "rs", text: longCode }] },
        { type: "prose", id: "p2", streaming: true, parts: [{ part: "code", lang: "rs", text: longCode }] },
        { type: "prose", id: "p3", parts: [{ part: "code", lang: "rs", text: longCode, fold: 0 }] },
      ],
    };
    const p = await drawn(browser, r, parity, { width: 390, height: 844 });
    strictEqual(await p.locator('[data-id="d1"] details.dfd').evaluate((e: HTMLDetailsElement) => e.open), true);
    await p.locator('[data-id="d1"] summary.dfh').click();
    strictEqual(await p.locator('[data-id="d1"] details.dfd').evaluate((e: HTMLDetailsElement) => e.open), false);
    strictEqual(await p.locator('[data-id="m1"] .mact.msh .msw').count(), 1);
    strictEqual(await p.locator('[data-id="m1"] .mh').count(), 1);
    strictEqual(await p.locator('[data-id="m2"] .msw').count(), 0);
    strictEqual(await p.locator('[data-id="m2"] .mact.msh').count(), 0);
    strictEqual(await p.locator('[data-id="p1"] details > summary').textContent(), "Show all 35 lines");
    strictEqual(await p.locator('[data-id="p2"] details').count(), 0);
    strictEqual(await p.locator('[data-id="p3"] details').count(), 0);
    await p.close();
  });
}
