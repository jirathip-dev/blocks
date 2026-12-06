import { deepStrictEqual, ok, strictEqual } from "node:assert/strict";
import { test } from "node:test";
import { webkit } from "playwright";
import { fixture, paired } from "./pair.ts";

const screen = fixture("upload-photo");
const jpeg = (name) => ({ name, mimeType: "image/jpeg", buffer: Buffer.alloc(2048) });

async function drawn(p, s) {
  await p.evaluate((s) => {
    window.got = [];
    const file = (_, a) => (window.got.push(a.name), Promise.resolve({ id: `f-${window.got.length}`, name: a.name }));
    const ctx = { screen: s.id, file, act: async () => true, tap: () => {}, open: new Set(), theme: window.H.plain, store: { get: () => null, put: () => {} }, held: new Map() };
    document.getElementById("html").replaceChildren(window.H.render(s, ctx));
    const into = document.createElement("div");
    document.getElementById("react").replaceChildren(into);
    window.R.boot(into, s, { sent: () => true, dropped: () => {}, file });
  }, s);
  await p.waitForFunction(() => document.querySelector("#react [data-field]"));
}

const seen = (p, root) =>
  p.evaluate((root) => {
    const box = document.querySelector(`${root} [data-field]`);
    const input = box.querySelector("input[type=file]");
    return {
      capture: input.getAttribute("capture"),
      accept: input.getAttribute("accept"),
      multiple: input.multiple,
      buttons: [...box.querySelectorAll("button")].map((b) => b.getAttribute("aria-label") ?? b.textContent),
      thumb: box.querySelector("img.fut")?.getAttribute("src") ?? null,
    };
  }, root);

test("an upload with style photo is one take-photo button asking for the camera, then the photo's thumbnail with retake and remove, in HTML and React", async () => {
  const browser = await webkit.launch();
  try {
    const p = await paired(browser);
    for (const root of ["#html", "#react"]) {
      await drawn(p, screen);
      const empty = await seen(p, root);
      deepStrictEqual([empty.capture, empty.accept, empty.multiple, empty.buttons, empty.thumb], ["environment", "image/*", false, ["take photo: Proof of delivery"], null], root);
      await p.locator(`${root} input[type=file]`).setInputFiles(jpeg("door.jpg"));
      await p.locator(`${root} .fui.done`).waitFor();
      deepStrictEqual(await p.evaluate(() => window.got), ["door.jpg"], `${root}: the photo went to the file handler`);
      const taken = await seen(p, root);
      deepStrictEqual(taken.buttons, ["retake door.jpg", "remove door.jpg"], root);
      ok(taken.thumb?.startsWith("blob:"), `${root}: ${taken.thumb}`);
      strictEqual(taken.capture, "environment", root);
      const chooser = p.waitForEvent("filechooser");
      await p.locator(`${root} button[aria-label="retake door.jpg"]`).click();
      await (await chooser).setFiles(jpeg("door2.jpg"));
      await p.locator(`${root} .fui.done`).filter({ hasText: "door2.jpg" }).waitFor();
      deepStrictEqual([await p.evaluate(() => window.got), (await seen(p, root)).buttons], [["door.jpg", "door2.jpg"], ["retake door2.jpg", "remove door2.jpg"]], `${root}: retake replaces the photo`);
      await p.locator(`${root} button[aria-label="remove door2.jpg"]`).click();
      deepStrictEqual((await seen(p, root)).buttons, ["take photo: Proof of delivery"], `${root}: remove brings the button back`);
    }
    const plain = structuredClone(screen);
    delete plain.blocks[0].fields[0].style;
    await drawn(p, plain);
    for (const root of ["#html", "#react"]) {
      const s = await seen(p, root);
      deepStrictEqual([s.capture, s.accept, s.buttons], [null, "", ["choose file: Proof of delivery"]], `${root}: without style it is the normal upload`);
    }
  } finally {
    await browser.close();
  }
});
