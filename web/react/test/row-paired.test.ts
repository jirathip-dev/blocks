import { deepStrictEqual, ok } from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { webkit } from "playwright";
import { said } from "../../src/core/index.ts";
import { drawn } from "./pair.ts";

const fixture = JSON.parse(readFileSync(new URL("../../../fixtures/blocks/list-paired.json", import.meta.url), "utf8"));
const longFixture = JSON.parse(readFileSync(new URL("../../../fixtures/stress/list-paired-long.json", import.meta.url), "utf8"));
let browser;
before(async () => (browser = await webkit.launch()));
after(() => browser.close());

const boxes = (p) =>
  p.evaluate(() => {
    const r = (sel) => {
      const b = document.querySelector(sel).getBoundingClientRect();
      return { left: b.left, right: b.right, top: b.top, bottom: b.bottom, width: b.width, height: b.height };
    };
    return {
      row: r("[data-id='d-12']"),
      rail: r("[data-id='d-12'] > .b-row__rail"),
      req: r("[data-id='d-12-req']"),
      rep: r("[data-id='d-12-rep']"),
      reqBadge: document.querySelector("[data-id='d-12-req'] .b-row__badge")?.textContent?.trim(),
      repBadge: document.querySelector("[data-id='d-12-rep'] .b-row__badge")?.textContent?.trim(),
      railText: [
        document.querySelector("[data-id='d-12'] .rrn")?.textContent,
        document.querySelector("[data-id='d-12'] .rrs")?.textContent,
      ],
    };
  });

for (const r of ["html", "react"] as const) {
  test(`${r}: paired row lays rail and two cells side by side at wide widths with independent tap, badge and button`, async () => {
    const p = await drawn(browser, r, fixture, { width: 1024, height: 700 });
    const g = await boxes(p);
    deepStrictEqual(g.railText, ["12", "Thu"]);
    ok(g.reqBadge?.includes("approved"));
    ok(g.repBadge?.includes("filed"));
    ok(g.rail.right <= g.req.left + 2, `rail ${JSON.stringify(g.rail)} must sit left of req ${JSON.stringify(g.req)}`);
    ok(g.req.right <= g.rep.left + 2, `req ${JSON.stringify(g.req)} must sit left of rep ${JSON.stringify(g.rep)}`);
    ok(Math.abs(g.req.top - g.rep.top) < 2, `req and rep must share top y: ${g.req.top} vs ${g.rep.top}`);
    ok(Math.abs(g.req.width - g.rep.width) < 4, `req and rep must split width evenly: ${g.req.width} vs ${g.rep.width}`);

    await p.click("[data-id='d-12-req'] .b-row__title");
    await p.click("[data-id='d-12-rep'] .b-row__trail button");
    await p.click("[data-id='d-12-rep'] .b-row__title");
    deepStrictEqual(
      await p.evaluate(() => window.sent.map((a) => [a.action, a.block ?? null])),
      [
        ["open-req-12", null],
        ["review-rep-12", "d-12-rep"],
        ["open-rep-12", null],
      ],
    );
    await p.close();
  });

  test(`${r}: paired row stacks rail above the two cells on a phone without horizontal overflow`, async () => {
    const p = await drawn(browser, r, fixture, { width: 390, height: 844 });
    const g = await boxes(p);
    ok(g.rail.right <= g.row.right + 1, `rail ${JSON.stringify(g.rail)} must fit inside row ${JSON.stringify(g.row)}`);
    ok(g.rail.bottom <= g.req.top + 2, `rail ${JSON.stringify(g.rail)} must sit above req ${JSON.stringify(g.req)}`);
    ok(g.req.bottom <= g.rep.top + 2, `req ${JSON.stringify(g.req)} must sit above rep ${JSON.stringify(g.rep)}`);
    ok(Math.abs(g.req.left - g.rep.left) < 2, `stacked cells must align on left x: ${g.req.left} vs ${g.rep.left}`);

    await p.click("[data-id='d-13-req'] .b-row__trail button");
    await p.click("[data-id='d-13-rep'] .b-row__trail button");
    deepStrictEqual(
      await p.evaluate(() => window.sent.map((a) => [a.action, a.block ?? null])),
      [
        ["approve-req-13", "d-13-req"],
        ["file-rep-13", "d-13-rep"],
      ],
    );
    await p.close();
  });

  test(`${r}: long rail and button labels stay within viewport and row bounds at wide and phone widths`, async () => {
    for (const width of [1440, 1024, 390]) {
      const p = await drawn(browser, r, longFixture, { width, height: 844 });
      const g = await boxes(p);
      const { scrollWidth, buttonRight } = await p.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        buttonRight: document.querySelector("[data-id='d-12-rep'] .b-row__trail button").getBoundingClientRect().right,
      }));
      ok(scrollWidth <= width, `page at ${width}px overflows viewport: scrollWidth=${scrollWidth}`);
      ok(g.rail.right <= g.row.right + 1, `long rail at ${width}px overflows row: ${JSON.stringify(g.rail)} vs ${JSON.stringify(g.row)}`);
      ok(g.rep.right <= g.row.right + 1, `rep at ${width}px overflows row: ${JSON.stringify(g.rep)} vs ${JSON.stringify(g.row)}`);
      ok(buttonRight <= g.rep.right + 1, `button at ${width}px overflows rep cell: ${buttonRight} vs ${g.rep.right}`);
      await p.close();
    }
  });
}

test("SSR adopt() hydrates fixtures/html/list-paired.html without warnings and intercepts cell button submit as JSON", async () => {
  const html = readFileSync(new URL("../../../fixtures/html/list-paired.html", import.meta.url), "utf8");
  const js = readFileSync(new URL("../../dist/blocks.js", import.meta.url), "utf8");
  const screen = { type: "screen", id: "history", blocks: [fixture] };
  const page = await browser.newPage({ viewport: { width: 1024, height: 700 } });
  const logs = [];
  const posted = [];
  page.on("console", (m) => logs.push(m.text()));
  await page.route("**/*", (r) => {
    const u = r.request().url();
    if (u.endsWith("/blocks.js")) return r.fulfill({ body: js, contentType: "text/javascript" });
    if (u.endsWith("/act")) {
      posted.push({ ct: r.request().headers()["content-type"] ?? "", body: JSON.parse(r.request().postData() ?? "{}") });
      return r.fulfill({ body: JSON.stringify({ ops: [] }), contentType: "application/json" });
    }
    return r.fulfill({
      body: `<!doctype html><body><main><div data-block=screen data-id=history>${html}</div></main><script id=blocks-screen type=application/json data-action=/act>${JSON.stringify(screen)}</script><script type=module src=/blocks.js></script></body>`,
      contentType: "text/html",
    });
  });
  await page.goto("http://blocks.test/", { waitUntil: "networkidle" });
  await Promise.all([page.waitForResponse((r) => r.url().endsWith("/act")), page.locator("[data-id='d-12-rep'] button").click()]);
  deepStrictEqual(logs, []);
  deepStrictEqual(posted, [{ ct: "application/json", body: { screen: "history", action: "review-rep-12", block: "d-12-rep", values: {} } }]);
  await page.close();
});

test("said collects text from a paired row's rail and both cells for list search filtering", () => {
  const text = said(fixture.rows[0]);
  ok(text.includes("12") && text.includes("Thu") && text.includes("Pour slab") && text.includes("Poured 38 bags"));
});
