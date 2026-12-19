import { deepStrictEqual, ok, strictEqual } from "node:assert/strict";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { extname, join } from "node:path";
import { after, before, test } from "node:test";
import { webkit } from "playwright";
import { kinds } from "../../src/gen/shapes.ts";
import { shot } from "../../shot/shot.ts";

const SITE = process.env.SITE ?? "";
const BASE = "http://site.test/blocks/";
const TYPES = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml" };
let browser;
before(async () => {
  ok(SITE && existsSync(join(SITE, "index.html")), "SITE names no built site: cargo run -p blocks-site -- <dir>");
  browser = await webkit.launch();
});
after(() => browser?.close());

async function open(file, { js = true, still = false, width = 390 } = {}) {
  const ctx = await browser.newContext({ javaScriptEnabled: js, viewport: { width, height: 900 }, reducedMotion: "reduce" });
  const page = await ctx.newPage();
  const stray = [];
  const warned = [];
  page.on("console", (m) => m.type() === "warning" && warned.push(m.text()));
  await page.route("**/*", (r) => {
    const url = r.request().url();
    if (!url.startsWith("http://site.test/")) return r.abort();
    const path = url.slice(BASE.length).split(/[?#]/)[0] || "index.html";
    if (!url.startsWith(BASE) || !existsSync(join(SITE, path))) {
      stray.push(url);
      return r.fulfill({ status: 404 });
    }
    let body = readFileSync(join(SITE, path));
    if (still && path.endsWith(".html")) body = Buffer.from(body.toString().replace(/<script type="module"[^>]*><\/script>/, ""));
    return r.fulfill({ body, contentType: TYPES[extname(path)] ?? "application/octet-stream" });
  });
  await page.goto(BASE + file);
  await page.setViewportSize({ width, height: await page.evaluate(() => document.documentElement.scrollHeight) });
  await page.waitForFunction(() => Array.from(document.images).every((i) => i.complete), null, { timeout: 5000 });
  return { page, stray, warned, close: () => ctx.close() };
}

const tree = async (page) => {
  await page.evaluate(() => import(new URL("blocks.js", location.href).href));
  await page.waitForFunction(() => !document.querySelector(".mact > .b-sr:empty"));
  return page.evaluate(async () => (await import(new URL("blocks.js", location.href).href)).dump(document.querySelector("main")));
};

const files = SITE ? readdirSync(SITE).filter((f) => f.endsWith(".html")).sort() : [];

test("every page is the same PNG and tree before and after blocks.js adopts it, all under /blocks/", async () => {
  strictEqual(files.length, 15 + Object.keys(kinds).length);
  const warm = await open("index.html", { js: false });
  await warm.page.screenshot({ fullPage: true });
  await warm.close();
  for (const f of files.filter((f) => f !== "playground.html" && f !== "streams.html")) {
    const off = await open(f, { js: false });
    const png = await off.page.screenshot({ fullPage: true, animations: "disabled" });
    deepStrictEqual(off.stray, [], f);
    await off.close();
    const plain = await open(f, { still: true });
    const want = await tree(plain.page);
    await plain.close();
    const on = await open(f);
    const live = await on.page.screenshot({ fullPage: true, animations: "disabled" });
    if (!png.equals(live) && process.env.SHOTS) {
      mkdirSync(process.env.SHOTS, { recursive: true });
      writeFileSync(join(process.env.SHOTS, `${f}-static.png`), png);
      writeFileSync(join(process.env.SHOTS, `${f}-adopted.png`), live);
    }
    ok(png.equals(live), `${f}: the PNG changed when blocks.js adopted it`);
    deepStrictEqual(await tree(on.page), want, f);
    deepStrictEqual(on.warned, [], f);
    deepStrictEqual(on.stray, [], f);
    await on.close();
  }
});

test("streams: JS off shows the fallback; JS on, play.js swaps in the plot in place", async () => {
  const off = await open("streams.html", { js: false });
  ok((await off.page.textContent('[data-id="stream"]')).includes("The stream plays with JS"));
  strictEqual(await off.page.$$eval('[data-id="stream"] .plot', (e) => e.length), 0);
  deepStrictEqual(off.stray, []);
  await off.close();
  const on = await open("streams.html");
  await on.page.waitForSelector('[data-id="stream"] .plot');
  ok((await on.page.textContent('[data-id="stream"] .plot')).includes("Pull"));
  ok(!(await on.page.textContent('[data-id="stream"]')).includes("The stream plays with JS"));
  deepStrictEqual(on.warned, []);
  deepStrictEqual(on.stray, []);
  await on.close();
});

test("with JS off a link bar link goes to its page under the sub-path", async () => {
  const { page, close } = await open("index.html", { js: false, width: 1440 });
  await page.click('[data-id="site-top"] a[href="gallery.html"]');
  await page.waitForURL(`${BASE}gallery.html`);
  await page.click('a[href="kind-stat.html"]');
  await page.waitForURL(`${BASE}kind-stat.html`);
  ok((await page.textContent("main")).includes("Figures: one tile, or a list of tiles."));
  await close();
});

const wear = async (page, look) => {
  await page.click("[data-menu=tb-look]");
  await page.click(`[data-sheet="look:${look}"]`);
};

const bg = (page, sel = ":root") => page.evaluate((s) => getComputedStyle(document.querySelector(s)).getPropertyValue("--bg").trim(), sel);

test("the header's Look menu restyles in place, names the worn look, follows the device and holds across pages", async () => {
  const on = await open("index.html", { width: 1440 });
  const root = (k) => on.page.evaluate((p) => getComputedStyle(document.documentElement).getPropertyValue(p).trim(), k);
  strictEqual(await bg(on.page), "#f6f6f6");
  await on.page.evaluate(() => (window.kept = true));
  const named = () => on.page.$eval("[data-menu=tb-look]", (b) => getComputedStyle(b, "::before").content);
  await wear(on.page, "terminal");
  deepStrictEqual([await bg(on.page), await root("--motion"), await root("--radius")], ["#fbfaf6", "0.5", "0px"]);
  strictEqual(await named(), '"Look: Terminal ▾"');
  await wear(on.page, "paper");
  deepStrictEqual([await bg(on.page), await root("--motion"), await root("--radius")], ["#f4ecdc", "1.75", "0px"]);
  ok(/serif/.test(await on.page.evaluate(() => getComputedStyle(document.body).fontFamily)), "Paper sets serif type");
  ok(await on.page.evaluate(() => window.kept === true), "no reload");
  const rise = (page) => page.evaluate(() => getComputedStyle(document.querySelector('[data-id="hero"]>h1')).animationDuration);
  strictEqual(await rise(on.page), "0s", "none under reduced motion");
  await on.page.goto(`${BASE}gallery.html`);
  strictEqual(await bg(on.page), "#f4ecdc");
  strictEqual(await named(), '"Look: Paper ▾"');
  await on.close();
  const ctx = await browser.newContext({ colorScheme: "dark", reducedMotion: "no-preference" });
  const dark = await ctx.newPage();
  await dark.route("**/*", (r) => {
    const path = r.request().url().slice(BASE.length).split(/[?#]/)[0] || "index.html";
    return r.fulfill({ body: readFileSync(join(SITE, path)), contentType: TYPES[extname(path)] ?? "application/octet-stream" });
  });
  await dark.goto(BASE + "index.html");
  strictEqual(await bg(dark), "#161616");
  await wear(dark, "playful");
  strictEqual(await bg(dark), "#0e0e11");
  strictEqual(await rise(dark), "0.4s", "Playful's motion 1.25 scales its 320 ms pop");
  await ctx.close();
});

test("home's link row values: the accent in Default, muted grey in Clean", async () => {
  const { page, close } = await open("index.html", { width: 1440 });
  const values = () =>
    page.evaluate(() => {
      const probe = (v) => {
        const i = document.body.appendChild(document.createElement("i"));
        i.style.color = `var(${v})`;
        const c = getComputedStyle(i).color;
        i.remove();
        return c;
      };
      const seen = new Set(Array.from(document.querySelectorAll("a.row .rv"), (e) => getComputedStyle(e).color));
      const names = { [probe("--l")]: "accent", [probe("--mute")]: "mute" };
      return [...seen].map((c) => names[c] ?? c);
    });
  deepStrictEqual(await values(), ["accent"]);
  await wear(page, "clean");
  deepStrictEqual(await values(), ["mute"]);
  await close();
});

test("home in Clean at 1440 keeps the approved mockup's header row, section rhythm and footer spacing", async () => {
  const { page, close } = await open("index.html", { width: 1440 });
  await wear(page, "clean");
  const box = (id) => page.$eval(`[data-id=${id}]`, (e) => { const r = e.getBoundingClientRect(); return [Math.round(r.top), Math.round(r.height)]; });
  const [[, top], [, targets], [foot], [nav]] = await Promise.all(["site-top", "targets", "foot", "foot-nav"].map(box));
  deepStrictEqual([top, targets, nav - foot], [45, 163, 19]);
  await close();
});

test("terminal on the real site: a section header draws its ┌─ corner at the meta size with the approved spacing and, under reduced motion, the hero cursor stands still", async () => {
  const { page, close } = await open("index.html", { width: 1440 });
  await wear(page, "terminal");
  deepStrictEqual(await page.$eval(".sec>.sh", (h) => [getComputedStyle(h, "::before").content, getComputedStyle(h).fontSize === getComputedStyle(h).getPropertyValue("--fs-meta").trim(), getComputedStyle(h).marginTop, getComputedStyle(h).marginBottom, getComputedStyle(h).letterSpacing, getComputedStyle(h, "::after").height]), ['"┌─ // "', true, "12px", "8px", "0.44px", "7px"]);
  deepStrictEqual(await page.evaluate(() => document.getAnimations().filter((a) => "animationName" in a).map((a) => a.animationName)), []);
  await close();
});

const LOOKS = JSON.parse(readFileSync(join(import.meta.dirname, "..", "..", "..", "site", "looks.json"), "utf8"));

async function home(look, { motion = "no-preference", scheme = "light", scale = "" } = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: motion, colorScheme: scheme });
  const page = await ctx.newPage();
  await page.addInitScript((l) => localStorage.setItem("b:look", l), look);
  await page.route("**/*", (r) => {
    const path = r.request().url().slice(BASE.length).split(/[?#]/)[0] || "index.html";
    let body = readFileSync(join(SITE, path));
    if (scale && path === "index.html") body = Buffer.from(body.toString().replace("</head>", `<style>:root{--motion:${scale}!important}</style></head>`));
    return r.fulfill({ body, contentType: TYPES[extname(path)] ?? "application/octet-stream" });
  });
  await page.goto(BASE + "index.html");
  await page.waitForFunction((l) => document.documentElement.dataset.look === l, look);
  return { page, close: () => ctx.close() };
}

const entrance = async (page) => {
  await page.waitForFunction(() => matchMedia("(prefers-reduced-motion: reduce)").matches || !["default", "paper", "playful"].includes(document.documentElement.dataset.look) || document.querySelector(".hm-art"));
  return page.evaluate(() => {
    const hero = document.querySelector("[data-id=hero]");
    const root = getComputedStyle(document.documentElement).getPropertyValue("--ease").trim();
    return hero
      .getAnimations({ subtree: true })
      .filter((a) => a.effect.getComputedTiming().iterations === 1)
      .map((a) => {
        const t = a.effect.getComputedTiming();
        const css = "animationName" in a && getComputedStyle(a.effect.target, a.effect.pseudoElement);
        const ease = css ? css.animationTimingFunction.split(/,(?![^(]*\))/)[css.animationName.split(",").map((n) => n.trim()).indexOf(a.animationName)].trim() : t.easing;
        return { name: a.animationName ?? "ink", start: t.delay, end: t.endTime, looks: ease === root || ease.startsWith("steps(") };
      });
  });
};

const final = (page) =>
  page.evaluate(async () => {
    const frames = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    for (let i = 0; i < 3; i++) {
      document.getAnimations().forEach((a) => (a.effect.getComputedTiming().iterations === 1 ? a.finish() : (a.pause(), (a.currentTime = 0))));
      await frames();
    }
    return document.querySelectorAll(".hm, .hm-cap").length;
  });

test("home's hero: each look's entrance takes its timing from the look's motion and easing, ends on the still frame, replays on a look switch, and under Reduce Motion is that frame at once", async () => {
  const names = ["default", "clean", "terminal", "paper", "playful"];
  for (const scheme of ["light", "dark"])
    for (const [i, look] of names.entries()) {
      const still = await home(look, { motion: "reduce", scheme });
      deepStrictEqual(await entrance(still.page), [], `${look} ${scheme}: nothing runs under Reduce Motion`);
      strictEqual(await still.page.evaluate(() => document.querySelectorAll(".hm, .hm-cap, h1>.face").length), 0);
      const want = await still.page.locator("[data-id=hero]").screenshot();
      await still.close();

      const motion = LOOKS[look].style.motion;
      const on = await home(look, { scheme });
      const runs = await entrance(on.page);
      ok(runs.length >= 4, `${look} ${scheme}: ${runs.length} entrance animations`);
      ok(runs.every((r) => r.looks), `${look}: every curve is the look's easing: ${JSON.stringify(runs.filter((r) => !r.looks))}`);
      const twice = await home(look, { scheme, scale: String(motion * 2) });
      const doubled = await entrance(twice.page);
      await twice.close();
      deepStrictEqual(
        doubled.map((r) => [r.name, r.start]),
        runs.map((r) => [r.name, r.start * 2]),
        `${look}: every delay scales with motion ${motion}`,
      );
      ok(
        doubled.every((r, k) => Math.abs(r.end - runs[k].end * 2) <= 1.5),
        `${look}: every end scales with motion ${motion}`,
      );
      strictEqual(await final(on.page), 0, `${look}: the entrance leaves nothing behind`);
      const got = await on.page.locator("[data-id=hero]").screenshot();
      if (!got.equals(want) && process.env.SHOTS) for (const [n, b] of [["still", want], ["final", got]]) writeFileSync(join(process.env.SHOTS, `hero-${look}-${scheme}-${n}.png`), b);
      ok(got.equals(want), `${look} ${scheme}: the entrance ends on the Reduce Motion frame`);
      await wear(on.page, names[(i + 1) % names.length]);
      ok((await entrance(on.page)).some((r) => r.end > 0), `${look} ${scheme}: switching looks replays the next look's entrance`);
      await on.close();
    }
});

test("the adopted key row: ctrl latches for the next key, which posts its name with ctrl on", async () => {
  const { page, close } = await open("kind-keyrow.html");
  const ctrl = '.keys [aria-label="ctrl"]';
  const sent = async (key) => {
    const [r] = await Promise.all([page.waitForRequest((r) => r.method() === "POST"), page.click(`.keys [aria-label="${key}"]`)]);
    return JSON.parse(r.postData() ?? "null")?.values;
  };
  const fill = () => page.$$eval('.keys [aria-label="ctrl"], .keys [aria-label="tab"]', (ks) => ks.map((k) => [getComputedStyle(k).backgroundColor, getComputedStyle(k).color]));
  await page.click(ctrl);
  deepStrictEqual(await page.getAttribute(ctrl, "aria-pressed"), "true");
  const [latched, plain] = await fill();
  ok(latched[0] !== plain[0] && latched[1] !== plain[1], `a latched ctrl draws its own fill over the site's button style: ${latched} vs ${plain}`);
  deepStrictEqual(await sent("esc"), { key: "esc", ctrl: true });
  deepStrictEqual(await page.getAttribute(ctrl, "aria-pressed"), "false");
  deepStrictEqual(await sent("tab"), { key: "tab", ctrl: false });
  await close();
});

test("the gallery's stat sample in Clean on a phone: tiles wrap two to a row and a warning keeps its figure in the text colour", async () => {
  const { page, close } = await open("gallery.html");
  const tiles = () =>
    page.$$eval('[data-id="kind-stat"] .st', (ts) => {
      const fg = getComputedStyle(document.body).color;
      return ts.map((t) => ({ top: Math.round(t.getBoundingClientRect().top), plain: getComputedStyle(t.querySelector("b")).color === fg }));
    });
  const before = await tiles();
  strictEqual(new Set(before.map((t) => t.top)).size, 1, "Default keeps the tiles on one row");
  ok(before.some((t) => !t.plain), "Default tints the warning figure");
  await wear(page, "clean");
  const after = await tiles();
  deepStrictEqual([after.length, new Set(after.map((t) => t.top)).size, after.every((t) => t.plain)], [3, 2, true]);
  await close();
});

test("the gallery's group and kind labels and page links start at the body text's inset in every look; its group chips go to each group; Styles marks only the worn look and lists its colours", async () => {
  for (const width of [390, 1440]) {
    const { page, close } = await open("gallery.html", { width });
    const lefts = () =>
      page.evaluate(() => {
        const at = (sel) => {
          const el = document.querySelector(sel);
          const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.textContent.trim() ? 1 : 3) });
          const range = document.createRange();
          range.selectNodeContents(walk.nextNode());
          return Math.round(range.getClientRects()[0].left);
        };
        return new Set(["[data-id=intro]", "[data-id=group-content]>.sh", "[data-id=kind-screen]>.sh", "[data-id=about-screen]", "[data-id=go-screen]"].map(at)).size;
      });
    for (const look of ["default", "clean", "air"]) {
      if (look !== "default") await wear(page, look);
      strictEqual(await lefts(), 1, `${look} at ${width}`);
    }
    await close();
  }
  const { page, close } = await open("gallery.html", { width: 1440 });
  const chips = await page.$$eval("[data-id=jump] a", (as) => as.map((a) => [a.getAttribute("href"), a.getAttribute("aria-pressed")]));
  deepStrictEqual(chips.slice(0, 3), [["gallery.html", "true"], ["#group-content", "false"], ["#group-data", "false"]]);
  ok(await page.$$eval("[data-id=jump] a[href^='#']", (as) => as.every((a) => document.getElementById(a.getAttribute("href").slice(1)))));
  await close();
  const styles = await open("styles.html", { width: 1440 });
  const worn = () => styles.page.$$eval("[data-id^=code-] .rs", (rs) => rs.filter((r) => r.offsetWidth > 0).map((r) => r.closest("[data-id]").dataset.id));
  const swatches = () => styles.page.$$eval("[data-block=list][data-id^=sw-]", (ls) => ls.filter((l) => l.offsetWidth > 0).map((l) => [l.dataset.id, l.querySelector("[data-id$='--bg'] .rv").textContent]));
  deepStrictEqual(await worn(), ["code-default"]);
  deepStrictEqual(await swatches(), [["sw-default", "#f6f6f6 · #161616"]]);
  await wear(styles.page, "clean");
  deepStrictEqual(await worn(), ["code-clean"]);
  deepStrictEqual(await swatches(), [["sw-clean", "#ffffff · #161618"]]);
  await styles.close();
});

test("the gallery's Open buttons show the modal and the sheet over the gallery, close back to it, and say the toast there", async () => {
  for (const width of [390, 1440]) {
    const { page, stray, close } = await open("gallery.html", { width });
    const over = () => page.$$eval("body > dialog[open]", (ds) => ds.map((d) => d.getAttribute("aria-label")));
    deepStrictEqual(await over(), []);
    for (const kind of ["modal", "sheet"]) {
      await page.click(`[data-id="open-${kind}"]`);
      await page.waitForSelector("body > dialog[open]");
      strictEqual(page.url(), `${BASE}gallery.html`, `${kind} at ${width}`);
      strictEqual((await over()).length, 1, `${kind} at ${width}`);
      await page.keyboard.press("Escape");
      await page.waitForFunction(() => !document.querySelector("body > dialog"));
    }
    await page.click('[data-id="open-toast"]');
    await page.waitForSelector(".tsts .tsx");
    strictEqual(page.url(), `${BASE}gallery.html`);
    ok((await page.textContent(".tsts")).includes("Archived 3 orders"), `toast at ${width}`);
    deepStrictEqual(stray, []);
    await close();
  }
});

test("Styles links each look by its code; a link with ?look= wears that look, keeps it and offers undo; a bad one changes nothing", async () => {
  const on = await open("styles.html", { width: 1440 });
  const { page } = on;
  const state = () => page.evaluate(() => [document.documentElement.dataset.look ?? null, "shared" in document.documentElement.dataset, localStorage.getItem("b:look"), location.search]);
  const toast = () => page.textContent(".tsts .tsx");
  deepStrictEqual(await page.$$eval('[data-id="four"] a', (as) => as.map((a) => a.getAttribute("href"))), ["1adp0n3~DAAADwAAEgAAHgAA", "1dcqgni~DAAADwAAEgAAHgAA.clean", "1bo4s53~DAAADwAAEgAAHgAA.slate", "171ccuz~DAAADwAAEgAAHgAA.editorial", "1qxivcc~DAAADwAAEgAAHgAA.air", "11y64a~BQAA.compact", "171kx6q~BQAA.paper", "186s24~BAMvLyAAEAJbIAIgXQ.terminal", "1a61vv0.playful"].map((c) => `styles.html?look=${c}`));
  await page.goto(`${BASE}styles.html?look=108bd0.paper`);
  deepStrictEqual(await state(), ["paper", true, "108bd0.paper", ""]);
  deepStrictEqual([await bg(page), await toast()], ["#f4ecdc", "Wearing a shared look"]);
  strictEqual(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--radius").trim()), "24px", "Playful's radius on Paper's colours");
  const offered = () => page.$eval('[data-sheet="look:shared"]', (b) => getComputedStyle(b).display !== "none");
  ok(await offered(), "the Look menu offers the shared look");
  await page.reload();
  deepStrictEqual([...(await state()).slice(0, 3), await bg(page)], ["paper", true, "108bd0.paper", "#f4ecdc"]);
  await page.goto(`${BASE}styles.html?look=10lspy~BAMvLyAAEAFbAV0.console`);
  await page.click(".tsts button:has-text('undo')");
  deepStrictEqual(await state(), ["paper", true, "108bd0.paper", ""]);
  await page.goto(`${BASE}styles.html?look=171kx6q~BQAA.paper`);
  deepStrictEqual(await state(), ["paper", false, "paper", ""]);
  ok(!(await offered()), "a named look is no shared one");
  await page.goto(`${BASE}styles.html?look=901yx6`);
  deepStrictEqual([await state(), await toast()], [["paper", false, "paper", ""], "version 9: this reader takes 1: your look is unchanged"]);
  await page.goto(`${BASE}styles.html?look=101yx6.dusk`);
  deepStrictEqual([await state(), await bg(page), await toast()], [["default", true, "101yx6.dusk", ""], "#f6f6f6", "No scheme “dusk” here: wearing the shared style on the default colours"]);
  await on.close();
});

test("Examples: [wear it] puts a sample on this page only, its card's button becomes [take it off], which puts back the look you had", async () => {
  const on = await open("examples.html", { width: 1440 });
  const { page } = on;
  const state = () => page.evaluate(() => [document.documentElement.dataset.look ?? null, localStorage.getItem("b:look")]);
  const shown = (id) => page.isVisible(`[data-id="${id}"]`);
  await wear(page, "paper");
  deepStrictEqual([await state(), await bg(page)], [["paper", "paper"], "#f4ecdc"]);
  deepStrictEqual([await shown("wear-nord"), await shown("off-nord")], [true, false]);
  await page.click('[data-id="wear-nord"]');
  deepStrictEqual([await state(), await bg(page)], [["sc-nord", "paper"], "#2e3440"]);
  deepStrictEqual([await shown("wear-nord"), await shown("off-nord"), await shown("off-dracula")], [false, true, false]);
  await page.click('[data-id="wear-dracula"]');
  deepStrictEqual([await shown("off-nord"), await shown("off-dracula")], [false, true]);
  await page.click('[data-id="off-dracula"]');
  deepStrictEqual([await state(), await bg(page), await shown("wear-dracula")], [["paper", "paper"], "#f4ecdc", true]);
  await page.click('[data-id="wear-nord"]');
  await page.goto(`${BASE}gallery.html`);
  deepStrictEqual([await state(), await bg(page)], [["paper", "paper"], "#f4ecdc"]);
  await on.close();
});

const screenOf = (f) => JSON.parse(readFileSync(join(SITE, f), "utf8").match(/id="blocks-screen"[^>]*>(.*?)<\/script>/s)[1]);
const find = (n, id) => (n.id === id ? n : n.children.map((c) => find(c, id)).find(Boolean));

test("JS off: behaviours shows its start state and islands their fallback", async () => {
  const b = await open("behaviours.html", { js: false });
  deepStrictEqual(await b.page.locator('[data-id="state"] .b-stat__value').allTextContents(), ["ada@example.org", "false", "monthly", ""]);
  ok(await b.page.isHidden('select[name="often"]'));
  ok(await b.page.isVisible('input[name="email"]'));
  await b.close();
  const i = await open("islands.html", { js: false });
  for (const tag of ["x-later", "x-echo"]) {
    strictEqual(await i.page.getAttribute(`${tag}[data-block="island"]`, "data-fallback"), "", tag);
    ok((await i.page.textContent(tag)).includes("An echo of its props"), tag);
  }
  await i.close();
});

test("in blocks-shot, behaviours' toggle shows and hides a field, its check speaks and turns sign up off; islands mount x-echo beside its fallback", async () => {
  const css = [join(SITE, "site.css")];
  const steps = [
    { shot: { name: "start" } },
    { tap: { id: "updates" } },
    { shot: { name: "shown" } },
    { type: { id: "signup", text: "ada@" } },
    { shot: { name: "typed" } },
    { tap: { id: "sign-up" } },
    { type: { id: "signup", text: "ada@example.org" } },
    { tap: { id: "sign-up" } },
    { tap: { id: "updates" } },
    { shot: { name: "hidden" } },
  ];
  const b = await shot({ screen: screenOf("behaviours.html"), steps, css, browser });
  const at = (n, id) => find(b.trees[n], id);
  const tall = (n) => at(n, "signup").rect[3];
  ok(tall("shown") > tall("start"), `${tall("shown")} > ${tall("start")}`);
  strictEqual(tall("hidden"), tall("start"));
  deepStrictEqual(["start", "shown", "typed", "hidden"].map((n) => at(n, "state").text), [
    "ada@example.orgemailfalseupdatesmonthlyoftensigned",
    "ada@example.orgemailtrueupdatesmonthlyoftensigned",
    "ada@emailtrueupdatesmonthlyoftensigned",
    "ada@example.orgemailfalseupdatesmonthlyoftenada@example.orgsigned",
  ]);
  ok(!at("start", "signup").text.includes("needs a domain"));
  ok(at("typed", "signup").text.includes("needs a domain after the @"));
  deepStrictEqual(b.report.dropped, ["tap sign-up"], "sign up is off while the email check fails, on once it holds");
  deepStrictEqual(b.report.sent, [], "nothing goes to a server");
  const i = await shot({ screen: screenOf("islands.html"), css, browser });
  const tree = i.trees.shot;
  deepStrictEqual([find(tree, "echo").drawn, find(tree, "echo").text], ["native", '{"says":"hello"}']);
  deepStrictEqual([find(tree, "later").drawn, find(tree, "later").text], ["fallback", "An echo of its propsx-echo needs JS; until it loads, this row"]);
  deepStrictEqual(i.report.sent, [{ screen: "islands", action: "echo", block: "echo", values: { says: "hello" } }]);
});

test("layout: the switch moves the same screens between compact and wide without a reload; on a phone the file opens on a tap", async () => {
  const { page, close } = await open("layout.html", { width: 1440 });
  const boxes = () =>
    page.$$eval('[data-id="app"]>section', (all) =>
      all.map((s) => {
        const r = s.getBoundingClientRect();
        const p = s.parentElement.getBoundingClientRect();
        return { id: s.dataset.id, blocks: [...s.querySelectorAll("[data-id]")].map((b) => b.dataset.id), x: Math.round(r.left - p.left), y: Math.round(r.top - p.top), w: Math.round(r.width) };
      }),
    );
  const at = (all, id) => all.find((s) => s.id === id);
  const url = page.url();
  const auto = await boxes();
  await page.click('[data-id="to-compact"]');
  const compact = await boxes();
  await page.click('[data-id="to-wide"]');
  const wide = await boxes();
  strictEqual(page.url(), url);
  deepStrictEqual(auto, wide, "at 1440 the page starts wide");
  deepStrictEqual(compact.map((s) => [s.id, s.blocks]), wide.map((s) => [s.id, s.blocks]), "the same screens and blocks");
  ok(at(wide, "plants").x < at(wide, "today").x && at(wide, "today").x < at(wide, "weather").x, "wide: column, panel, cards side by side");
  ok(at(wide, "settings").y > at(wide, "today").y, "wide: settings in the bar below");
  ok(at(compact, "weather").y > at(compact, "today").y && at(compact, "weather").w === at(compact, "today").w, "compact: weather a sheet over today");
  ok(at(compact, "plants").y > at(compact, "weather").y && at(compact, "settings").y === at(compact, "plants").y, "compact: plants and settings in the tab bar");
  ok(await page.isVisible('[data-id="json"]'), "at 1440 the file sits beside the drawing");
  ok(!(await page.isVisible('[data-id="open-file"]')));
  await close();
  const phone = await open("layout.html", { width: 390 });
  ok(!(await phone.page.isVisible('[data-id="json"]')), "at 390 the file starts folded");
  await phone.page.click('[data-id="open-file"]');
  ok(await phone.page.isVisible('[data-id="json"]'));
  ok((await phone.page.textContent('[data-id="json"]')).includes('"place": "menu"'));
  await phone.close();
});

const SHOTS = process.env.SHOTS ?? join(SITE, "..", "shots");
const typed = (page, text) => page.fill(".pg-area", text);
const inFrame = (page, fn, arg) => page.frames()[1].evaluate(fn, arg);

test("playground: a sample draws in the preview, edits redraw it in place, bad JSON and schema faults are marked and keep the last good screen", async () => {
  mkdirSync(SHOTS, { recursive: true });
  for (const width of [390, 1440]) {
    const { page, close, stray } = await open("playground.html#k=stat", { width });
    await page.waitForSelector(".pg-status:not(.bad)");
    await page.waitForFunction(() => document.querySelector(".pg-frame")?.contentDocument?.querySelector('[data-id="week"]'));
    strictEqual(await page.getAttribute('[data-id="pick"] a[href="playground.html#k=stat"]', "aria-current"), "page");
    strictEqual(await page.textContent(".pg-status"), "screen · 1 blocks · drawn");
    await page.screenshot({ path: join(SHOTS, `playground-${width}.png`), fullPage: true });
    await page.evaluate(() => (window.kept = true));
    const text = await page.inputValue(".pg-area");
    await typed(page, text.replace('"open"', '"opened"'));
    ok((await inFrame(page, () => document.querySelector('[data-id="week"]').textContent)).includes("opened"));
    await typed(page, text.replace('"open"', '"shut"').replace('"type": "stat"', '"type": "stats"'));
    const line = text.split("\n").findIndex((l) => l.includes('"type": "stat"')) + 1;
    deepStrictEqual(await page.$$eval(".pg-gut i.err", (is) => is.map((i) => i.textContent)), [String(line)]);
    strictEqual(await page.textContent(".pg-status"), `line ${line} · schema: "stats" is not a kind`);
    ok(await page.isVisible(".pg-note"));
    ok((await inFrame(page, () => document.querySelector('[data-id="week"]').textContent)).includes("opened"), "the last good screen stays");
    await typed(page, text.replace('"open"', '"open",'));
    ok((await page.textContent(".pg-status")).includes("not JSON"));
    await page.screenshot({ path: join(SHOTS, `playground-error-${width}.png`), fullPage: true });
    ok(await page.evaluate(() => window.kept === true), "no reload");
    deepStrictEqual(stray, []);
    await close();
  }
});

test("playground: look, dark and width switch the preview only; share packs the screen into the link and the link brings it back", async () => {
  const { page, close } = await open("playground.html#k=chips", { width: 1440 });
  await page.waitForSelector(".pg-status:not(.bad)");
  const frameBg = () => inFrame(page, () => getComputedStyle(document.documentElement).getPropertyValue("--bg").trim());
  strictEqual(await frameBg(), "#f6f6f6");
  await page.click('.pg-seg button[value="terminal"]');
  await page.click('.pg-seg button[value="dark"]');
  await page.click('.pg-seg button[value="1440"]');
  strictEqual(await frameBg(), "#0d0d0c");
  strictEqual(await bg(page), "#f6f6f6");
  strictEqual(await page.evaluate(() => document.documentElement.dataset.look), undefined);
  strictEqual(await page.$eval(".pg-frame", (f) => f.style.width), "1440px");
  const text = (await page.inputValue(".pg-area")).replace('"medium"', '"max"');
  await typed(page, text);
  await page.click(".pg-share");
  await page.waitForSelector(".pg-url");
  const url = await page.inputValue(".pg-url");
  ok(url.startsWith(`${BASE}playground.html#s=`), url);
  strictEqual(page.url(), url);
  await close();
  const back = await open(url.slice(BASE.length), { width: 390 });
  await back.page.waitForSelector(".pg-status:not(.bad)");
  strictEqual(await back.page.inputValue(".pg-area"), text);
  strictEqual(await back.page.textContent(".pg-from"), "From a shared link.");
  await back.close();
});

test("kind pages: the sample's Rust tab is shown first and the JSON tab swaps in place", async () => {
  const { page, close } = await open("kind-stat.html", { width: 1440 });
  ok(await page.isVisible('[data-id="rust"]'));
  ok(await page.isHidden('[data-id="json"]'));
  ok((await page.textContent('[data-id="rust"]')).includes("fn figures() -> Vec<Block> {"));
  await page.click('[data-id="tabs"] a[href="#json"]');
  ok(await page.isHidden('[data-id="rust"]'));
  ok(await page.isVisible('[data-id="json"]'));
  strictEqual(page.url(), `${BASE}kind-stat.html`);
  await close();
});

test("llms.txt resolves and so does every link in it: site pages in the build, repo files in the checkout", async () => {
  const text = readFileSync(join(SITE, "llms.txt"), "utf8");
  const links = [...text.matchAll(/\]\((https?:[^)]+)\)/g)].map((m) => m[1]);
  ok(links.length > files.length / 2, `${links.length} links`);
  const repo = "https://github.com/jirathip-dev/blocks/blob/main/";
  const root = join(import.meta.dirname, "..", "..", "..");
  const site = "https://blocks-ui.pages.dev/";
  const where = (l) => {
    if (l.startsWith(site)) return join(SITE, l.slice(site.length));
    if (l.startsWith(repo)) return join(root, l.slice(repo.length));
    return "";
  };
  for (const l of links) ok(where(l) && existsSync(where(l)), `llms.txt: ${l} goes nowhere`);
  for (const f of files.filter((f) => f.startsWith("kind-"))) ok(links.includes(`${site}${f.replace(/html$/, "md")}`), `llms.txt: no ${f}`);
});

test("kind pages: Copy page puts the page's markdown on the clipboard", async () => {
  const { page, close } = await open("kind-stat.html");
  await page.evaluate(() => Object.defineProperty(navigator, "clipboard", { value: { writeText: async (t) => void (window.copied = t) } }));
  await page.click('[data-id="copy-page"]');
  strictEqual(await page.evaluate(() => window.copied), readFileSync(join(SITE, "kind-stat.md"), "utf8"));
  await close();
});

const GUARDS = ["render/fixed-escape", "render/sibling-alignment", "render/code-overflow", "render/overflow", "render/sticky-budget"];

test("every page but the kind pages passes the render guards at 390 and 1440, light and dark", async () => {
  const found = [];
  for (const f of files.filter((f) => !f.startsWith("kind-")))
    for (const size of ["390x844", "1440x900"])
      for (const scheme of ["light", "dark"]) {
        const run = await shot({ screen: screenOf(f), name: f, size, scheme, css: [join(SITE, "site.css")], probes: true, browser });
        found.push(...run.seen.filter((s) => GUARDS.includes(s.rule)).map((s) => `${f} ${size} ${scheme}: ${s.rule} ${s.at}: ${s.detail}`));
      }
  deepStrictEqual(found, []);
});

test("home, the gallery and styles never scroll sideways in any look at 390 or 1440", async () => {
  const wide = [];
  for (const file of ["index.html", "gallery.html", "styles.html"])
    for (const width of [390, 1440]) {
      const { page, close } = await open(file, { width });
      for (const look of Object.keys(LOOKS)) {
        await wear(page, look);
        const scroll = await page.evaluate(() => document.documentElement.scrollWidth);
        if (scroll > width) wide.push(`${file} ${width} ${look}: ${scroll}`);
      }
      await close();
    }
  deepStrictEqual(wide, []);
});

test("the gallery's window and phone keep their frame, and nothing in their screen runs past it", async () => {
  const file = "kind-section.html";
  for (const width of [390, 1440]) {
    const { page, close } = await open(file, { width });
    const frames = await page.$$eval(".dev", (ds) =>
      ds.map((d) => {
        const s = getComputedStyle(d);
        const screen = d.querySelector(".dev-s").getBoundingClientRect();
        const over = [...d.querySelectorAll(".dev-s button")].filter((b) => b.getBoundingClientRect().right > screen.right + 0.5).length;
        return { kind: d.classList.contains("phone") ? "phone" : "window", pad: s.paddingLeft, border: s.borderTopWidth, over };
      }),
    );
    deepStrictEqual(frames.map((f) => f.kind).sort(), ["phone", "window"], `${file} ${width}`);
    for (const f of frames) {
      strictEqual(f.over, 0, `${file} ${width} ${f.kind}: a button runs past the screen`);
      if (f.kind === "phone") ok(f.pad !== "0px", `${file} ${width} phone: no bezel`);
      else strictEqual(f.border, "1px", `${file} ${width} window: no edge`);
    }
    await close();
  }
});
