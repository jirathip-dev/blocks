import { deepStrictEqual, ok } from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { webkit } from "playwright";

const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
let browser;
before(async () => (browser = await webkit.launch()));
after(() => browser.close());

test("a layered diagram: site and render write the same nodes, places, lines and cycle flag", async () => {
  const page = await browser.newPage();
  await page.route("**/*", (r) => (r.request().url().endsWith("/blocks.js") ? r.fulfill({ body: read("../dist/blocks.js"), contentType: "text/javascript" }) : r.fulfill({ body: "<!doctype html><body>", contentType: "text/html" })));
  await page.goto("http://blocks.test/");
  const [written, drawn] = await page.evaluate(
    async ([html, b, src]) => {
      const B = await import(src);
      const round = (d) => (d ?? "").replace(/-?\d+(\.\d+)?(e-?\d+)?/g, (n) => String(Math.round(Number(n) * 100) / 100));
      const sig = (e) =>
        [e, ...e.querySelectorAll("*")].map((x) => ({
          tag: x.tagName.toLowerCase(),
          cls: [...x.classList].sort().join(" "),
          at: ["aria-label", "aria-hidden", "role", "tabindex", "title", "width", "height"].map((a) => x.getAttribute(a)),
          style: x.style?.cssText ?? "",
          d: round(x.getAttribute("d")),
          text: x.children.length ? "" : x.textContent,
        }));
      const t = new DOMParser().parseFromString(html, "text/html").body;
      const ctx = { screen: "deps", act: async () => true, tap: () => {}, open: new Set(), theme: B.plain, store: { get: () => null, put: () => {} } };
      return [sig(t.firstElementChild), sig(B.render(b, ctx))];
    },
    [read("../../fixtures/html/diagram-deps.html"), JSON.parse(read("../../fixtures/blocks/diagram-deps.json")), "/blocks.js"],
  );
  ok(written.some((x) => x.cls === "dgf") && written.some((x) => x.cls.includes("ghost")) && written.some((x) => x.cls === "bad dge"), `${written.length} elements`);
  deepStrictEqual(written, drawn);
  await page.close();
});
