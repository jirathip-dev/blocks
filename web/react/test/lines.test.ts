import { deepStrictEqual } from "node:assert/strict";
import { after, before, test } from "node:test";
import { webkit } from "playwright";
import { drawn } from "./pair.ts";

let browser;
before(async () => (browser = await webkit.launch()));
after(() => browser.close());

const form = { type: "form", id: "f", submit: { action: "go", label: "Go" }, fields: [{ type: "text", name: "notes", lines: 2, max: 40, value: "x\ny" }] };

test("a text field with lines takes Return as a new line, sends its breaks, counts to its max and grows to twice its lines, in React as in the HTML renderer", async () => {
  for (const r of ["html", "react"]) {
    const p = await drawn(browser, r, form, { width: 390, height: 844 });
    const box = 'textarea[name="notes"]';
    const tall = () => p.$eval(box, (t) => t.offsetHeight);
    await p.fill(box, "");
    const one = await tall();
    await p.click(box);
    await p.keyboard.type("a");
    await p.keyboard.press("Enter");
    await p.keyboard.type("b");
    const said = await p.$eval(".mc", (n) => n.textContent);
    const shown = await p.$eval(box, (t) => t.value);
    const early = await p.evaluate(() => window.sent.length);
    for (let i = 0; i < 9; i++) await p.keyboard.press("Enter");
    await p.keyboard.type("0123456789012345678901234567890123456789");
    const most = await tall();
    const [held, scrolls] = await p.$eval(box, (t) => [t.value.length, t.scrollHeight > t.clientHeight]);
    await p.fill(box, "a\nb");
    await p.click("[data-submit]");
    await p.waitForFunction(() => window.sent.length === 1);
    const sent = await p.evaluate(() => window.sent.map((a) => a.values));
    deepStrictEqual({ said, shown, early, held, scrolls, grew: most > one, twice: most <= one * 2, sent }, { said: "3/40", shown: "a\nb", early: 0, held: 40, scrolls: true, grew: true, twice: true, sent: [{ notes: "a\nb" }] }, r);
    await p.close();
  }
});

test("a read-only text field with lines keeps its line breaks, in React as in the HTML renderer", async () => {
  const shut = { type: "form", id: "r", action: "keep", fields: [{ type: "text", name: "done", lines: 2, value: "p\nq", enabled: false }] };
  for (const r of ["html", "react"]) {
    const p = await drawn(browser, r, shut);
    if (r === "html") await p.evaluate((b) => window.H.behave(document.getElementById("root"), () => ({ type: "screen", id: "s", title: "S", blocks: [b] }))(), shut);
    deepStrictEqual(await p.$eval('textarea[name="done"]', (t) => [t.disabled, t.value]), [true, "p\nq"], r);
    await p.close();
  }
});
