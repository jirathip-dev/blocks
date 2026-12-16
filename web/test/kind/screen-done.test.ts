import { deepStrictEqual, notStrictEqual, strictEqual } from "node:assert/strict";
import { test } from "node:test";
import { open, openReact } from "./webkit.ts";

const web = open({ width: 1440, height: 800 });

async function drawn(screen) {
  const page = web.page;
  await page.evaluate((s) => {
    window.__sent = [];
    const store = { get: () => null, put: () => {} };
    const ctx = { screen: s.id, act: async (a) => (window.__sent.push(a), true), tap: () => {}, open: new Set(), theme: window.B.plain, store, held: new Map() };
    document.getElementById("root").replaceChildren(window.B.render(s, ctx));
  }, screen);
  return page;
}

const SCREEN = { type: "screen", id: "edit", title: "Edit profile", back: "Profile", blocks: [], done: { label: "Save", action: "save", values: { id: 7 } } };

test("the top bar draws done as a filled primary button that sends its action", async () => {
  const page = await drawn(SCREEN);
  const seen = await page.evaluate(() => {
    const b = document.querySelector(".scr>.tabh button.primary");
    if (!b) return null;
    const s = getComputedStyle(b);
    return { text: b.textContent, bg: s.backgroundColor, bar: getComputedStyle(b.parentElement).position };
  });
  notStrictEqual(seen, null);
  strictEqual(seen.text, "Save");
  notStrictEqual(seen.bg, "rgba(0, 0, 0, 0)");
  strictEqual(seen.bar, "sticky");
  await page.click(".scr>.tabh button.primary");
  deepStrictEqual(await page.evaluate(() => window.__sent.map((a) => [a.action, a.values])), [["save", { id: 7 }]]);
});

test("done alone still draws the bar, and an off done is disabled", async () => {
  const page = await drawn({ type: "screen", id: "s", blocks: [], done: { label: "Done", action: "done", off: true } });
  strictEqual(await page.evaluate(() => document.querySelector(".scr>.tabh button.primary")?.disabled ?? null), true);
});

test("the React screen draws done as the same primary button: disabled when off, and it sends its action", async () => {
  const { browser, page } = await openReact({ width: 1440, height: 800 });
  try {
    await page.evaluate((s) => {
      window.__sent = [];
      window.__app = window.R.boot(document.getElementById("root"), s, { sent: (a) => (window.__sent.push(a), true), dropped: () => {} });
    }, SCREEN);
    const b = ".scr>.tabh button.primary";
    strictEqual(await page.textContent(b), "Save");
    await page.click(b);
    deepStrictEqual(await page.evaluate(() => window.__sent.map((a) => [a.action, a.values])), [["save", { id: 7 }]]);
    await page.evaluate((s) => window.__app.set(s), { ...SCREEN, done: { ...SCREEN.done, off: true } });
    strictEqual(await page.$eval(b, (x) => x.disabled), true);
  } finally {
    await browser.close();
  }
});
