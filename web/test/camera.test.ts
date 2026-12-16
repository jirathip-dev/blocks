import { deepStrictEqual, ok, strictEqual } from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { buildSync } from "esbuild";
import { webkit } from "playwright";

const at = (p) => fileURLToPath(new URL(p, import.meta.url));
const BASE = "http://camera.test/";
const BEFORE = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="480" height="640"><rect width="480" height="640" fill="#c33"/></svg>')}`;
const SCREEN = { type: "screen", id: "s", blocks: [{ type: "form", id: "f", submit: { action: "send", label: "send" }, fields: [{ type: "upload", name: "after", label: "After", style: "photo", ghost: { src: BEFORE } }] }] };
const CAMERAS = {
  live: `Object.defineProperty(navigator, "mediaDevices", { value: { getUserMedia: async () => {
    const c = Object.assign(document.createElement("canvas"), { width: 480, height: 640 }), x = c.getContext("2d");
    const draw = () => (x.fillStyle = "#3a6", x.fillRect(0, 0, 480, 640), requestAnimationFrame(draw));
    draw();
    return c.captureStream(15);
  } } });`,
  denied: `Object.defineProperty(navigator, "mediaDevices", { value: { getUserMedia: async () => { throw new DOMException("no", "NotAllowedError"); } } });`,
};
const PAGE = `<!doctype html><meta charset=utf-8><link rel=stylesheet href=blocks.css><body><div id=root></div>
<script type=module>
import * as B from "./blocks.js";
const h = (window.h = { sent: [], files: [] });
const file = async (blob, a) => (h.files.push({ name: a.name, mime: a.mime, type: blob.type, size: blob.size }), { id: "img-" + h.files.length, name: a.name });
const root = document.getElementById("root"), screen = ${JSON.stringify(SCREEN)};
if (location.search.startsWith("?react")) {
  const R = await import("./react.js");
  R.boot(root, screen, { sent: (a) => (h.sent.push(a), true), dropped: () => {}, file });
} else {
  const ctx = { file, screen: "s", act: async (a) => (h.sent.push(a), true), open: new Set(), theme: B.plain, store: { get: () => null, put: () => {} }, drop: () => {}, held: new Map() };
  root.replaceChildren(B.render(screen, ctx));
  B.behave(root, () => screen);
}
h.ready = true;
</script>`;
let react;
const reactJs = () => (react ??= buildSync({ entryPoints: [at("../shot/react.ts")], bundle: true, format: "esm", write: false, define: { "process.env.NODE_ENV": '"production"' } }).outputFiles[0].text);

async function opened(adapter, cam) {
  const browser = await webkit.launch(), page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(CAMERAS[cam]);
  await page.route((u) => u.href.startsWith(BASE), (r) => {
    const p = r.request().url().slice(BASE.length).replace(/\?.*/, "");
    if (p === "") return r.fulfill({ body: PAGE, contentType: "text/html" });
    if (p === "react.js") return r.fulfill({ body: reactJs(), contentType: "text/javascript" });
    if (["blocks.js", "blocks.css", "scan.js"].includes(p)) return r.fulfill({ body: readFileSync(at(`../dist/${p}`)), contentType: p.endsWith(".css") ? "text/css" : "text/javascript" });
    return r.fulfill({ status: 404 });
  });
  await page.goto(`${BASE}?${adapter}`);
  await page.waitForFunction(() => window.h?.ready);
  const field = page.locator('[data-field="after"]');
  await field.getByRole("button", { name: "take photo: After" }).click();
  return { browser, page, errors, field, dlg: page.getByRole("dialog", { name: "After" }) };
}

const box = async (l) => {
  const b = await l.boundingBox();
  ok(b, "drawn");
  return b;
};

test("the photo field with a ghost in WebKit at 390, HTML and React: the camera fills the screen with the before over it at 40 %, the slider sets it, the round shutter takes the after, the two show side by side, and use sends it", { timeout: 60000 }, async () => {
  for (const adapter of ["html", "react"]) {
    const { browser, page, errors, field, dlg } = await opened(adapter, "live");
    try {
      const shutter = dlg.getByRole("button", { name: "take photo" });
      await page.waitForFunction(() => document.querySelector("dialog video")?.videoWidth > 0 && !document.querySelector("dialog .gco")?.disabled);
      const ghost = dlg.locator("img.gcg");
      strictEqual(await ghost.getAttribute("src"), BEFORE, adapter);
      strictEqual(await ghost.evaluate((e) => getComputedStyle(e).opacity), "0.4", `${adapter}: the before starts at 40 %`);
      const slider = dlg.getByRole("slider", { name: "before photo" });
      strictEqual(await slider.inputValue(), "40", adapter);
      await slider.fill("75");
      strictEqual(await ghost.evaluate((e) => getComputedStyle(e).opacity), "0.75", `${adapter}: the slider sets the before's opacity`);
      strictEqual(await slider.getAttribute("aria-valuetext"), "75 %", adapter);
      const [d, v, s, sl, x] = await Promise.all([dlg, dlg.locator("video"), shutter, slider, dlg.getByRole("button", { name: "close" })].map(box));
      deepStrictEqual([d.x, d.y, d.width, d.height], [0, 0, 390, 844], `${adapter}: the camera is the whole screen`);
      deepStrictEqual([v.x, v.y, v.width, v.height], [0, 0, 390, 844], `${adapter}: the live picture is edge to edge`);
      ok(s.width >= 72 && s.height >= 72, `${adapter}: the shutter is ${s.width} × ${s.height}, at least 72`);
      ok(Math.abs(s.x + s.width / 2 - 195) < 1 && s.y + s.height > 844 - 72 - s.height, `${adapter}: the shutter is centred at the bottom: ${JSON.stringify(s)}`);
      ok(sl.y > 844 / 2 && sl.y + sl.height <= s.y, `${adapter}: the slider is over the picture's lower part, above the shutter: ${JSON.stringify(sl)}`);
      ok(x.x < 390 / 4 && x.y < 844 / 8, `${adapter}: close is at the top left: ${JSON.stringify(x)}`);
      await shutter.click();
      const [before, after] = [dlg.getByRole("img", { name: "before" }), dlg.getByRole("img", { name: "after" })];
      await after.waitFor();
      const [b, a] = await Promise.all([before, after].map(box));
      ok(Math.abs(b.y - a.y) < 1 && a.x >= b.x + b.width, `${adapter}: the before and the after are side by side: ${JSON.stringify([b, a])}`);
      await dlg.getByRole("button", { name: "retake" }).click();
      await page.waitForFunction(() => !document.querySelector("dialog .gco")?.disabled);
      await shutter.click();
      await dlg.getByRole("button", { name: "use photo" }).click();
      await dlg.waitFor({ state: "detached" });
      await field.locator("li.fui.done").waitFor();
      deepStrictEqual((await page.evaluate(() => window.h.files)).map((f) => [f.name, f.mime, f.type, f.size > 0]), [["after.jpg", "image/jpeg", "image/jpeg", true]], adapter);
      await page.getByRole("button", { name: "send" }).click();
      await page.waitForFunction(() => window.h.sent.length);
      deepStrictEqual((await page.evaluate(() => window.h.sent))[0].values, { after: ["img-1"] }, adapter);
      deepStrictEqual(errors, [], adapter);
    } finally {
      await browser.close();
    }
  }
});

test("the photo field with a ghost, camera refused, HTML and React: the view says so and its button opens the device's own camera picker, whose photo is sent", { timeout: 60000 }, async () => {
  for (const adapter of ["html", "react"]) {
    const { browser, page, errors, field, dlg } = await opened(adapter, "denied");
    try {
      await dlg.getByText("the camera is blocked here").waitFor();
      await dlg.getByText("the device's own camera or photo picker opens instead, with no before photo over it").waitFor();
      const [chooser] = await Promise.all([page.waitForEvent("filechooser"), dlg.getByRole("button", { name: "open camera" }).click()]);
      strictEqual(await chooser.element().getAttribute("capture"), "environment", adapter);
      await dlg.waitFor({ state: "detached" });
      await chooser.setFiles(at("../../fixtures/scan/note.png"));
      await field.locator("li.fui.done").waitFor();
      deepStrictEqual((await page.evaluate(() => window.h.files)).map((f) => [f.name, f.mime]), [["note.png", "image/png"]], adapter);
      deepStrictEqual(errors, [], adapter);
    } finally {
      await browser.close();
    }
  }
});
