import { deepStrictEqual, ok, strictEqual } from "node:assert/strict";
import { after, before, test } from "node:test";
import { webkit } from "playwright";
import { drawn } from "./pair.ts";

const ada = { type: "tick", name: "ada", label: "Ada Lovelace", sub: "Rigger · 07:00–15:30", on: true, value: "8", keyboard: "number", was: "8 h" };
const bo = { type: "tick", name: "bo", label: "Bo Diddley", sub: "Driver", on: true, value: "7.5", keyboard: "number", error: "Unsure: read as 7.5" };
const cy = { type: "tick", name: "cy", label: "Cy Young", sub: "Loader", value: "6", keyboard: "number", doc: "not on the sheet" };
const crew = (fields) => ({ type: "config", id: "crew", submit: { action: "confirm", label: "Confirm" }, fields });
let browser;
before(async () => (browser = await webkit.launch()));
after(() => browser.close());

const page = (r, block) => drawn(browser, r, block, { width: 390, height: 844 });

const amount = (p, name) => p.locator(`.fd.tk input[name="${name}"]`);
const box = (p, label) => p.locator(`.fd.tk input[type=checkbox][aria-label="${label}"]`);
const confirm = (p) => p.locator("button", { hasText: "Confirm" });

for (const r of ["html", "react"] as const) {
  test(`${r}: at 390 wide a tick row is one line, box, title over subtitle, amount at the end, its note in its tone under the amount`, async () => {
    const p = await page(r, crew([ada, bo, cy]));
    const rows = await p.locator(".fd.tk").evaluateAll((all) =>
      all.map((row) => {
        const at = (sel) => {
          const b = (sel === "row" ? row : row.querySelector(sel))?.getBoundingClientRect();
          return b && { top: b.top, bottom: b.bottom, left: b.left, right: b.right };
        };
        const note = row.querySelector(".ta > .fn");
        return { box: at("input[type=checkbox]"), title: at(".fk"), sub: at(".fu"), input: at(".ta > input"), note: at(".ta > .fn"), row: at("row"), tone: note?.className, said: note?.textContent };
      }),
    );
    deepStrictEqual(
      rows.map((x) => [x.tone, x.said]),
      [
        ["fn was", "was 8 h"],
        ["fn err", "Unsure: read as 7.5"],
        ["fn", "not on the sheet"],
      ],
    );
    for (const x of rows) {
      ok(x.row.right <= 390, `the row fits 390: ${x.row.right}`);
      ok(x.box.top < x.input.bottom && x.input.top < x.box.bottom, "the box and the amount share a line");
      ok(x.title.top < x.input.bottom && x.input.top < x.title.bottom, "the title and the amount share a line");
      ok(x.box.right <= x.title.left && x.title.right <= x.input.left, "box, title, amount from start to end");
      ok(x.sub.top >= x.title.bottom - 1 && x.sub.right <= x.input.left, "the subtitle sits under the title");
      ok(x.row.right - x.input.right < 2, "the amount sits at the row's end");
      ok(x.note.top >= x.input.bottom - 1 && x.note.left >= x.input.left - 1 && x.note.right <= x.input.right + 1, "the note wraps under the amount");
    }
    await p.close();
  });

  test(`${r}: an unticked row's amount is off, an error holds the submit until its amount changes, and each row sends its amount or false`, async () => {
    const p = await page(r, crew([ada, bo, cy]));
    deepStrictEqual(await Promise.all(["ada", "bo", "cy"].map((n) => amount(p, n).isDisabled())), [false, false, true]);
    strictEqual(await amount(p, "ada").getAttribute("inputmode"), "decimal");
    strictEqual(await confirm(p).isDisabled(), true, "the error holds the submit");
    await amount(p, "bo").fill("7");
    strictEqual(await confirm(p).isDisabled(), false, "a changed amount lets it go");
    await box(p, "Cy Young").click();
    await box(p, "Ada Lovelace").click();
    deepStrictEqual(await Promise.all(["ada", "cy"].map((n) => amount(p, n).isDisabled())), [true, false]);
    await confirm(p).click();
    await p.waitForFunction(() => window.sent.length === 1);
    deepStrictEqual(await p.evaluate(() => window.sent.map((a) => a.values)), [{ ada: false, bo: "7", cy: "6" }]);
    await p.close();
  });

  test(`${r}: a was or doc note never holds the submit, and unticking the row with an error lets it go`, async () => {
    const p = await page(r, crew([ada, cy]));
    strictEqual(await confirm(p).isDisabled(), false);
    await p.close();
    const q = await page(r, crew([bo]));
    strictEqual(await confirm(q).isDisabled(), true);
    await box(q, "Bo Diddley").click();
    strictEqual(await confirm(q).isDisabled(), false);
    await q.close();
  });
}
