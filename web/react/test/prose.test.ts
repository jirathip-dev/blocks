import { deepStrictEqual, ok, strictEqual } from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { webkit } from "playwright";
import { reactJs } from "../../shot/shot.ts";
import { bundle } from "./pair.ts";

const html = bundle('export { render } from "./src/render/block.ts"; export { plain } from "./src/theme.ts";');
const css = readFileSync(new URL("../../dist/blocks.css", import.meta.url), "utf8");
const fixture = JSON.parse(readFileSync(new URL("../../../fixtures/screens/prose-rhythm.json", import.meta.url), "utf8"));

let browser;
before(async () => (browser = await webkit.launch()));
after(() => browser.close());

test("React and DOM render identical prose rhythm attributes and inline custom properties", async () => {
  const p = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await p.setContent("<base href=https://x.test/><div id=html></div><div id=react></div>");
  await p.addStyleTag({ content: css });
  await p.addScriptTag({ content: reactJs() });
  await p.addScriptTag({ content: html });
  const got = await p.evaluate(async (screen) => {
    const ctx = { screen: screen.id, act: async () => true, tap: () => {}, open: new Set(["chat-tool"]), theme: window.H.plain, store: { get: () => null, put: () => {} }, held: new Map() };
    const a = document.getElementById("html");
    const r = document.getElementById("react");
    a.replaceChildren(window.H.render(screen, ctx));
    window.R.boot(r, screen, { sent: () => true, dropped: () => {} });
    await new Promise((t) => requestAnimationFrame(t));
    const read = (root, id) => {
      const el = root.querySelector(`[data-id="${id}"]`);
      return {
        rhythm: el?.getAttribute("data-rhythm") ?? null,
        flow: el?.style.getPropertyValue("--pr-flow") ?? "",
        size: el?.style.getPropertyValue("--pr-size") ?? "",
        leading: el?.style.getPropertyValue("--pr-leading") ?? "",
        busy: el?.getAttribute("aria-busy") ?? null,
      };
    };
    return ["doc-standalone", "card-body", "knobs-override", "foot-md", "chat-prose"].map((id) => [
      id,
      read(a, id),
      read(r, id),
    ]);
  }, fixture);
  for (const [id, dom, react] of got) {
    deepStrictEqual(react, dom, `parity mismatch on ${id}`);
  }
  const override = got.find(([id]) => id === "knobs-override")?.[2];
  strictEqual(override?.rhythm, "doc");
  strictEqual(override?.flow, "0.65");
  await p.close();
});

test("React streaming prose preserves settled part nodes and 0 px settled y across appends", async () => {
  const { apply } = await import("../../src/core/apply.ts");
  const start = {
    type: "screen",
    id: "s",
    blocks: [
      {
        type: "message",
        id: "m",
        role: "agent",
        name: "Scout",
        blocks: [
          {
            type: "prose",
            id: "p",
            streaming: true,
            parts: [{ part: "heading", level: 2, spans: [{ text: "Heading" }] }],
          },
        ],
      },
    ],
  };
  const step1 = apply(start, [{ op: "append", id: "p", parts: [{ part: "para", spans: [{ text: "First line" }] }] }]);
  const step2 = apply(step1, [
    { op: "append", id: "p", parts: [{ part: "list", ordered: false, items: [[{ text: "One" }]] }] },
    { op: "append", id: "p", parts: [{ part: "list", ordered: false, depth: 1, items: [[{ text: "Sub" }]] }] },
    { op: "merge", id: "p", fields: { streaming: false } },
  ]);
  const p = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await p.setContent("<base href=https://x.test/><div id=react></div>");
  await p.addStyleTag({ content: css });
  await p.addScriptTag({ content: reactJs() });
  const r = await p.evaluate(
    async ([s0, s1, s2]) => {
      const root = document.getElementById("react");
      const handle = window.R.boot(root, s0, { sent: () => true, dropped: () => {} });
      const tick = () => new Promise((t) => requestAnimationFrame(() => requestAnimationFrame(t)));
      await tick();
      const h2 = root.querySelector('[data-id="p"] h2');
      const y0 = h2.getBoundingClientRect().top;
      handle.set(s1);
      await tick();
      const y1 = root.querySelector('[data-id="p"] h2').getBoundingClientRect().top;
      const sameNode = root.querySelector('[data-id="p"] h2') === h2;
      handle.set(s2);
      await tick();
      const y2 = root.querySelector('[data-id="p"] h2').getBoundingClientRect().top;
      return { sameNode, dy1: Math.abs(y1 - y0), dy2: Math.abs(y2 - y0) };
    },
    [start, step1, step2],
  );
  ok(r.sameNode, "settled h2 node preserved");
  ok(r.dy1 <= 0.01 && r.dy2 <= 0.01, `y shifted: ${JSON.stringify(r)}`);
  await p.close();
});
