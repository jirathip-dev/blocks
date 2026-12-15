import { deepStrictEqual, ok, strictEqual } from "node:assert/strict";
import { after, before, test } from "node:test";
import { webkit } from "playwright";
import { defaultPair } from "../../src/gen/schemes.ts";
import { css as look } from "../../src/theme.ts";
import { drawn } from "./pair.ts";

const coloured = {
  type: "text",
  id: "c",
  parts: [
    { part: "code", lang: "rust", text: '// note\nfn main() { let s = "x"; 42 }' },
    { part: "code", lang: "ts", text: "export const n: Map<string, number> = new Map(); // ok" },
    { part: "code", lang: "markdown", text: "# Title\n> quoted `code`" },
    { part: "code", lang: "toml", text: '[package]\nname = "blocks" # the name\nversion = 3' },
    { part: "code", lang: "sh", text: 'if [ -n "$HOME" ]; then echo 1; fi # done' },
    { part: "code", lang: "brainfuck", text: 'fn main() { "x" 42 }' },
  ],
};
const fenced = { type: "text", id: "m", markdown: "Run:\n```rust\nfn main() {}\n```" };
const file = (n: number) => Array.from({ length: n }, (_, i) => `let x${i + 1} = ${i + 1}; // ${"long ".repeat(i === 0 ? 40 : 1)}`).join("\n");
const numbered = { type: "text", id: "f", parts: [{ part: "code", lang: "rust", text: file(2000), first: 1, line: "why", fold: 0 }] };
const streaming = { type: "text", id: "s", streaming: true, parts: [{ part: "code", lang: "rust", text: 'fn a() { "open' }] };

let browser;
before(async () => (browser = await webkit.launch()));
after(() => browser.close());

const luminance = (rgb: string) => {
  const [r, g, b] = (rgb.match(/[\d.]+/g) ?? []).slice(0, 3).map((v) => {
    const c = Number(v) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * (r ?? 0) + 0.7152 * (g ?? 0) + 0.0722 * (b ?? 0);
};
const contrast = (a: string, b: string) => {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return ((x ?? 0) + 0.05) / ((y ?? 0) + 0.05);
};

for (const r of ["html", "react"] as const) {
  for (const mode of ["light", "dark"] as const) {
    test(`${r} ${mode}: a known lang's code draws each role in its theme token, readable on the card, and an unknown lang draws plain`, async () => {
      const p = await drawn(browser, r, { type: "section", id: "x", blocks: [coloured, fenced] });
      await p.addStyleTag({ content: look(defaultPair[mode]) });
      const got = await p.evaluate(() => {
        const probe = (v: string) => {
          const e = document.body.appendChild(document.createElement("i"));
          e.style.color = `var(${v})`;
          const c = getComputedStyle(e).color;
          e.remove();
          return c;
        };
        const boxes = [...document.querySelectorAll(".pcode")];
        const runs = (box: Element) => [...box.querySelectorAll("pre [class^=sx-]")].map((s) => [s.className, s.textContent, getComputedStyle(s).color]);
        return {
          tokens: { "sx-k": probe("--fk-p"), "sx-s": probe("--fk-g"), "sx-c": probe("--mute"), "sx-n": probe("--fk-a"), "sx-t": probe("--fk-c") },
          card: getComputedStyle(boxes[0]).backgroundColor,
          runs: boxes.map(runs),
          text: boxes.map((b) => b.querySelector("pre")?.textContent),
        };
      });
      deepStrictEqual(got.runs[0]?.map(([c, t]) => [c, t]), [["sx-c", "// note"], ["sx-k", "fn"], ["sx-t", "main"], ["sx-k", "let"], ["sx-s", '"x"'], ["sx-n", "42"]]);
      for (const i of [1, 2, 3, 4, 6]) ok((got.runs[i]?.length ?? 0) > 1, `${i}: ${JSON.stringify(got.runs[i])}`);
      deepStrictEqual(got.runs[5], []);
      strictEqual(got.text[5], 'fn main() { "x" 42 }');
      for (const [cls, , colour] of got.runs.flat()) {
        strictEqual(colour, got.tokens[cls], cls);
        ok(contrast(colour, got.card) >= 4.5, `${cls} ${colour} on ${got.card}: ${contrast(colour, got.card).toFixed(2)}`);
      }
      await p.close();
    });
  }

  test(`${r}: a streaming code part draws its open string coloured and settles without a fault`, async () => {
    const p = await drawn(browser, r, streaming);
    const runs = await p.evaluate(() => [...document.querySelectorAll(".pcode pre [class^=sx-]")].map((s) => [s.className, s.textContent]));
    deepStrictEqual(runs, [["sx-k", "fn"], ["sx-t", "a"], ["sx-s", '"open']]);
    await p.close();
  });

  for (const width of [390, 1440]) {
    test(`${r} at ${width}: a 2,000-line file draws its gutter, a number's tap sends its line, and the gutter stays put while the code scrolls sideways`, async () => {
      const p = await drawn(browser, r, numbered, { width, height: 844 });
      const nos = p.locator(".pcode .cno");
      strictEqual(await nos.count(), 2000);
      strictEqual(await nos.nth(1233).textContent(), "1234");
      const line = p.getByRole("button", { name: "Line 1234" });
      await line.scrollIntoViewIfNeeded();
      const box = await line.boundingBox();
      ok(box && box.height >= (width < 600 ? 44 : 1), `tap target ${JSON.stringify(box)}`);
      await line.click();
      const sent = await p.evaluate(() => window.sent);
      strictEqual(sent.length, 1);
      deepStrictEqual([sent[0].action, sent[0].values], ["why", { line: 1234 }]);
      const moved = await p.evaluate(() => {
        const pre = document.querySelector(".pcode pre");
        const no = pre.querySelector(".cno");
        const ctx = pre.querySelector(".ctx");
        const [n0, c0] = [no.getBoundingClientRect().left, ctx.getBoundingClientRect().left];
        pre.scrollLeft = 120;
        return { scrolled: pre.scrollLeft, gutter: no.getBoundingClientRect().left - n0, code: ctx.getBoundingClientRect().left - c0 };
      });
      ok(moved.scrolled > 0, JSON.stringify(moved));
      strictEqual(moved.gutter, 0);
      strictEqual(moved.code, -moved.scrolled);
      await p.close();
    });
  }
}
