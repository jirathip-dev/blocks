import { ok, strictEqual } from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { webkit } from "playwright";
import { css, defaultPair } from "../../src/core/index.ts";

const read = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");
const clean = JSON.parse(read("../../../site/looks.json")).clean;
const blocksCss = read("../../dist/blocks.css");
const blocksJs = read("../../dist/blocks.js");
const BASE = "http://blocks.test/";

let browser: Awaited<ReturnType<typeof webkit.launch>>;
before(async () => (browser = await webkit.launch()));
after(() => browser.close());

const screen = {
  type: "screen",
  id: "links",
  title: "Links",
  blocks: [
    { type: "row", id: "ext", title: "Repository", style: "link", tap: { url: "https://example.test/repo", external: true } },
    { type: "row", id: "int", title: "View logs", style: "link", tap: { open: "/logs" } },
  ],
};

type Page = Awaited<ReturnType<Awaited<ReturnType<typeof webkit.launch>>["newPage"]>>;

const TAB = process.platform === "darwin" ? "Alt+Tab" : "Tab";

async function openLinkPage(schemes: Parameters<typeof css>[0], style: Parameters<typeof css>[1], scheme: "light" | "dark"): Promise<Page> {
  const page = await browser.newPage({ viewport: { width: 1440, height: 600 }, colorScheme: scheme });
  const html = `<!doctype html><meta charset=utf-8><link rel=stylesheet href=blocks.css><style>${css(schemes, style)}</style><body><div id=root></div><script type=module>
import { plain, render } from "./blocks.js";
const ctx = { screen: "links", act: async () => true, tap: () => {}, open: new Set(), theme: plain, store: { get: () => null, put: () => {} } };
document.getElementById("root")?.append(render(${JSON.stringify(screen)}, ctx));
</script>`;
  await page.route("**/*", (r) => {
    const p = r.request().url().slice(BASE.length);
    if (p === "") return r.fulfill({ body: html, contentType: "text/html" });
    if (p === "blocks.css") return r.fulfill({ body: blocksCss, contentType: "text/css" });
    if (p === "blocks.js") return r.fulfill({ body: blocksJs, contentType: "text/javascript" });
    return r.fulfill({ status: 404 });
  });
  await page.goto(BASE);
  await page.waitForSelector('[data-id="ext"]');
  return page;
}

const readRow = (page: Page, id: string) =>
  page.evaluate((rowId) => {
    const row = document.querySelector(`[data-id="${rowId}"]`);
    const rt = row?.querySelector(".rt");
    const ink = (v: string) => {
      const p = document.createElement("i");
      p.style.color = `var(${v})`;
      document.body.append(p);
      const color = getComputedStyle(p).color;
      p.remove();
      return color;
    };
    const crt = rt ? getComputedStyle(rt) : null;
    const after = row ? getComputedStyle(row, "::after") : null;
    return {
      fg: ink("--fg"),
      mute: ink("--mute"),
      link: ink("--link"),
      color: crt?.color,
      decor: crt?.textDecorationLine,
      decorColor: crt?.textDecorationColor,
      cue: after?.content,
      cueColor: after?.color,
      focusVisible: row?.matches(":focus-visible") ?? false,
    };
  }, id);

async function checkScheme(name: string, schemes: Parameters<typeof css>[0], style: Parameters<typeof css>[1], scheme: "light" | "dark") {
  const page = await openLinkPage(schemes, style, scheme);
  const extRest = await readRow(page, "ext");
  const intRest = await readRow(page, "int");
  const at = `${name}: ${JSON.stringify({ extRest, intRest })}`;
  strictEqual(extRest.color, extRest.fg, at);
  strictEqual(intRest.color, intRest.fg, at);
  ok(extRest.color !== extRest.link, at);
  strictEqual(extRest.decor, "none", at);
  strictEqual(intRest.decor, "none", at);
  strictEqual(extRest.cue, '"↗"', at);
  strictEqual(intRest.cue, '"›"', at);
  strictEqual(extRest.cueColor, extRest.mute, at);
  strictEqual(intRest.cueColor, intRest.mute, at);

  await page.hover('[data-id="ext"]');
  const extHover = await readRow(page, "ext");
  const atH = `${name} hover: ${JSON.stringify(extHover)}`;
  strictEqual(extHover.decor, "underline", atH);
  strictEqual(extHover.decorColor, extHover.mute, atH);
  strictEqual(extHover.cueColor, extHover.fg, atH);

  await page.mouse.move(0, 0);
  await page.keyboard.press(TAB);
  const extFocus = await readRow(page, "ext");
  const atF = `${name} focus-visible: ${JSON.stringify(extFocus)}`;
  strictEqual(extFocus.focusVisible, true, atF);
  strictEqual(extFocus.decor, "underline", atF);
  strictEqual(extFocus.decorColor, extFocus.mute, atF);
  strictEqual(extFocus.cueColor, extFocus.fg, atF);
  await page.close();
}

const CASES: [string, Parameters<typeof css>[0], Parameters<typeof css>[1], "light" | "dark"][] = [
  ["default-light", defaultPair, {}, "light"],
  ["clean-light", clean.schemes, clean.style, "light"],
  ["clean-dark", clean.schemes, clean.style, "dark"],
];

test("link rows use foreground ink with no persistent underline, underline muted on hover and focus-visible, and show a subtle trailing cue in light and dark schemes", async () => {
  for (const [name, schemes, style, scheme] of CASES) {
    await checkScheme(name, schemes, style, scheme);
  }
});
