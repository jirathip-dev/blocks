import { deepStrictEqual, ok, strictEqual } from "node:assert/strict";
import { test } from "node:test";
import { defaultStyle } from "../../src/gen/schemes.ts";
import { open, openReact } from "./webkit.ts";

const web = open({ width: 390, height: 900 });
const moods = ["idle", "curious", "busy", "happy", "needs-you"];
const said = (mood, i) => ({ type: "message", id: `m-${mood}`, role: "agent", name: `Bird ${i}`, mood, blocks: [{ type: "text", id: `t-${mood}`, value: mood }] });
const flock = { type: "list", id: "l", rows: [{ type: "row", id: "crew", title: "Flock", figure: { avatars: [{ name: "Pip", mood: "happy" }, { name: "Wren", mood: "curious" }, { name: "Scout", mood: "busy" }] } }] };
const chat = (screen, list = moods) => ({ type: "screen", id: screen, blocks: [flock, ...list.map(said)] });
const scout = (mood) => ({ type: "screen", id: "change", blocks: [{ ...said(mood, 0), id: "scout" }] });

const draw = (s) =>
  web.page.evaluate(
    ([s, style]) => {
      for (const [k, v] of Object.entries(style)) document.documentElement.style.setProperty(k, v);
      const B = window.B;
      const ctx = { screen: s.id, act: async () => true, tap: () => {}, open: new Set(), theme: B.plain, store: { get: () => null, put: () => {} } };
      document.getElementById("root").replaceChildren(B.render(s, ctx));
    },
    [s, defaultStyle],
  );

const faces = () =>
  web.page.evaluate(() =>
    [...document.querySelectorAll("[data-mood]")].map((f) => {
      const s = getComputedStyle(f);
      return { mood: f.dataset.mood, running: f.getAnimations().map((a) => a.animationName), transform: s.transform, ring: (s.boxShadow.match(/rgb/g) ?? []).length === 2 };
    }),
  );

test("each mood plays its own motion on its face: curious tilts, busy pecks, happy hops, needs-you wiggles in a still ring", async () => {
  await draw(chat("moving"));
  const all = await faces();
  deepStrictEqual(
    all.map((f) => [f.mood, f.running]),
    [["happy", ["mood-happy"]], ["curious", ["mood-curious"]], ["busy", ["mood-busy"]], ...moods.map((m) => [m, [m === "idle" ? "mood-rest" : `mood-${m}`]])],
  );
  deepStrictEqual(all.map((f) => f.ring), [false, false, false, false, false, false, false, true]);
  const asks = await web.page.evaluate(() => document.querySelector("#m-needs-you .b-sr, [data-id=m-needs-you] .b-sr")?.textContent ?? [...document.querySelectorAll(".b-sr")].map((e) => e.textContent).join("|"));
  ok(asks.includes(", needs you"), asks);
});

test("with Reduce Motion every mood face is drawn still at rest with no animation, and needs-you keeps only its ring", async () => {
  await web.page.emulateMedia({ reducedMotion: "reduce" });
  await draw(chat("still"));
  const all = await faces();
  await web.page.emulateMedia({ reducedMotion: "no-preference" });
  strictEqual(all.length, 8);
  deepStrictEqual(
    all.map((f) => [f.mood, f.running, f.transform]),
    all.map((f) => [f.mood, [], "none"]),
  );
  deepStrictEqual(all.filter((f) => f.ring).map((f) => f.mood), ["needs-you"]);
});

test("a changed mood eases back from the pose it drew, then plays; a redraw with the same mood keeps its place", async () => {
  await draw(scout("curious"));
  await web.page.waitForTimeout(400);
  await draw(scout("curious"));
  const kept = await web.page.evaluate(() => {
    const f = document.querySelector(".mav[data-mood]");
    return { at: parseFloat(f.style.getPropertyValue("--at")), chg: f.dataset.chg ?? null };
  });
  ok(kept.at <= -300, `the same mood keeps its place: ${kept.at}`);
  strictEqual(kept.chg, null);
  await draw(scout("busy"));
  const changed = await web.page.evaluate(() => {
    const f = document.querySelector(".mav[data-mood]");
    return { mood: f.dataset.mood, chg: f.dataset.chg, was: f.style.getPropertyValue("--was"), running: f.getAnimations().map((a) => a.animationName) };
  });
  deepStrictEqual([changed.mood, changed.chg, changed.running], ["busy", "", ["mood-back", "mood-busy"]]);
  ok(changed.was.startsWith("matrix"), `it eases back from the tilt it drew: ${changed.was}`);
});

test("React draws each mood's face with the same motion and draws it still under Reduce Motion", async () => {
  const { browser, page } = await openReact();
  const draw = () =>
    page.evaluate(
      ([s, style]) => {
        for (const [k, v] of Object.entries(style)) document.documentElement.style.setProperty(k, v);
        window.R.boot(document.getElementById("root"), s, { sent: () => true, dropped: () => {} });
      },
      [chat("react"), defaultStyle],
    );
  const look = () => page.evaluate(() => [...document.querySelectorAll("[data-mood]")].map((f) => [f.dataset.mood, f.getAnimations().length > 0, getComputedStyle(f).transform]));
  await draw();
  await page.waitForFunction(() => document.querySelectorAll("[data-mood]").length === 8);
  const moving = await look();
  deepStrictEqual(moving.map(([m, a]) => [m, a]), [["happy", true], ["curious", true], ["busy", true], ...moods.map((m) => [m, true])]);
  await page.emulateMedia({ reducedMotion: "reduce" });
  const still = await look();
  deepStrictEqual(still, still.map(([m]) => [m, false, "none"]));
  await browser.close();
});
