import { deepStrictEqual, strictEqual } from "node:assert/strict";
import { after, before, test } from "node:test";
import { webkit } from "playwright";
import { drawn } from "./pair.ts";

const pic = (id, caption) => ({ type: "media", id, src: `/media/${id}.png`, alt: `photo ${id}`, width: 300, height: 200, ...(caption ? { caption } : {}) });
const set = { type: "section", id: "set", blocks: [pic("a", "front"), pic("b"), { type: "media", id: "v", src: "/media/v.mp4", alt: "clip", width: 300, height: 200, video: true }, { ...pic("d"), tools: ["pin"], draw: { action: "marks", name: "draw" } }] };
const ran = { type: "run", id: "ran", action: "approve", command: "cargo test", sha: "4f2a9c1", settled: { text: "ran, exit 0", tone: "ok", reopen: "show output" } };
let browser;
before(async () => (browser = await webkit.launch()));
after(() => browser.close());

for (const r of ["html", "react"] as const) {
  for (const width of [390, 1440]) {
    test(`${r} at ${width}: a picture opens full screen, steps to the next by key and button, and closes by Esc, ✕ and a swipe down`, async () => {
      const p = await drawn(browser, r, set, { width, height: 844 });
      const shown = () => p.evaluate(() => {
        const d = document.querySelector("dialog.mfv");
        const i = d?.querySelector("img.mfi");
        return d ? { open: d.open, src: i?.getAttribute("src"), alt: i?.getAttribute("alt"), label: d.getAttribute("aria-label"), cap: d.querySelector(".mfc")?.hidden ? null : d.querySelector(".mfc")?.textContent, prev: d.querySelector(".mfp")?.disabled, next: d.querySelector(".mfn")?.disabled, focus: document.activeElement?.className } : null;
      });
      const openers = await p.locator(".mfo").evaluateAll((es) => es.map((e) => e.getAttribute("aria-label")));
      deepStrictEqual(openers, ["Open full screen: photo a", "Open full screen: photo b"]);
      await p.locator(".mfo").first().click();
      deepStrictEqual(await shown(), { open: true, src: "/media/a.png", alt: "photo a", label: "photo a", cap: "front", prev: true, next: false, focus: "mfx" });
      await p.keyboard.press("ArrowRight");
      deepStrictEqual(await shown(), { open: true, src: "/media/b.png", alt: "photo b", label: "photo b", cap: null, prev: false, next: true, focus: "mfx" });
      await p.locator(".mfp").click();
      strictEqual((await shown())?.src, "/media/a.png");
      await p.keyboard.press("Escape");
      strictEqual(await shown(), null);
      strictEqual(await p.evaluate(() => document.activeElement?.getAttribute("aria-label")), "Open full screen: photo a");
      await p.locator(".mfo").nth(1).click();
      await p.locator(".mfx").click();
      strictEqual(await shown(), null);
      await p.locator(".mfo").nth(1).click();
      await p.locator("dialog.mfv").dispatchEvent("pointerdown", { pointerType: "touch", clientY: 100 });
      await p.locator("dialog.mfv").dispatchEvent("pointercancel", { pointerType: "touch", clientY: 100 });
      await p.locator("dialog.mfv").dispatchEvent("pointerup", { pointerType: "touch", clientY: 300 });
      strictEqual((await shown())?.open, true, "a cancelled press is no swipe");
      await p.locator("dialog.mfv").dispatchEvent("pointerdown", { pointerType: "touch", clientY: 100 });
      await p.locator("dialog.mfv").dispatchEvent("pointerup", { pointerType: "touch", clientY: 300 });
      strictEqual(await shown(), null);
      await p.close();
    });
  }

  test(`${r}: a settled run draws its one line and opens its whole block under its reopen`, async () => {
    const p = await drawn(browser, r, ran, { width: 390, height: 844 });
    const seen = () => p.evaluate(() => ({ line: document.querySelector(".b-run > details.stx > summary.stl")?.textContent, cmd: document.querySelector(".stb .cmd")?.checkVisibility() ?? null }));
    deepStrictEqual(await seen(), { line: "✓ran, exit 0show output", cmd: false });
    await p.locator("summary.stl").click();
    deepStrictEqual(await seen(), { line: "✓ran, exit 0show output", cmd: true });
    await p.close();
  });
}

test("react: an act's haptic posts the same action as the act without it, and plays it", async () => {
  const hero = (haptic) => ({ type: "hero", id: "h", title: "Go", actions: [{ label: "Start", action: "start", ...(haptic ? { haptic } : {}) }] });
  const sent = async (b) => {
    const p = await drawn(browser, "react", b);
    await p.evaluate(() => Object.defineProperty(navigator, "vibrate", { value: (x) => (window.buzz = [...(window.buzz ?? []), x]), configurable: true }));
    await p.locator(".b-hero__actions button").click();
    const out = await p.evaluate(() => ({ sent: window.sent, buzz: window.buzz ?? [] }));
    await p.close();
    return out;
  };
  const [felt, plain] = [await sent(hero("light")), await sent(hero())];
  deepStrictEqual(felt.sent, plain.sent);
  strictEqual(felt.sent.length, 1);
  deepStrictEqual([felt.buzz, plain.buzz], [[[10]], []]);
});
