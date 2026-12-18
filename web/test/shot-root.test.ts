import { strictEqual, ok } from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { webkit } from "playwright";

const CLI = fileURLToPath(new URL("../shot/cli.ts", import.meta.url));
const square = (fill) => `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><rect width="64" height="64" fill="${fill}"/></svg>`;
const MAGENTA = [255, 0, 255], CYAN = [0, 255, 255];

let dir, browser;
before(async () => {
  dir = mkdtempSync(join(tmpdir(), "shot-root-"));
  mkdirSync(join(dir, "screens", "pics"), { recursive: true });
  writeFileSync(join(dir, "screens", "pics", "a.svg"), square("#ff00ff"));
  writeFileSync(join(dir, "screens", "pics", "b.svg"), square("#00ffff"));
  writeFileSync(join(dir, "outside.svg"), square("#ff00ff"));
  mkdirSync(join(dir, "media"));
  writeFileSync(join(dir, "media", "a.svg"), square("#ff00ff"));
  writeFileSync(join(dir, "fill.css"), "img { background: #00ffff; }");
  browser = await webkit.launch();
});
after(async () => (await browser.close(), rmSync(dir, { recursive: true, force: true })));

const draw = (name, blocks, extra = {}) => {
  const screen = join(dir, "screens", `${name}.json`);
  writeFileSync(screen, JSON.stringify({ type: "screen", id: name, title: "Pictures", blocks }));
  const out = join(dir, "shots", name), runs = ["390x844", "1440x900"].map((size) => ({ name: size, screen, size, css: [], scripts: [], kinds: [], steps: [], probes: false, ...extra }));
  writeFileSync(join(dir, `${name}.plan.json`), JSON.stringify({ out, runs }));
  execFileSync("node", ["--no-warnings", CLI, "--plan", join(dir, `${name}.plan.json`)]);
  return runs.map((r) => readFileSync(join(out, r.name, `${name}.png`)));
};

const box = async (png, rgb) => {
  const page = await browser.newPage();
  try {
    return await page.evaluate(
      async ([src, want]) => {
        const img = new Image();
        img.src = src;
        await img.decode();
        const c = document.createElement("canvas");
        [c.width, c.height] = [img.width, img.height];
        const g = c.getContext("2d");
        g.drawImage(img, 0, 0);
        const d = g.getImageData(0, 0, c.width, c.height).data;
        let n = 0, x0 = c.width, y0 = c.height, x1 = -1, y1 = -1;
        for (let i = 0; i < d.length; i += 4) {
          if (!want.every((v, k) => Math.abs(d[i + k] - v) <= 2)) continue;
          const x = (i / 4) % c.width, y = Math.floor(i / 4 / c.width);
          n++;
          [x0, y0, x1, y1] = [Math.min(x0, x), Math.min(y0, y), Math.max(x1, x), Math.max(y1, y)];
        }
        return { n, w: x1 - x0 + 1, h: y1 - y0 + 1 };
      },
      [`data:image/png;base64,${png.toString("base64")}`, rgb],
    );
  } finally {
    await page.close();
  }
};
const count = async (png, rgb) => (await box(png, rgb)).n;

test("a media and an images block draw pictures relative to the fixture at 390 and 1440", async () => {
  const pngs = draw("pics", [
    { type: "media", id: "hero", src: "pics/a.svg", alt: "a magenta square", width: 64, height: 64 },
    { type: "images", id: "set", items: [{ src: "pics/b.svg", alt: "a cyan square" }] },
  ]);
  for (const png of pngs) {
    ok((await count(png, MAGENTA)) >= 64 * 64, "the media picture drew");
    ok((await count(png, CYAN)) >= 64 * 64, "the images picture drew");
  }
});

test("a picture path that leaves the fixture's folder draws nothing", async () => {
  const pngs = draw("out", [
    { type: "media", id: "up", src: "..%2Foutside.svg", alt: "outside", width: 64, height: 64 },
    { type: "images", id: "abs", items: [{ src: join(dir, "outside.svg"), alt: "absolute" }] },
  ]);
  for (const png of pngs) strictEqual(await count(png, MAGENTA), 0);
});

test("a media at /media/<name> draws the picture from the configured media folder at 390 and 1440", async () => {
  const pngs = draw("served", [{ type: "media", id: "hero", src: "/media/a.svg", alt: "a magenta square", width: 64, height: 64 }], { media: [join(dir, "media")] });
  for (const png of pngs) ok((await count(png, MAGENTA)) >= 64 * 64, "the media picture drew");
});

test("a media whose src 404s keeps its declared aspect at 390 and 1440", async () => {
  const pngs = draw("missing", [{ type: "media", id: "gone", src: "/media/missing.png", alt: "a missing picture", width: 320, height: 160 }], { media: [join(dir, "media")], css: [join(dir, "fill.css")] });
  for (const png of pngs) {
    const { n, w, h } = await box(png, CYAN);
    ok(n > 0, "the failed picture drew a box");
    ok(Math.abs(w / h - 2) < 0.05, `the box is ${w}x${h}, not 2:1`);
  }
});
