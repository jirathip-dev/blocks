import { deepStrictEqual } from "node:assert/strict";
import { test } from "node:test";
import { open } from "./webkit.ts";

const web = open({ width: 390, height: 844 });

const TONES = { ok: "--g", warn: "--a", bad: "--r", info: "--link", mute: "--mute" };

const draw = (tones) =>
  web.page.evaluate((tones) => {
    const B = window.B;
    const ctx = { screen: "s", act: async () => true, tap: () => {}, open: new Set(), theme: B.plain, store: { get: () => null, put: () => {} } };
    const blocks = [{ type: "text", id: "plain", markdown: "Plain" }, ...Object.keys(tones).map((tone) => ({ type: "text", id: tone, tone, markdown: tone }))];
    const root = document.getElementById("root");
    root.replaceChildren(B.render({ type: "screen", id: "s", blocks }, ctx));
    const probe = (v) => {
      const p = root.appendChild(document.createElement("span"));
      p.style.color = `var(${v})`;
      const c = getComputedStyle(p).color;
      p.remove();
      return c;
    };
    const txt = [...root.querySelectorAll(".txt")];
    const color = (e) => getComputedStyle(e).color;
    return {
      drawn: Object.fromEntries(txt.slice(1).map((e) => [e.textContent, color(e)])),
      want: Object.fromEntries(Object.entries(tones).map(([t, v]) => [t, probe(v)])),
      plain: color(txt[0]),
      around: color(txt[0].parentElement),
    };
  }, tones);

test("a text block draws in its tone's colour, the one the other kinds use, and with no tone in the plain text colour", async () => {
  const { drawn, want, plain, around } = await draw(TONES);
  deepStrictEqual(drawn, want);
  deepStrictEqual(plain, around);
});

test("a markdown text block draws Copy beside each code fence's language, copies its text, and resets after 1.5s", async () => {
  const r = await web.page.evaluate(async () => {
    const B = window.B;
    const copied = [];
    const timers = [];
    const origSet = window.setTimeout;
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: async (t) => void copied.push(t) } });
    window.setTimeout = (fn, ms) => (timers.push({ fn, ms }), timers.length);
    try {
      const ctx = { screen: "s", act: async () => true, tap: () => {}, open: new Set(), theme: B.plain, store: { get: () => null, put: () => {} } };
      const root = document.getElementById("root");
      const md = "Run:\n```sh\njust gen\necho ok\n```\nPlain:\n```\nno-lang\n```";
      root.replaceChildren(B.render({ type: "screen", id: "s", blocks: [{ type: "text", id: "t", markdown: md }] }, ctx));
      const boxes = [...root.querySelectorAll(".pcode")];
      const langRect = boxes[0].querySelector(".pcode-l").getBoundingClientRect();
      const btnRect = boxes[0].querySelector(".cpy").getBoundingClientRect();
      const beside = btnRect.left >= langRect.right && Math.abs(btnRect.top - langRect.top) < btnRect.height;
      const labels = () => boxes.map((b) => b.querySelector(".cpy").textContent);
      const before = labels();
      boxes[0].querySelector(".cpy").click();
      await Promise.resolve();
      const mid = labels();
      boxes[1].querySelector(".cpy").click();
      await Promise.resolve();
      const both = labels();
      const waits = timers.map((t) => t.ms);
      for (const t of timers) t.fn();
      return {
        beside,
        langs: boxes.map((b) => b.querySelector(".pcode-l")?.textContent ?? null),
        before,
        mid,
        both,
        after: labels(),
        waits,
        copied,
      };
    } finally {
      window.setTimeout = origSet;
    }
  });
  deepStrictEqual(r, {
    beside: true,
    langs: ["sh", null],
    before: ["Copy", "Copy"],
    mid: ["Copied", "Copy"],
    both: ["Copied", "Copied"],
    after: ["Copy", "Copy"],
    waits: [1500, 1500],
    copied: ["just gen\necho ok", "no-lang"],
  });
});

