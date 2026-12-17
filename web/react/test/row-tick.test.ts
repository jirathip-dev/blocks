import { deepStrictEqual, ok } from "node:assert/strict";
import { after, before, test } from "node:test";
import { webkit } from "playwright";
import { defaultPair } from "../../src/gen/schemes.ts";
import { css } from "../../src/theme.ts";
import { drawn } from "./pair.ts";

const row = (tick) => ({ type: "row", id: "doc", title: "Technical", tap: { action: "open-doc" }, tick, badge: { text: "ready", tone: "ok" }, button: { label: "Attach", action: "attach" }, menu: [{ label: "Remove", action: "remove" }] });
let browser;
before(async () => (browser = await webkit.launch()));
after(() => browser.close());

for (const r of ["html", "react"] as const) {
  test(`${r}: a row's tick leads the row at 44 px at 390, keeps its badge, button and menu, and a tap sends its action with its values and the new state`, async () => {
    const p = await drawn(browser, r, row({ checked: true, action: "tick-doc", values: { doc: "tech" } }), { width: 390, height: 844 });
    const seen = await p.evaluate(() => {
      const row = document.querySelector(".b-row");
      const t = row.querySelector(".b-row__tick").getBoundingClientRect();
      return { first: row.firstElementChild?.classList.contains("b-row__tick"), size: t.width >= 44 && t.height >= 44, kept: ["badge", "trail"].map((c) => !!row.querySelector(`.b-row__${c}`)) };
    });
    deepStrictEqual(seen, { first: true, size: true, kept: [true, true] });
    await p.locator(".b-row__tick").click();
    const sent = await p.evaluate(() => window.sent.map((a) => ({ action: a.action, values: a.values })));
    deepStrictEqual(sent, [{ action: "tick-doc", values: { doc: "tech", checked: false } }]);
    await p.close();
  });

  test(`${r}: a disabled tick sends nothing`, async () => {
    const p = await drawn(browser, r, row({ checked: true, action: "tick-doc", disabled: true }));
    await p.locator(".b-row__tick").click({ force: true });
    const out = await p.evaluate(() => ({ sent: window.sent.length, checked: document.querySelector(".b-row__tick input").checked }));
    ok(out.checked);
    deepStrictEqual(out.sent, 0);
    await p.close();
  });
}

for (const r of ["html", "react"] as const) {
  test(`${r}: a checklist keeps the status beside a short date and wraps a long date without losing the action`, async () => {
    for (const width of [390, 1440]) {
      for (const scheme of [defaultPair.dark, defaultPair.light]) {
        const p = await drawn(browser, r, { ...row({ checked: true, action: "pick" }), subtitle: "Fri 4", menu: [] }, { width, height: 844 });
        await p.addStyleTag({ content: css(scheme) });
        const seen = await p.evaluate(() => {
          const item = document.querySelector(".b-row");
          const rect = (part) => item.querySelector(".b-row__" + part).getBoundingClientRect();
          const date = rect("subtitle");
          const badge = rect("badge");
          const tick = item.querySelector(".b-row__tick");
          const tint = getComputedStyle(item).backgroundColor;
          tick.querySelector("input").checked = false;
          item.querySelector(".b-row__subtitle").textContent = "Monday 30 November – Wednesday 2 December";
          return {
            aligned: badge.left >= date.right && badge.top < date.bottom && date.top < badge.bottom,
            below: date.top >= rect("title").bottom - 1,
            plain: getComputedStyle(tick).borderTopWidth === "0px",
            tinted: tint !== getComputedStyle(item).backgroundColor,
            fits: rect("badge").right <= rect("trail").left && rect("trail").right <= item.getBoundingClientRect().right && rect("subtitle").right <= rect("trail").left,
          };
        });
        await p.close();
        deepStrictEqual(seen, { aligned: true, below: true, plain: true, tinted: true, fits: true });
      }
    }
  });
}
