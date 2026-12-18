import { deepStrictEqual, ok } from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { webkit } from "playwright";
import { reactJs } from "../../shot/shot.ts";
import { bundle, drawn } from "./pair.ts";

const html = bundle('export { render } from "./src/render/block.ts"; export { behave } from "./src/behave.ts"; export { plain } from "./src/theme.ts";');
const css = readFileSync(new URL("../../dist/blocks.css", import.meta.url), "utf8");
const formCode = JSON.parse(readFileSync(new URL("../../../fixtures/blocks/form-code.json", import.meta.url), "utf8"));
const textCode = JSON.parse(readFileSync(new URL("../../../fixtures/fields/text-code.json", import.meta.url), "utf8"));
const blankForm = {
  type: "form",
  id: "pair",
  submit: { action: "pair", label: "Pair" },
  fields: [{ type: "text", name: "code", label: "Pairing code", code: 6 }],
};
const gatedForm = {
  type: "form",
  id: "pair",
  enabled: { eq: [{ len: { get: "code" } }, 6] },
  submit: { action: "pair", label: "Pair" },
  fields: [{ type: "text", name: "code", label: "Pairing code", code: 6 }],
};

let browser;
before(async () => (browser = await webkit.launch()));
after(() => browser.close());

async function heldPage(r: "html" | "react", block: unknown, width: number) {
  const p = await browser.newPage({ viewport: { width, height: 844 } });
  await p.setContent("<base href=https://x.test/><div id=root></div>");
  await p.addScriptTag({ content: r === "html" ? html : reactJs() });
  await p.addStyleTag({ content: css });
  await p.evaluate(
    ([r, b]) => {
      window.sent = [];
      const root = document.getElementById("root");
      const screen = { type: "screen", id: "s", title: "S", blocks: [b] };
      if (r === "react") window.R.boot(root, screen, { sent: (a) => (window.sent.push(a), false), dropped: () => {} });
      else {
        root.replaceChildren(window.H.render(screen, { screen: "s", act: async (a) => (window.sent.push(a), false), tap: () => {}, open: new Set(), theme: window.H.plain, store: { get: () => null, put: () => {} }, held: new Map() }));
        window.H.behave(root, () => screen)();
      }
    },
    [r, block] as const,
  );
  return p;
}

for (const r of ["html", "react"] as const) {
  for (const width of [390, 1440]) {
    test(`${r} at ${width}: a code: 6 field draws six boxes, takes digits only, fills from paste and autofill, and submits once full`, async () => {
      const pre = await drawn(browser, r, formCode, { width, height: 844 });
      const preInput = pre.locator('input[name="code"]');
      deepStrictEqual(await pre.locator(".otp .otc").allTextContents(), ["4", "8", "2", "9", "1", "3"]);
      deepStrictEqual(await preInput.getAttribute("autocomplete"), "one-time-code");
      deepStrictEqual(await preInput.getAttribute("inputmode"), "numeric");
      deepStrictEqual(await pre.evaluate(() => window.sent), []);
      const rect = await pre.locator(".otp").evaluate((e) => {
        const r = e.getBoundingClientRect();
        return { right: r.right, height: r.height, hit: parseFloat(getComputedStyle(e).getPropertyValue("--hit")) };
      });
      ok(rect.right <= width, `code boxes fit ${width}`);
      ok(rect.height >= rect.hit, "code boxes meet tap target height");
      await pre.close();

      const multi = await drawn(browser, r, textCode, { width, height: 844 });
      const minCell = await multi.locator(".otp .otc").evaluateAll((els) => Math.min(...els.map((e) => e.getBoundingClientRect().width)));
      ok(minCell >= 36, `text-code cells stay readable at ${width}, got ${minCell}`);
      await multi.close();

      const p = await heldPage(r, blankForm, width);
      const box = p.locator('input[name="code"]');
      const cells = () => p.locator(".otp .otc").allTextContents();
      deepStrictEqual(await cells(), ["", "", "", "", "", ""]);
      await box.click();
      await box.pressSequentially("0a4b8");
      deepStrictEqual(await cells(), ["0", "4", "8", "", "", ""]);
      deepStrictEqual(await p.evaluate(() => window.sent), []);
      await box.pressSequentially("291");
      await p.waitForFunction(() => window.sent.length === 1);
      deepStrictEqual(await cells(), ["0", "4", "8", "2", "9", "1"]);
      deepStrictEqual(await p.evaluate(() => window.sent.map((a) => [a.action, a.values])), [["pair", { code: "048291" }]]);
      await p.close();

      const pasted = await heldPage(r, blankForm, width);
      const pbox = pasted.locator('input[name="code"]');
      await pbox.click();
      await pbox.pressSequentially("12");
      deepStrictEqual(await pasted.evaluate(() => window.sent), []);
      await pbox.evaluate((el) => {
        const dt = new DataTransfer();
        dt.setData("text/plain", "482-913");
        el.dispatchEvent(new ClipboardEvent("paste", { clipboardData: dt, bubbles: true, cancelable: true }));
      });
      await pasted.waitForFunction(() => window.sent.length === 1);
      deepStrictEqual(await pasted.locator(".otp .otc").allTextContents(), ["4", "8", "2", "9", "1", "3"]);
      deepStrictEqual(await pasted.evaluate(() => window.sent.map((a) => [a.action, a.values])), [["pair", { code: "482913" }]]);
      await pasted.close();

      const filled = await heldPage(r, gatedForm, width);
      const fbox = filled.locator('input[name="code"]');
      await fbox.fill("901234");
      await filled.waitForFunction(() => window.sent.length === 1);
      deepStrictEqual(await filled.locator(".otp .otc").allTextContents(), ["9", "0", "1", "2", "3", "4"]);
      deepStrictEqual(await filled.evaluate(() => window.sent.map((a) => [a.action, a.values])), [["pair", { code: "901234" }]]);
      await filled.close();
    });
  }
}

test("form-code and text-code write identical HTML and React markup", async () => {
  for (const b of [formCode, textCode]) {
    const p = await browser.newPage();
    await p.setContent("<base href=https://x.test/><div id=html></div><div id=react></div>");
    await p.addScriptTag({ content: reactJs() });
    await p.addScriptTag({ content: html });
    const [want, got] = await p.evaluate(async (block) => {
      const ctx = { screen: String(block.id ?? ""), act: async () => true, tap: () => {}, open: new Set(), theme: window.H.plain, store: { get: () => null, put: () => {} }, held: new Map() };
      const a = document.getElementById("html");
      const r = document.getElementById("react");
      a.replaceChildren(window.H.render(block, ctx));
      window.R.boot(r, block, { sent: () => true, dropped: () => {} });
      await new Promise((t) => requestAnimationFrame(t));
      const kept = (n) => n === "role" || n.startsWith("data-") || n.startsWith("aria-");
      const seen = (e) => [e.tagName, [...e.classList].sort().join(" "), e.getAttributeNames().filter(kept).sort().map((n) => `${n}=${e.getAttribute(n)}`), [...e.childNodes].filter((t) => t.nodeType === 3).map((t) => t.textContent).join("")];
      const all = (root) => (root ? [root, ...root.querySelectorAll("*")].map(seen) : []);
      return [all(a.firstElementChild), all(r.querySelector(".b-view").firstElementChild)];
    }, b);
    ok(want.length > 1);
    deepStrictEqual(got, want, `${b.type} ${b.id}`);
    await p.close();
  }
});
