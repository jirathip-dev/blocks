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

test("React edits Markdown and previews the same stored value", async () => {
  const p = await drawn(browser, "react", { ...form, fields: [{ type: "text", name: "notes", label: "Notes", lines: 3, rich: true, preview: "markdown", value: "hello" }] }, { width: 390, height: 844 });
  try {
    p.setDefaultTimeout(4000);
    await p.$eval("textarea", (t) => t.setSelectionRange(0, 5));
    await p.click(".rt-bold");
    deepStrictEqual(await p.inputValue("textarea"), "**hello**");
    await p.click(".rtp label:last-child");
    deepStrictEqual(await p.textContent(".rtv b"), "hello");
    await p.click(".rtp label:first-child");
    deepStrictEqual(await p.inputValue("textarea"), "**hello**");
  } finally {
    await p.close();
  }
});

test("a React lines column draws rich text with its toolbar, sends a second text stacked under it, and formats it when locked", async () => {
  const b = {
    type: "lines", id: "q", name: "items", action: "check",
    columns: [{ type: "text", name: "desc", label: "Description", lines: 2, rich: true, under: "note" }, { type: "text", name: "qty" }],
    items: [{ id: "a", values: { desc: "**Pump**", note: "spare", qty: "1" } }],
  };
  const p = await drawn(browser, "react", b, { width: 390, height: 844 });
  try {
    p.setDefaultTimeout(4000);
    const desc = 'textarea[name="items.0.desc"]';
    deepStrictEqual(
      [await p.inputValue(desc), await p.$eval(desc, (t) => t.rows), await p.inputValue('[aria-label="note, line 1"]'), await p.getAttribute(".lqc .rtb", "role")],
      ["**Pump**", 2, "spare", "toolbar"],
    );
    await p.fill('[aria-label="note, line 1"]', "two spares");
    await p.waitForFunction(() => window.sent.length > 0);
    deepStrictEqual((await p.evaluate(() => window.sent.at(-1).values)).items[0].values, { desc: "**Pump**", note: "two spares", qty: "1" });
  } finally {
    await p.close();
  }
  const locked = await drawn(browser, "react", { ...b, columns: [{ ...b.columns[0], enabled: false }] }, { width: 390, height: 844 });
  try {
    deepStrictEqual(await locked.textContent('.lqv[data-cell="desc"] .rtv b'), "Pump");
  } finally {
    await locked.close();
  }
});
