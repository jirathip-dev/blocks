import { deepStrictEqual, ok } from "node:assert/strict";
import { after, before, test } from "node:test";
import { webkit } from "playwright";
import { defaultPair } from "../../src/gen/schemes.ts";
import { css } from "../../src/theme.ts";
import { drawn } from "./pair.ts";

let browser;
before(async () => (browser = await webkit.launch()));
after(() => browser.close());

for (const renderer of ["html", "react"] as const) {
  for (const width of [390, 1440]) {
    for (const mode of ["dark", "light"] as const) {
      test(`${renderer} composed selection at ${width} in ${mode}`, async () => {
        const blocks = [true, false].map((checked, i) => ({
          type: "row", id: "entry-" + i,
          title: "ตรวจสอบเอกสารประกอบการประชุม — Review supporting documents for the afternoon session",
          subtitle: "Wednesday afternoon · ห้องประชุมใหญ่",
          badge: { text: "Ready", tone: "ok" },
          tick: { checked, action: "choose", values: { key: String(i) } },
          button: { label: "Details", action: "details" },
        }));
        const p = await drawn(browser, renderer, { type: "card", blocks }, { width, height: 900 });
        try {
          await p.addStyleTag({ content: css(defaultPair[mode]) });
          const rows = p.locator(".b-row");
          await rows.last().waitFor({ timeout: 3000 });
          deepStrictEqual(await rows.locator("input").evaluateAll((inputs) => inputs.map((input) => input.checked)), [true, false]);
          ok(await rows.evaluateAll((items) => items.every((item) => {
            const rect = (name) => item.querySelector(".b-row__" + name).getBoundingClientRect();
            return rect("trail").right <= window.innerWidth && rect("tick").left >= 0 && rect("tick").width >= (window.innerWidth <= 390 ? 44 : 24) &&
              rect("badge").right <= rect("trail").left + 1 && rect("subtitle").height > 0;
          })));
          await rows.last().locator(".b-row__tick").click();
          await rows.first().getByText("Details").click();
          const sent = await p.evaluate(() => window.sent);
          deepStrictEqual(sent.map((a) => a.action), ["choose", "details"]);
          deepStrictEqual(sent[0].values, { key: "1", checked: true });
        } finally {
          await p.close();
        }
      });
    }
  }
}
