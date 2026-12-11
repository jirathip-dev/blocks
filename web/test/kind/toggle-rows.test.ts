import { deepStrictEqual } from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { webkit } from "playwright";
import { defaultPair } from "../../src/gen/schemes.ts";
import { css } from "../../src/theme.ts";

const BASE = "http://blocks.test/";
const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
const crew = ["Ada", "Grace", "Linus", "Ken", "Barbara"].map((n, i) => ({ type: "toggle", name: `p${i}`, label: n, doc: "on shift", as: "check", value: i % 2 === 0 }));
const screen = {
  type: "screen",
  id: "s",
  blocks: [
    { type: "config", id: "crew", fields: crew },
    { type: "config", id: "flags", fields: crew.map((f) => ({ ...f, as: undefined })) },
    { type: "form", id: "pick", action: "pick", fields: crew },
  ],
};

let browser;
before(async () => (browser = await webkit.launch()));
after(() => browser.close());

const rows = async (width) => {
  const page = await browser.newPage({ viewport: { width, height: 844 } });
  const html = `<!doctype html><meta charset=utf-8><style>${read("../../dist/blocks.css")}</style><style>${css(defaultPair, { sizes: "readable" })}</style><body><div id=root></div><script type=module>import * as B from "./blocks.js"; window.B = B;</script>`;
  await page.route("**/*", (r) => (r.request().url().endsWith("/blocks.js") ? r.fulfill({ body: read("../../dist/blocks.js"), contentType: "text/javascript" }) : r.fulfill({ body: html, contentType: "text/html" })));
  await page.goto(BASE);
  await page.waitForFunction(() => window.B);
  const got = await page.evaluate((screen) => {
    const B = window.B;
    const ctx = { screen: "s", act: async () => true, tap: () => {}, open: new Set(), theme: B.plain, store: { get: () => null, put: () => {} } };
    document.getElementById("root").replaceChildren(B.render(screen, ctx));
    return screen.blocks.map((b) => {
      const ls = [...document.querySelectorAll(`[data-block][data-id="${b.id}"] label.fd`)];
      const tops = new Set(ls.map((l) => Math.round(l.getBoundingClientRect().top)));
      const inner = (e) => {
        const s = getComputedStyle(e);
        return e.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight);
      };
      const full = ls.every((l) => l.parentElement && Math.abs(l.getBoundingClientRect().width - inner(l.parentElement)) < 1);
      const tall = ls.every((l) => l.getBoundingClientRect().height >= 44);
      return { id: b.id, rows: ls.length, lines: tops.size, full, tall };
    });
  }, screen);
  await page.close();
  return got;
};

test("under sizes readable a config's and a form's toggle rows stay one per line at full width, 44 px tall at 390, one per line at 1440", async () => {
  const want = screen.blocks.map((b) => ({ id: b.id, rows: 5, lines: 5, full: true, tall: true }));
  deepStrictEqual(await rows(390), want, "390");
  deepStrictEqual(
    (await rows(1440)).map(({ id, rows, lines, full }) => ({ id, rows, lines, full })),
    want.map(({ id, rows, lines, full }) => ({ id, rows, lines, full })),
    "1440",
  );
});
