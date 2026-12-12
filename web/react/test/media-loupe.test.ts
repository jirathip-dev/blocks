import { deepStrictEqual, ok, strictEqual } from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { webkit } from "playwright";
import { shot } from "../../shot/shot.ts";
import { drawn } from "./pair.ts";

const css = [new URL("../../../fixtures/gesture/still.css", import.meta.url).pathname];
const chart =
  "data:image/svg+xml," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="200"><rect width="300" height="200" fill="#fff"/><path d="M0 100H300M150 0V200" stroke="#999" stroke-width="1"/><path d="M20 170L280 30" stroke="#111" stroke-width="1.5"/></svg>',
  );
const base = JSON.parse(readFileSync(new URL("../../../fixtures/gesture/media.json", import.meta.url), "utf8")).block;
const traced = { ...base, src: chart, width: 300, height: 200, tools: ["pin"] };
const screen = { type: "screen", id: "s", title: "Trace", blocks: [traced] };
const surface = { draw: { tool: "pin", group: "range" } };
const sent = (values) => [{ screen: "s", action: "marks", block: "photo", values }];

let browser;
before(async () => (browser = await webkit.launch()));
after(() => browser.close());

for (const adapter of ["html", "react"] as const) {
  test(`${adapter}: holding a pin gesture draws the loupe with a crosshair and release hides it`, async () => {
    const place = await shot({
      screen,
      css,
      size: "390x844",
      adapter,
      check: true,
      browser,
      steps: [
        { shot: { name: "before" } },
        { gesture: { id: "photo", grab: surface, via: "pointer", reach: [[30, 20]], hold: true } },
        { shot: { name: "held" } },
        { release: {} },
        { shot: { name: "after" } },
      ],
    });
    deepStrictEqual(place.faults, [], `${adapter} place faults`);
    ok(!place.pngs.before.equals(place.pngs.held), `${adapter} loupe shown while placing`);
    ok(!place.pngs.held.equals(place.pngs.after), `${adapter} loupe gone after release`);
    deepStrictEqual(place.report.sent, sent({ draw: { kind: "pin", at: [0.6, 0.6], group: "range" } }));

    const tapHold = await shot({
      screen,
      css,
      size: "390x844",
      adapter,
      check: true,
      browser,
      steps: [
        { shot: { name: "before" } },
        { gesture: { id: "photo", grab: surface, via: "pointer", reach: [], hold: true } },
        { shot: { name: "held" } },
        { release: {} },
        { shot: { name: "after" } },
      ],
    });
    deepStrictEqual(tapHold.faults, [], `${adapter} tap-hold faults`);
    ok(!tapHold.pngs.before.equals(tapHold.pngs.held), `${adapter} loupe shown on press before moving`);
    ok(!tapHold.pngs.held.equals(tapHold.pngs.after), `${adapter} loupe gone after tap-hold release`);
    deepStrictEqual(tapHold.report.sent, sent({ draw: { kind: "pin", at: [0.5, 0.5], group: "range" } }));

    const move = await shot({
      screen,
      css,
      size: "390x844",
      adapter,
      check: true,
      browser,
      steps: [
        { shot: { name: "before" } },
        { gesture: { id: "photo", grab: { body: "m3" }, via: "pointer", reach: [[30, -20]], hold: true } },
        { shot: { name: "held" } },
        { release: {} },
        { shot: { name: "after" } },
      ],
    });
    deepStrictEqual(move.faults, [], `${adapter} move faults`);
    ok(!move.pngs.before.equals(move.pngs.held), `${adapter} loupe shown while moving pin`);
    ok(!move.pngs.held.equals(move.pngs.after), `${adapter} loupe gone after move release`);
    deepStrictEqual(move.report.sent, sent({ move: { id: "m3", at: [0.42, 0.37] } }));
  });

  test(`${adapter}: the loupe magnifies the picture and marks, clears the finger, flips near the top, and skips non-pins`, async () => {
    const p = await drawn(browser, adapter, traced, { width: 390, height: 844 });
    try {
      const pic = await p.locator(".mks").boundingBox();
      const [px, py] = [pic.x + pic.width * 0.5, pic.y + pic.height * 0.6];
      await p.mouse.move(px, py);
      await p.mouse.down();
      const lp = p.locator(".mklp");
      strictEqual(await lp.count(), 1);
      strictEqual(await lp.getAttribute("aria-hidden"), "true");
      strictEqual(await lp.locator(".mklpx line").count(), 8);
      strictEqual(await lp.locator(".mklps img").count(), 1);
      strictEqual(await lp.locator(".mklps svg.mkv").count(), 1);
      ok((await lp.locator(".mklps .mkla").count()) >= 1);
      const box = await lp.boundingBox();
      ok(Math.abs(box.width - 96) <= 2 && Math.abs(box.height - 96) <= 2);
      ok(box.y + box.height < py || box.y > py, "offset vertically from pointer");
      const stage = await lp.locator(".mklps").evaluate((e) => ({ w: parseFloat(e.style.width), t: e.style.transform }));
      ok(stage.w > pic.width * 3, "picture magnified inside loupe");
      await p.mouse.move(px + 25, py + 15, { steps: 3 });
      const moved = await lp.locator(".mklps").evaluate((e) => e.style.transform);
      ok(moved !== stage.t, "loupe tracks pointer movement");
      await p.mouse.up();
      strictEqual(await lp.count(), 0);

      await p.mouse.move(pic.x + 100, pic.y + 4);
      await p.mouse.down();
      const topBox = await lp.boundingBox();
      ok(topBox.y >= 0 && topBox.y + topBox.height <= 844, "stays in viewport near top");
      ok(topBox.y > pic.y + 4 || topBox.y + topBox.height < pic.y + 4, "never covers pointer near top");
      await p.mouse.up();
      strictEqual(await lp.count(), 0);

      const pin = await p.locator('[data-key="m3"]').boundingBox();
      await p.mouse.move(pin.x + pin.width / 2, pin.y + pin.height / 2);
      await p.mouse.down();
      strictEqual(await lp.count(), 1);
      strictEqual(await lp.locator('.mklps .mkla[data-mark="m3"]').count(), 0, "active pin does not block crosshair");
      ok((await lp.locator(".mklps .mkla").count()) >= 1, "other marks remain visible");
      await p.mouse.up();
      strictEqual(await lp.count(), 0);

      const arrow = await p.locator('[data-key="m1"]').boundingBox();
      await p.mouse.move(arrow.x + arrow.width / 2, arrow.y + arrow.height / 2);
      await p.mouse.down();
      strictEqual(await lp.count(), 0, "moving a non-pin mark shows no loupe");
      await p.mouse.up();
    } finally {
      await p.close();
    }

    const arrows = await drawn(browser, adapter, { ...traced, tools: ["arrow"] }, { width: 390, height: 844 });
    try {
      const pic = await arrows.locator(".mks").boundingBox();
      await arrows.mouse.move(pic.x + pic.width / 2, pic.y + pic.height / 2);
      await arrows.mouse.down();
      strictEqual(await arrows.locator(".mklp").count(), 0, "non-pin tool shows no loupe");
      await arrows.mouse.up();
    } finally {
      await arrows.close();
    }
  });
}
