import { readFileSync } from "node:fs";
import { after, before } from "node:test";
import { webkit } from "playwright";
import { defaultPair } from "../../src/gen/schemes.ts";
import { css } from "../../src/theme.ts";

const BASE = "http://blocks.test/";
const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
export const fixture = (name) => JSON.parse(read(`../../../fixtures/blocks/${name}.json`));
const PAGE =
  `<!doctype html><meta charset=utf-8><link rel=stylesheet href=blocks.css><style>${css(defaultPair.light)}</style>` +
  `<body><div id=root></div><script type=module>import * as B from "./blocks.js"; window.B = B;</script>`;

export const open = (viewport) => {
  const held = { browser: null, page: null };
  before(async () => {
    held.browser = await webkit.launch();
    held.page = await held.browser.newPage({ viewport });
    await held.page.route("**/*", (r) => {
      const p = r.request().url().slice(BASE.length);
      if (p === "") return r.fulfill({ body: PAGE, contentType: "text/html" });
      if (p === "blocks.js" || p === "blocks.css") return r.fulfill({ body: read(`../../dist/${p}`), contentType: p.endsWith(".css") ? "text/css" : "text/javascript" });
      return r.fulfill({ status: 404 });
    });
    await held.page.goto(BASE);
    await held.page.waitForFunction(() => window.B);
  });
  after(() => held.browser.close());
  return held;
};
