import { realpathSync, statSync } from "node:fs";
import { dirname, relative, resolve, sep } from "node:path";

/// The file `p` names inside folder `root`, or null when it leaves the folder or is no file.
export const inside = (root, p) => {
  try {
    const d = realpathSync(root), f = realpathSync(resolve(d, decodeURIComponent(p.split(/[?#]/)[0])));
    return f.startsWith(d + sep) && statSync(f).isFile() ? f : null;
  } catch {
    return null;
  }
};

/// Only map image requests to regular files under the declared fixture roots.
export function mediaFile(folders: string[], path: string): string | null {
  if (!/\.(?:png|jpe?g|webp|gif|avif|svg)(?:[?#]|$)/i.test(path)) return null;
  for (const folder of folders) {
    const file = inside(folder, path);
    if (file && /\.(?:png|jpe?g|webp|gif|avif|svg)$/i.test(file)) return file;
  }
  return null;
}

const base = (f) => (resolve(f).startsWith(resolve() + sep) ? resolve() : dirname(resolve(f)));

/// The page paths that serve `files` under `dir/<i>/`, each at its path inside the working directory (or beside itself), so its relative `@import`s and `url()`s land beside it.
export const served = (dir, files) => files.map((f, i) => `${dir}/${i}/${relative(base(f), resolve(f)).split(sep).map(encodeURIComponent).join("/")}`);

/// The file the page path `p` (under a `served` folder's `<i>/`) names beside `files[i]`, or null.
export const beside = (files, p) => {
  const [, i, rest] = /^(\d+)\/(.*)$/.exec(p) ?? [];
  const f = rest === undefined ? undefined : files[Number(i)];
  return f === undefined ? null : inside(base(f), rest);
};

/// Picks a file in an upload field's input, with the harness's handler set to answer, fail or wait; a field with no file input is dropped.
export async function pick(page, f, dropped) {
  const input = page.locator(`[data-field="${f.field}"] input[type=file]`).first();
  if (!(await input.count())) return dropped.push(`file ${f.field}`);
  await page.evaluate((m) => (window.h.handler = m), f.handler);
  await input.setInputFiles({ name: f.name, mimeType: f.mime, buffer: Buffer.alloc(f.size) });
  if (f.handler !== "waits") await page.locator(`[data-field="${f.field}"] .fui.uploading`).filter({ hasText: f.name }).first().waitFor({ state: "detached" });
}

/// A fault for each sent action that carries a `data:` URL: files leave through the handler, never inside an action.
export const leaks = (sent) => sent.filter((a) => JSON.stringify(a).includes("data:")).map((a) => `sent: a data: URL in ${a.action}`);

/// Runs a `sign` step on signature field `field`: one stroke on its pad, and when that tap opened the full-screen pad, the stroke again there, noted in `report.signs` with the pad's rect and the full-screen pad's; with `done`, taps the open full-screen pad's Done instead (an in-place pad has none). Nothing to draw on or a Done that is off goes in `dropped`.
export async function sign(page, s, report) {
  const full = page.locator("dialog.sigd[open]");
  if (s.done) {
    if (!(await full.count())) return;
    const ok = full.locator(".sigb button").last();
    if (!(await ok.isEnabled())) return report.dropped.push(`sign done ${s.field}`);
    await ok.click();
    return full.waitFor({ state: "detached" });
  }
  const pad = page.locator(`[data-field="${s.field}"] .sigp:not(.off)`).first();
  if (!(await pad.count())) return report.dropped.push(`sign ${s.field}`);
  const rect = (b) => b && [b.x, b.y, b.width, b.height];
  const at = rect(await pad.boundingBox());
  await stroke(page, pad);
  const b = (await full.count()) ? await full.boundingBox() : null;
  if (b) await stroke(page, full.locator(".sigp"));
  (report.signs ??= []).push({ field: s.field, pad: at, full: rect(b) });
}

async function stroke(page, pad) {
  const b = await pad.boundingBox();
  const y = b.y + b.height * 0.6;
  await page.mouse.move(b.x + b.width * 0.2, y);
  await page.mouse.down();
  for (let i = 1; i <= 12; i++) await page.mouse.move(b.x + b.width * (0.2 + i * 0.05), y - Math.sin(i) * b.height * 0.2);
  await page.mouse.up();
}
