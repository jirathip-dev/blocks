import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { deflateSync, inflateSync } from "node:zlib";
import { loadPlaywright } from "../playwright.mjs";

const VIEWPORTS = [
  { size: "1440x900", width: 1440, height: 900 },
  { size: "390x844", width: 390, height: 844 },
];
const SCHEMES = ["light", "dark"];
const SLACK = 16;
const SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
const CHANNELS = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 };

const CRC = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc(bytes) {
  let c = 0xffffffff;
  for (const b of bytes) c = CRC[(c ^ b) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(kind, body) {
  const head = Buffer.alloc(4);
  head.writeUInt32BE(body.length);
  const typed = Buffer.concat([Buffer.from(kind, "latin1"), body]);
  const tail = Buffer.alloc(4);
  tail.writeUInt32BE(crc(typed));
  return Buffer.concat([head, typed, tail]);
}

function paeth(a, b, c) {
  const pa = Math.abs(b - c), pb = Math.abs(a - c), pc = Math.abs(a + b - 2 * c);
  return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
}

function decode(buf, file) {
  if (!buf.subarray(0, 8).equals(SIGNATURE)) throw new Error(`${file}: not a PNG`);
  let width = 0, height = 0, depth = 0, type = 0, interlace = 0, palette = null, alpha = null;
  const idat = [];
  for (let i = 8; i + 8 <= buf.length; ) {
    const len = buf.readUInt32BE(i), kind = buf.toString("latin1", i + 4, i + 8), body = buf.subarray(i + 8, i + 8 + len);
    if (kind === "IHDR") [width, height, depth, type, interlace] = [body.readUInt32BE(0), body.readUInt32BE(4), body[8], body[9], body[12]];
    if (kind === "PLTE") palette = body;
    if (kind === "tRNS") alpha = body;
    if (kind === "IDAT") idat.push(body);
    if (kind === "IEND") break;
    i += 12 + len;
  }
  const channels = CHANNELS[type];
  if (depth !== 8 || interlace !== 0 || !channels) throw new Error(`${file}: only 8-bit, non-interlaced PNGs can be compared`);
  const raw = inflateSync(Buffer.concat(idat)), stride = width * channels, data = new Uint8Array(width * height * 4);
  let prev = new Uint8Array(stride);
  for (let y = 0; y < height; y++) {
    const p = y * (stride + 1), f = raw[p], line = raw.subarray(p + 1, p + 1 + stride);
    for (let x = 0; x < stride; x++) {
      const a = x >= channels ? line[x - channels] : 0, b = prev[x], c = x >= channels ? prev[x - channels] : 0;
      line[x] += f === 1 ? a : f === 2 ? b : f === 3 ? (a + b) >> 1 : f === 4 ? paeth(a, b, c) : 0;
    }
    for (let x = 0; x < width; x++) {
      const s = x * channels, o = (y * width + x) * 4, v = line[s];
      const px =
        type === 6 ? [v, line[s + 1], line[s + 2], line[s + 3]]
        : type === 2 ? [v, line[s + 1], line[s + 2], 255]
        : type === 4 ? [v, v, v, line[s + 1]]
        : type === 0 ? [v, v, v, 255]
        : [palette?.[v * 3] ?? 0, palette?.[v * 3 + 1] ?? 0, palette?.[v * 3 + 2] ?? 0, alpha?.[v] ?? 255];
      data.set(px, o);
    }
    prev = line;
  }
  return { width, height, data };
}

function encode({ width, height, data }) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const stride = width * 4, raw = Buffer.alloc(height * (stride + 1));
  for (let y = 0; y < height; y++) raw.set(data.subarray(y * stride, (y + 1) * stride), y * (stride + 1) + 1);
  return Buffer.concat([SIGNATURE, chunk("IHDR", ihdr), chunk("IDAT", deflateSync(raw, { level: 9 })), chunk("IEND", Buffer.alloc(0))]);
}

function at(img, x, y) {
  return x < img.width && y < img.height ? (y * img.width + x) * 4 : -1;
}

function compare(base, actual) {
  const width = Math.max(base.width, actual.width), height = Math.max(base.height, actual.height);
  const out = { width: width * 3, height, data: new Uint8Array(width * 3 * height * 4) };
  let changed = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const ib = at(base, x, y), ia = at(actual, x, y), row = y * width * 3;
      const differs = ib < 0 || ia < 0 || [0, 1, 2, 3].some((k) => Math.abs(base.data[ib + k] - actual.data[ia + k]) > SLACK);
      if (ib >= 0) out.data.set(base.data.subarray(ib, ib + 4), (row + x) * 4);
      if (ia >= 0) out.data.set(actual.data.subarray(ia, ia + 4), (row + width + x) * 4);
      const src = ia >= 0 ? actual.data : base.data, i = ia >= 0 ? ia : ib;
      const grey = 255 - (255 - (0.3 * src[i] + 0.59 * src[i + 1] + 0.11 * src[i + 2])) * 0.25;
      out.data.set(differs ? [255, 0, 0, 255] : [grey, grey, grey, 255], (row + 2 * width + x) * 4);
      if (differs) changed++;
    }
  }
  const pct = width * height ? (changed * 100) / (width * height) : 0;
  return { pct: Math.round(pct * 10000) / 10000, image: out };
}

function judge({ name, actual }, config) {
  const baseline = join(config.baseline, `${name}.png`);
  if (!existsSync(actual)) throw new Error(`${actual}: no PNG was drawn for ${name}`);
  const img = decode(readFileSync(actual), actual);
  if (config.update) {
    mkdirSync(config.baseline, { recursive: true });
    writeFileSync(baseline, encode(img));
    return { name, actual, baseline, updated: true };
  }
  if (!existsSync(baseline)) return { name, actual, baseline, missing: true };
  const { pct, image } = compare(decode(readFileSync(baseline), baseline), img);
  let diff = null;
  if (pct > config.threshold) {
    diff = join(config.out, `${name}.diff.png`);
    writeFileSync(diff, encode(image));
  }
  return { name, actual, baseline, diff_pct: pct, diff };
}

function slug(text) {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 64) || "index";
}

async function settle(page, inflight) {
  const deadline = Date.now() + 5000;
  let quietSince = 0;
  while (Date.now() < deadline) {
    if (inflight.size === 0) {
      quietSince ||= Date.now();
      if (Date.now() - quietSince >= 200) break;
    } else {
      quietSince = 0;
    }
    await new Promise((r) => setTimeout(r, 30));
  }
  await page.evaluate(() => document.fonts.ready.then(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))));
}

async function routes(page, config, inflight) {
  await page.goto(config.url, { waitUntil: "load", timeout: 15000 });
  await settle(page, inflight);
  const hashes = await page.evaluate(() => [...document.querySelectorAll('a[href^="#"]')].map((a) => a.getAttribute("href")));
  const start = new URL(config.url);
  const found = [{ name: slug(start.hash), url: config.url }];
  for (const h of hashes) if (h && h !== "#") found.push({ name: slug(h), url: new URL(h, config.url).href });
  const seen = new Set();
  return found
    .filter((r) => !config.skip.some((p) => p && (r.url.includes(p) || r.name.includes(p))))
    .filter((r) => !seen.has(r.name) && seen.add(r.name))
    .slice(0, config.max_routes);
}

async function capture(config) {
  const { webkit } = loadPlaywright(config.extra_dirs);
  const browser = await webkit.launch();
  const shots = [];
  try {
    for (const vp of VIEWPORTS) {
      for (const scheme of SCHEMES) {
        const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, colorScheme: scheme, reducedMotion: "reduce" });
        const page = await context.newPage();
        const inflight = new Set();
        page.on("request", (r) => r.resourceType() !== "eventsource" && inflight.add(r));
        page.on("requestfinished", (r) => inflight.delete(r));
        page.on("requestfailed", (r) => inflight.delete(r));
        try {
          for (const r of await routes(page, config, inflight)) {
            await page.goto(r.url, { waitUntil: "load", timeout: 15000 });
            await settle(page, inflight);
            const name = `${r.name}-${vp.size}-${scheme}`, actual = join(config.out, `${name}.png`);
            await page.screenshot({ path: actual, animations: "disabled", caret: "hide" });
            shots.push({ name, actual });
          }
        } finally {
          await context.close();
        }
      }
    }
  } finally {
    await browser.close();
  }
  return shots;
}

async function main() {
  const config = JSON.parse(process.argv[2]);
  mkdirSync(config.out, { recursive: true });
  const shots = config.url ? await capture(config) : config.shots;
  process.stdout.write(`${JSON.stringify({ results: shots.map((s) => judge(s, config)) })}\n`);
}

main().catch((err) => {
  process.stderr.write(`${err instanceof Error ? err.message : String(err)}\n`);
  process.exit(2);
});
