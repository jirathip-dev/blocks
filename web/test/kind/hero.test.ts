import { deepStrictEqual, ok, strictEqual } from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { webkit } from "playwright";
import { defaultPair } from "../../src/gen/schemes.ts";
import { css } from "../../src/theme.ts";

const BASE = "http://blocks.test/";
const at = (p) => new URL(p, import.meta.url);
const read = (p) => readFileSync(at(p), "utf8");
const flock = { ...JSON.parse(read("../../../fixtures/blocks/hero-flock.json")), logo: "media/flock.svg", wordmark: "media/cooee-wordmark.svg" };

let browser;
before(async () => (browser = await webkit.launch()));
after(() => browser.close());

async function drawn(hero, viewport, scheme) {
  const page = await browser.newPage({ viewport });
  const html = `<!doctype html><meta charset=utf-8><style>${read("../../dist/blocks.css")}</style><style>${css(defaultPair, {})}</style><body style="margin:0"><div id=root></div><script type=module>import * as B from "./blocks.js"; window.B = B;</script>`;
  await page.route("**/*", (r) => {
    const path = r.request().url().slice(BASE.length);
    if (path === "blocks.js") return r.fulfill({ body: read("../../dist/blocks.js"), contentType: "text/javascript" });
    if (path.startsWith("media/")) {
      const file = at(`../../../site/${path}`);
      return existsSync(file) ? r.fulfill({ body: readFileSync(file), contentType: "image/svg+xml" }) : r.fulfill({ status: 404 });
    }
    return r.fulfill({ body: html, contentType: "text/html" });
  });
  await page.emulateMedia({ colorScheme: scheme });
  await page.goto(BASE);
  await page.waitForFunction(() => window.B);
  await page.evaluate((b) => {
    const ctx = { screen: "s", act: async () => true, tap: () => {}, open: new Set(), theme: window.B.plain, store: { get: () => null, put: () => {} } };
    document.getElementById("root").replaceChildren(window.B.render(b, ctx));
  }, hero);
  await page.waitForFunction(() => Array.from(document.images).every((i) => i.complete), null, { timeout: 5000 });
  return page;
}

const measure = (page) =>
  page.evaluate(() => {
    const box = (e) => (e ? e.getBoundingClientRect().toJSON() : null);
    const token = (k) => {
      const probe = Object.assign(document.createElement("i"), { style: `color:var(${k})` });
      document.body.append(probe);
      return getComputedStyle(probe).color;
    };
    const hero = document.querySelector(".b-hero");
    const mark = document.querySelector(".b-hero__wordmark");
    const h1 = document.querySelector("h1");
    return {
      hero: box(hero),
      logo: box(document.querySelector(".b-hero__logo")),
      mark: box(mark),
      ink: mark ? getComputedStyle(mark).backgroundColor : null,
      fg: token("--fg"),
      h1: box(h1),
      sr: box(h1.querySelector(".b-sr")),
      sub: box(document.querySelector(".b-hero__subtitle")),
      buttons: [...document.querySelectorAll(".b-hero__actions > *")].map((b) => ({ ...box(b), primary: b.classList.contains("primary") })),
    };
  });

const centre = (r) => r.x + r.width / 2;

test("a centred hero with a logo and a wordmark fills the first screen with its parts centred, at 1440 and 390, with no app CSS", async () => {
  for (const [width, height, logo, mark] of [
    [1440, 900, 80, 56],
    [390, 844, 64, 40],
  ]) {
    const page = await drawn(flock, { width, height }, "light");
    const m = await measure(page);
    ok(m.hero.height >= height - 0.5, `${width}: hero ${m.hero.height} under the ${height} screen`);
    const mid = centre(m.hero);
    for (const [name, r] of [["logo", m.logo], ["wordmark", m.mark], ["subtitle", m.sub]]) ok(Math.abs(centre(r) - mid) < 1, `${width}: ${name} off centre by ${centre(r) - mid}`);
    strictEqual(Math.round(m.logo.height), logo, `${width}: logo height`);
    strictEqual(Math.round(m.mark.height), mark, `${width}: wordmark height`);
    ok(m.mark.width > m.mark.height, `${width}: the wordmark keeps its SVG's wide shape`);
    const top = m.logo.y - m.hero.y;
    const bottom = m.hero.y + m.hero.height - (m.buttons[0].y + m.buttons[0].height);
    ok(Math.abs(top - bottom) < 2, `${width}: content sits mid-screen, ${top} above and ${bottom} below`);
    const row = m.buttons.at(-1).x + m.buttons.at(-1).width - m.buttons[0].x;
    ok(Math.abs(m.buttons[0].x + row / 2 - mid) < 1, `${width}: the buttons centre under the sub-line`);
    deepStrictEqual(
      m.buttons.map((b) => b.primary),
      [true, false],
      `${width}: only the first action is primary`,
    );
    await page.close();
  }
});

test("the wordmark is drawn in the text colour in light and dark; the title stays one heading in the accessibility tree", async () => {
  const inks = [];
  for (const scheme of ["light", "dark"]) {
    const page = await drawn(flock, { width: 390, height: 844 }, scheme);
    const m = await measure(page);
    strictEqual(m.ink, m.fg, `${scheme}: the wordmark is painted in --fg`);
    inks.push(m.ink);
    ok(m.sr.width <= 1, `${scheme}: the title text is visually hidden behind the wordmark`);
    strictEqual(await page.getByRole("heading", { name: "Cooee", exact: true }).count(), 1, scheme);
    strictEqual(await page.getByRole("img").count(), 0, `${scheme}: logo and wordmark are decorative`);
    await page.close();
  }
  ok(inks[0] !== inks[1], `the wordmark follows the scheme: ${inks}`);
});

test("a wordmark that fails to load gives way to the plain display title", async () => {
  const page = await drawn({ ...flock, wordmark: "media/missing.svg" }, { width: 390, height: 844 }, "light");
  await page.waitForFunction(() => !document.querySelector(".has-wordmark"));
  const m = await measure(page);
  strictEqual(m.sr, null);
  ok(m.h1.width > 40 && m.h1.height > 20, `the title shows: ${JSON.stringify(m.h1)}`);
  strictEqual(await page.getByRole("heading", { name: "Cooee", exact: true }).count(), 1);
  await page.close();
});

test("a start hero keeps its natural height and its old place: no centring, no logo, no wordmark", async () => {
  const page = await drawn(JSON.parse(read("../../../fixtures/blocks/hero.json")), { width: 1440, height: 900 }, "light");
  const m = await measure(page);
  strictEqual(await page.evaluate(() => getComputedStyle(document.querySelector(".b-hero")).minHeight), "0px");
  strictEqual(m.logo, null);
  strictEqual(m.mark, null);
  ok(m.h1.x - m.hero.x < 20, "the title starts at the hero's start");
  await page.close();
});
