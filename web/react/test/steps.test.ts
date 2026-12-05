import { deepStrictEqual, ok, strictEqual } from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { buildSync } from "esbuild";
import { webkit } from "playwright";
import { reactJs } from "../../shot/shot.ts";
import { defaultPair } from "../../src/gen/schemes.ts";
import { css as look } from "../../src/theme.ts";

const web = fileURLToPath(new URL("../../", import.meta.url));
const html = buildSync({ stdin: { contents: 'export { render } from "./src/render/block.ts"; export { plain } from "./src/theme.ts";', resolveDir: web, loader: "ts" }, bundle: true, format: "iife", globalName: "H", write: false }).outputFiles[0].text;
const css = readFileSync(new URL("../../dist/blocks.css", import.meta.url), "utf8");
const screen = JSON.parse(readFileSync(new URL("../../../fixtures/screens/steps-dots.json", import.meta.url), "utf8"));

async function drawn(p, s) {
  await p.evaluate((s) => {
    const ctx = { screen: s.id, act: async () => true, tap: () => {}, open: new Set(), theme: window.H.plain, store: { get: () => null, put: () => {} }, held: new Map() };
    document.getElementById("html").replaceChildren(window.H.render(s, ctx));
    if (window.view) window.view.set(s);
    else window.view = window.R.boot(document.getElementById("react"), s, { sent: () => true, dropped: () => {} });
  }, s);
  await p.waitForFunction(() => document.querySelector("#react .b-steps"));
}

test("steps with style dots draw a dot per step, done, current and to do apart, no labels, named by the current step in HTML and React", async () => {
  const browser = await webkit.launch();
  try {
  const p = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await p.setContent("<base href=https://x.test/><div id=html></div><div id=react></div>");
  await p.addScriptTag({ content: reactJs() });
  await p.addScriptTag({ content: html });
  await p.addStyleTag({ content: css });
  await p.addStyleTag({ content: look(defaultPair.light) });
  await drawn(p, screen);
  for (const root of ["#html", "#react"]) {
    const seen = await p.evaluate((root) => {
      const box = document.querySelector(`${root} .b-steps`);
      const ol = box.querySelector("ol.spo");
      const dots = [...ol.children].map((li) => {
        const r = li.getBoundingClientRect();
        const c = getComputedStyle(li);
        return { cls: li.className, name: li.getAttribute("aria-label"), current: li.getAttribute("aria-current"), w: r.width, h: r.height, top: r.top, fill: c.backgroundColor };
      });
      return { kind: ["spd", "sp"].find((c) => box.classList.contains(c)), name: ol.getAttribute("aria-label"), text: box.textContent, dots };
    }, root);
    strictEqual(seen.kind, "spd", root);
    strictEqual(seen.name, "Step 2 of 4: Address", root);
    strictEqual(seen.text, "", `${root}: no step label is drawn`);
    deepStrictEqual(
      seen.dots.map((d) => [d.cls, d.name, d.current]),
      [
        ["done", "Step 1 of 4: Cart, done", null],
        ["now", "Step 2 of 4: Address, current", "step"],
        ["todo", "Step 3 of 4: Payment, to do", null],
        ["todo", "Step 4 of 4: Review, to do", null],
      ],
      root,
    );
    const [done, now, todo] = seen.dots;
    ok(seen.dots.every((d) => d.top === done.top && d.h === done.h && d.h > 0), `${root}: one line of dots`);
    ok(now.w > done.w && done.w === todo.w, `${root}: the current dot is wider`);
    ok(done.fill === now.fill && done.fill !== todo.fill, `${root}: done and current are filled, to do is not`);
  }
  const plain = structuredClone(screen);
  delete plain.blocks[0].style;
  await drawn(p, plain);
  for (const root of ["#html", "#react"]) {
    deepStrictEqual(
      await p.evaluate((root) => [["spd", "sp"].find((c) => document.querySelector(`${root} .b-steps`).classList.contains(c)), document.querySelectorAll(`${root} .spo`).length, document.querySelectorAll(`${root} .spl .spn`).length], root),
      ["sp", 0, 4],
      `${root}: without style it is the stepper`,
    );
  }
  } finally {
    await browser.close();
  }
});
