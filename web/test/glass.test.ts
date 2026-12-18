import { deepStrictEqual, ok } from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { webkit } from "playwright";
import { reactJs } from "../shot/shot.ts";
import { css } from "../src/core/look.ts";

const BASE = "http://blocks.test/";
const at = (p) => new URL(p, import.meta.url);
const clean = JSON.parse(readFileSync(at("../../site/looks.json"), "utf8")).clean;
const screen = JSON.parse(readFileSync(at("../../fixtures/screens/glass.json"), "utf8"));
const SIZES = [[390, 844], [1440, 900]];
const CHROME = { pill: ".cmp .cpr", search: ".fd.sr.solo .sb", button: ".tabh>button:not(.primary)", sheet: "dialog.md[open]" };
let browser;
before(async () => (browser = await webkit.launch()));
after(() => browser.close());

async function draw(adapter, [width, height], style, opaque = false, shown = screen) {
  const theme = css(clean.schemes, style);
  const sheet = opaque ? theme.replaceAll("(prefers-reduced-transparency:reduce)", "all") : theme;
  const page = await browser.newPage({ viewport: { width, height }, colorScheme: "dark" });
  await page.route("**/*", (r) => {
    const p = r.request().url().slice(BASE.length);
    const react = adapter === "react" ? "<script src=react.js></script>" : "";
    if (p === "") return r.fulfill({ body: `<!doctype html><meta charset=utf-8><link rel=stylesheet href=blocks.css><style>${sheet}</style><body><div id=root></div><script type=module>import * as B from "./blocks.js"; window.B = B;</script>${react}`, contentType: "text/html" });
    if (p === "react.js") return r.fulfill({ body: reactJs(), contentType: "text/javascript" });
    if (p === "blocks.js" || p === "blocks.css") return r.fulfill({ body: readFileSync(at(`../dist/${p}`)), contentType: p.endsWith(".css") ? "text/css" : "text/javascript" });
    if (p === "InterVariable.woff2") return r.fulfill({ body: readFileSync(at(`../dist/${p}`)), contentType: "font/woff2" });
    return r.fulfill({ status: 404 });
  });
  await page.goto(BASE);
  await page.waitForFunction(() => window.B);
  await page.evaluate((s) => {
    const root = document.getElementById("root");
    if (window.R) return void window.R.boot(root, s, { sent: () => true, dropped: () => {}, file: async () => ({ id: "f", name: "f" }) });
    const ctx = { screen: String(s.id), act: async () => true, tap: () => {}, open: new Set(), theme: window.B.plain, store: { get: () => null, put: () => {} }, drop: () => {}, held: new Map() };
    root.append(window.B.render(s, ctx));
    window.B.behave(root, () => s)();
  }, shown);
  await page.evaluate(() => ((document.querySelector(".scr>.msgs") ?? document.scrollingElement).scrollTop = 480));
  return page;
}

const styles = (page, wanted) =>
  page.evaluate((wanted) => {
    const out = {};
    for (const [name, sel] of Object.entries(wanted)) {
      const e = document.querySelector(sel);
      if (!e) continue;
      const c = getComputedStyle(e);
      out[name] = { blur: c.backdropFilter || c.webkitBackdropFilter, bg: c.backgroundColor, edge: c.borderTopColor, width: c.borderTopWidth, shadow: c.boxShadow, radius: c.borderTopLeftRadius, card: getComputedStyle(document.documentElement).getPropertyValue("--card").trim() };
    }
    return out;
  }, wanted);

const chrome = ([width]) => (width < 600 ? { ...CHROME, bar: ".sdtb" } : CHROME);

for (const adapter of ["html", "react"])
  test(`${adapter}: clean dark's floating buttons, pill, tab bar and open sheet over scrolled content wear glass at 390 and 1440: blur, a translucent tint, a light edge and a shadow`, async () => {
    for (const size of SIZES) {
      const page = await draw(adapter, size, clean.style);
      const got = await styles(page, chrome(size));
      const title = (await styles(page, { title: ".tabh:not(.float)>.b-screen__title" })).title;
      await page.close();
      deepStrictEqual(Object.keys(got).sort(), Object.keys(chrome(size)).sort(), `${adapter} ${size}`);
      for (const [name, s] of Object.entries(got)) {
        const where = `${adapter} ${size} ${name}: ${JSON.stringify(s)}`;
        ok(s.blur.includes("blur(20px)"), where);
        ok(/\/ 0\.78\)|, 0\.78\)/.test(s.bg), where);
        ok(s.width === "1px" && !s.edge.endsWith(" 0)"), where);
        ok(s.shadow.includes("inset") && s.shadow.includes("32px"), where);
      }
      const atTitle = `${adapter} ${size} title: ${JSON.stringify(title)}`;
      ok((title.blur === "none" || title.blur === "") && title.bg === "rgba(0, 0, 0, 0)" && title.width === "0px" && title.shadow === "none" && title.radius === "0px", atTitle);
    }
  });

for (const adapter of ["html", "react"])
  test(`${adapter}: with reduced transparency the same chrome draws the opaque card, no blur`, async () => {
    for (const size of SIZES) {
      const page = await draw(adapter, size, clean.style, true);
      const got = await styles(page, chrome(size));
      const card = await page.evaluate(() => {
        const p = document.createElement("i");
        p.style.color = "var(--card)";
        document.body.append(p);
        return getComputedStyle(p).color;
      });
      await page.close();
      for (const [name, s] of Object.entries(got)) ok(s.blur === "none" && s.bg === card, `${adapter} ${size} ${name}: ${JSON.stringify(s)} vs ${card}`);
    }
  });

test("site: the static page of the same screen in clean dark, no JS, wears the same glass at 390 and 1440, and opaque with reduced transparency", async () => {
  const html = readFileSync(at("../../fixtures/site/glass.html"), "utf8");
  for (const opaque of [false, true])
    for (const [width, height] of SIZES) {
      const page = await browser.newPage({ viewport: { width, height }, colorScheme: "dark", javaScriptEnabled: false });
      await page.route("**/*", (r) => {
        const p = new URL(r.request().url()).pathname;
        if (p === "/") return r.fulfill({ body: opaque ? html.replaceAll("(prefers-reduced-transparency:reduce)", "all") : html, contentType: "text/html" });
        if (p === "/blocks.css") return r.fulfill({ body: readFileSync(at("../dist/blocks.css")), contentType: "text/css" });
        return r.fulfill({ status: 404 });
      });
      await page.goto(BASE);
      await page.evaluate(() => ((document.querySelector(".scr>.msgs") ?? document.scrollingElement).scrollTop = 480));
      const got = await styles(page, chrome([width]));
      const title = (await styles(page, { title: ".tabh:not(.float)>.b-screen__title" })).title;
      const sheet = await page.evaluate(() => {
        const r = document.querySelector("dialog.md").getBoundingClientRect();
        return { scrolled: (document.querySelector(".scr>.msgs") ?? document.scrollingElement).scrollTop, top: r.top, bottom: r.bottom, position: getComputedStyle(document.querySelector("dialog.md")).position };
      });
      ok(sheet.scrolled === 480 && sheet.position === "fixed" && sheet.top >= 0 && sheet.bottom <= height + 1, `site ${width} sheet over the scrolled chat: ${JSON.stringify(sheet)}`);
      if (!opaque) {
        await page.click("dialog.md .mdx");
        ok(!(await page.evaluate(() => document.querySelector("dialog.md").open)), `site ${width}: close shuts the sheet with no script`);
      }
      await page.close();
      deepStrictEqual(Object.keys(got).sort(), Object.keys(chrome([width])).sort(), `site ${width}`);
      for (const [name, s] of Object.entries(got)) {
        const where = `site ${width} opaque=${opaque} ${name}: ${JSON.stringify(s)}`;
        if (opaque) ok(s.blur === "none" && !/\/ 0\.|, 0\.\d+\)/.test(s.bg), where);
        else ok(s.blur.includes("blur(20px)") && /\/ 0\.78\)|, 0\.78\)/.test(s.bg) && s.shadow.includes("inset"), where);
      }
      ok((title.blur === "none" || title.blur === "") && title.bg === "rgba(0, 0, 0, 0)" && title.width === "0px" && title.shadow === "none" && title.radius === "0px", `site ${width} title: ${JSON.stringify(title)}`);
    }
});

for (const adapter of ["html", "react"])
  test(`${adapter}: the chrome is drawn as the mockups draw it: the search pill pinned under the header across the field's full width with its label screen-reader only, a clean typographic header title with subtle separation, pill-shaped glass chips for the tab, composer and cancel, a filled apply and header labels in the text colour`, async () => {
    for (const size of SIZES) {
      const page = await draw(adapter, size, clean.style);
      const got = await page.evaluate((phone) => {
        const look = (sel) => {
          const e = document.querySelector(sel);
          if (!e) return null;
          const c = getComputedStyle(e);
          const r = e.getBoundingClientRect();
          return { backgroundColor: c.backgroundColor, color: c.color, borderTopLeftRadius: c.borderTopLeftRadius, borderBottomWidth: c.borderBottomWidth, fontWeight: c.fontWeight, top: r.top, bottom: r.bottom, left: r.left, right: r.right, width: r.width, height: r.height, fontSize: parseFloat(c.fontSize) };
        };
        const ink = (v) => {
          const p = document.createElement("i");
          p.style.color = `var(${v})`;
          document.body.append(p);
          return getComputedStyle(p).color;
        };
        const tab = phone ? look(".sdtb .sdk[aria-current=page]") : null;
        return {
          fg: ink("--fg"),
          link: ink("--l"),
          head: look(".tabh"),
          search: look(".fd.sr.solo .sb"),
          field: look(".fd.sr.solo"),
          label: look(".fd.sr.solo .fl"),
          title: look(".tabh>.b-screen__title"),
          tab,
          mic: look(".cmp .cpr .cpm"),
          button: look(".tabh>button:not(.primary)"),
          close: look(".mdh .mdx"),
          hit: parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--hit")),
          cancel: look(".mdf>.mdc"),
          apply: look(".mdf>.mdo"),
        };
      }, size[0] < 600);
      await page.close();
      const where = `${adapter} ${size}: ${JSON.stringify(got)}`;
      ok(got.search.top >= got.head.bottom - 1 && got.search.top < got.head.bottom + 40, where);
      for (const chip of [got.tab, got.mic, got.cancel].filter(Boolean)) ok(chip.borderTopLeftRadius === "999px" && chip.backgroundColor !== "rgba(0, 0, 0, 0)" && chip.color === got.fg, where);
      ok(size[0] >= 600 || got.tab, where);
      ok(got.apply.borderTopLeftRadius === "999px" && got.apply.backgroundColor === got.link, where);
      ok(got.button.color === got.fg, where);
      ok(got.label.width <= 1 && Math.abs(got.search.left - got.field.left) < 1 && Math.abs(got.search.right - got.field.right) < 1, where);
      ok(got.title.backgroundColor === "rgba(0, 0, 0, 0)" && got.title.borderTopLeftRadius === "0px" && got.title.fontWeight === "600" && got.title.fontSize > got.button.fontSize, where);
      ok(got.head.borderBottomWidth === "1px", where);
      ok(got.button.height >= got.hit && got.button.width >= got.hit && got.button.fontSize === 16, where);
      ok(got.close.height >= got.hit && Math.abs(got.close.width - got.close.height) < 1 && got.close.borderTopLeftRadius === "999px", where);
    }
  });

test("an app on clean that sets surface solid draws no glass", async () => {
  const page = await draw("html", SIZES[0], { ...clean.style, surface: "solid" });
  const got = await styles(page, CHROME);
  await page.close();
  for (const [name, s] of Object.entries(got)) ok(s.blur === "none" || s.blur === "", `${name}: ${JSON.stringify(s)}`);
});

const glassInks = (page, sel) =>
  page.evaluate((sel) => {
    const glass = [...document.querySelectorAll(sel)];
    const inks = glass.map((g) => {
      const r = g.getBoundingClientRect();
      const seen = new Set();
      const w = document.createTreeWalker(g, NodeFilter.SHOW_TEXT);
      for (let n = w.nextNode(); n; n = w.nextNode()) {
        const e = n.parentElement;
        if (!n.textContent.trim() || !e || getComputedStyle(e).visibility === "hidden" || e.closest("[aria-hidden=true],.primary")) continue;
        let own = false;
        for (let x = e; x && x !== g; x = x.parentElement) if (getComputedStyle(x).backgroundColor !== "rgba(0, 0, 0, 0)") own = true;
        if (!own) seen.add(getComputedStyle(e).color);
      }
      const ta = g.querySelector("textarea");
      if (ta) seen.add(getComputedStyle(ta, "::placeholder").color);
      return { sel: g.className || g.tagName, rect: [r.x, r.y, r.width, r.height], tint: getComputedStyle(g).backgroundColor, inks: [...seen] };
    });
    for (const g of glass) g.style.visibility = "hidden";
    return inks;
  }, sel);

const worstContrast = (page, png, boxes) =>
  page.evaluate(
    async ({ png, boxes }) => {
      const img = new Image();
      img.src = `data:image/png;base64,${png}`;
      await img.decode();
      const k = img.width / innerWidth;
      const cv = new OffscreenCanvas(img.width, img.height);
      const cx = cv.getContext("2d");
      cx.drawImage(img, 0, 0);
      const lum = ([r, g, b]) => [r, g, b].map((v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
      const ratio = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
      const paint = (under, over) => {
        const c = new OffscreenCanvas(1, 1).getContext("2d");
        c.fillStyle = `rgb(${under.join(",")})`;
        c.fillRect(0, 0, 1, 1);
        c.fillStyle = over;
        c.fillRect(0, 0, 1, 1);
        return [...c.getImageData(0, 0, 1, 1).data].slice(0, 3);
      };
      const side = Math.round(40 * k);
      return boxes.map(({ sel, rect, tint, inks }) => {
        const [x0, y0] = [Math.max(0, Math.round(rect[0] * k)), Math.max(0, Math.round(rect[1] * k))];
        const [x1, y1] = [Math.min(img.width, Math.round((rect[0] + rect[2]) * k)), Math.min(img.height, Math.round((rect[1] + rect[3]) * k))];
        let bright = [0, 0, 0];
        for (let y = y0; y + side <= y1 || y === y0; y += side / 2)
          for (let x = x0; x + side <= x1 || x === x0; x += side / 2) {
            const d = cx.getImageData(x, y, Math.max(1, Math.min(side, x1 - x)), Math.max(1, Math.min(side, y1 - y))).data;
            const m = [0, 1, 2].map((c) => {
              let s = 0;
              for (let i = c; i < d.length; i += 4) s += d[i];
              return Math.round(s / (d.length / 4));
            });
            if (lum(m) > lum(bright)) bright = m;
          }
        const ground = paint(bright, tint);
        return inks.map((ink) => ({ sel, ink, under: bright, ratio: ratio(ground, paint([0, 0, 0], ink)) }));
      });
    },
    { png, boxes },
  );

test("text on the glass keeps 4.5:1 over the brightest 40 px patch of the scrolled chat behind it, at 390 and 1440", async () => {
  for (const size of SIZES) {
    const page = await draw("html", size, clean.style);
    const sel = Object.values(chrome(size)).join(",");
    const boxes = await glassInks(page, sel);
    const png = (await page.screenshot()).toString("base64");
    const worst = await worstContrast(page, png, boxes);
    await page.close();
    const all = worst.flat();
    ok(all.length >= 3, JSON.stringify(boxes));
    deepStrictEqual(all.filter((w) => w.ratio < 4.5), [], `${size}`);
  }
});

const team = { type: "screen", id: "launch", title: "Launch team", back: "Chats", focus: true, figure: { avatars: ["Ana", "Ben", "Chai", "Dao", "Eve", "Fah"].map((name) => ({ name })) }, actions: [{ label: "Call", action: "call" }], blocks: [{ type: "text", id: "hi", markdown: "Build 4.2 is on TestFlight." }] };

for (const adapter of ["html", "react"])
  test(`${adapter}: clean's group chat header draws the whole title as plain text beside its face stack at 390 and 1440, no pill`, async () => {
    for (const size of SIZES) {
      const page = await draw(adapter, size, clean.style, false, team);
      const t = await page.evaluate(async () => {
        const e = document.querySelector(".tabh>[role=img]~.b-screen__title");
        const inter = await document.fonts.load("700 16px Inter");
        if (!inter.length) return "Inter did not load";
        if (!e) return null;
        const c = getComputedStyle(e);
        return { text: e.textContent, whole: e.scrollWidth <= e.clientWidth, bg: c.backgroundColor, shadow: c.boxShadow };
      });
      deepStrictEqual(t, { text: "Launch team", whole: true, bg: "rgba(0, 0, 0, 0)", shadow: "none" }, `${adapter} ${size[0]}`);
      await page.close();
    }
  });
