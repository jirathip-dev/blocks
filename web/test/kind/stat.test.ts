import { deepStrictEqual } from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { webkit } from "playwright";
import { defaultPair } from "../../src/gen/schemes.ts";
import { css } from "../../src/theme.ts";

const BASE = "http://blocks.test/";
const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
const tones = ["ok", "working", "warn", "needs", "bad", "fail", undefined];
const want = ["--g", "--g", "--a", "--a", "--r", "--r", "plain"];

let browser;
before(async () => (browser = await webkit.launch()));
after(() => browser.close());

const drawn = async (scheme, style) => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const html = `<!doctype html><meta charset=utf-8><style>${read("../../dist/blocks.css")}</style><style>${css(defaultPair, style)}</style><body><div id=root></div><script type=module>import * as B from "./blocks.js"; window.B = B;</script>`;
  await page.route("**/*", (r) => (r.request().url().endsWith("/blocks.js") ? r.fulfill({ body: read("../../dist/blocks.js"), contentType: "text/javascript" }) : r.fulfill({ body: html, contentType: "text/html" })));
  await page.emulateMedia({ colorScheme: scheme });
  await page.goto(BASE);
  await page.waitForFunction(() => window.B);
  const got = await page.evaluate(
    (tones) => {
      const B = window.B;
      const ctx = { screen: "s", act: async () => true, tap: () => {}, open: new Set(), theme: B.plain, store: { get: () => null, put: () => {} } };
      const items = tones.map((tone, i) => ({ label: `t${i}`, value: i, tone }));
      document.getElementById("root").replaceChildren(B.render({ type: "screen", id: "s", blocks: [{ type: "stat", id: "load", items }] }, ctx));
      const token = (k) => {
        const probe = Object.assign(document.createElement("i"), { style: `color:var(${k})` });
        document.body.append(probe);
        return getComputedStyle(probe).color;
      };
      const states = ["--g", "--a", "--r"].map((k) => [k, token(k)]);
      return [...document.querySelectorAll(".b-stat__value")].map((b) => states.find(([, c]) => c === getComputedStyle(b).color)?.[0] ?? "plain");
    },
    tones,
  );
  await page.close();
  return got;
};

test("a stat tile draws its value in its tone's colour: ok and working green, warn and needs amber, bad and fail red, none plain; in light, dark and the readable sizes", async () => {
  for (const scheme of ["light", "dark"]) {
    for (const style of [{}, { sizes: "readable" }]) deepStrictEqual(await drawn(scheme, style), want, `${scheme} ${JSON.stringify(style)}`);
  }
});
