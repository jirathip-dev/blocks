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
