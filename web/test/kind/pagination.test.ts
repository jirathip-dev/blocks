import { deepStrictEqual, strictEqual } from "node:assert/strict";
import { test } from "node:test";
import { all, ctx, fixture, part, render } from "../kit.ts";
import { mounter, open } from "./webkit.ts";

const slots = (e) => part(e, "pnn").children.map((li) => li.textContent).join(" ");
const step = (e, label) => all(e).find((x) => x.getAttribute("aria-label") === label);
const pager = (more) => render({ type: "pagination", id: "p", page: 1, pages: 20, action: "page", ...more }, ctx(more.ctx ?? {}));

test("the window is seven slots past seven pages, the ends fixed, the current page a span marked current", () => {
  const shape = (page, pages) => slots(pager({ page, pages }));
  strictEqual(shape(1, 20), "1 2 3 4 5 … 20");
  strictEqual(shape(4, 20), "1 2 3 4 5 … 20");
  strictEqual(shape(5, 20), "1 … 4 5 6 … 20");
  strictEqual(shape(17, 20), "1 … 16 17 18 19 20");
  strictEqual(shape(20, 20), "1 … 16 17 18 19 20");
  strictEqual(shape(5, 8), "1 … 4 5 6 7 8");
  strictEqual(shape(3, 5), "1 2 3 4 5");
  strictEqual(shape(99, 20), "1 … 16 17 18 19 20");
  for (let n = 8; n < 40; n++) for (let p = 1; p <= n; p++) strictEqual(part(pager({ page: p, pages: n }), "pnn").children.length, 7, `${p} of ${n}`);
  const e = pager({ page: 5 });
  const cur = all(e).filter((x) => x.getAttribute("aria-current") === "page");
  deepStrictEqual(cur.map((x) => [x.tagName, x.textContent]), [["SPAN", "5"]]);
  deepStrictEqual(all(e).filter((x) => x.classList.contains("pnz")).map((x) => x.getAttribute("aria-hidden")), ["true", "true"]);
});

test("prev is off on the first page and next on the last; the readouts say the range of the total and the page of the count", () => {
  const first = pager({ page: 1 });
  deepStrictEqual([step(first, "Previous page").disabled, step(first, "Next page").disabled ?? false], [true, false]);
  const last = pager({ page: 20 });
  deepStrictEqual([step(last, "Previous page").disabled ?? false, step(last, "Next page").disabled], [false, true]);
  const e = render(fixture("pagination"), ctx());
  deepStrictEqual([part(e, "pnr").textContent, part(e, "pno").textContent], ["81–100 of 384", "Page 5 of 20"]);
  strictEqual(part(render({ type: "pagination", page: 2, total: 0, action: "a" }, ctx()), "pnr").textContent, "0 of 0");
  strictEqual(part(render({ type: "pagination", page: 20, total: 390, per_page: 20, action: "a" }, ctx()), "pnr").textContent, "381–390 of 390");
});

test("a page sends its action with the block's values, the page and the per_page it was given; a new size sends page 1", async () => {
  const sent = [];
  const e = render(fixture("pagination"), ctx({ act: async (a) => (sent.push(a), true) }));
  step(e, "Page 6").onclick();
  step(e, "Previous page").onclick();
  const size = all(e).find((x) => x.tagName === "SELECT");
  strictEqual(size.name, "per_page");
  size.value = "50";
  size.onchange();
  deepStrictEqual(sent, [
    { action: "page", block: "issues", values: { page: 6, per_page: 20 } },
    { action: "page", block: "issues", values: { page: 4, per_page: 20 } },
    { action: "page", block: "issues", values: { page: 1, per_page: 50 } },
  ]);
  strictEqual(step(e, "Page 6").dataset.action, "page");
  const bare = [];
  const b = pager({ page: 3, values: { q: "open" }, ctx: { act: async (a) => (bare.push(a), true) } });
  step(b, "Next page").onclick();
  deepStrictEqual(bare, [{ action: "page", block: "p", values: { q: "open", page: 4 } }]);
});

test("a tap fills {page} and {per_page}: a url is a link to the filled page, an open a button that taps it", () => {
  const taps = [];
  const url = render({ type: "pagination", page: 20, pages: 20, tap: { url: "https://x.test/i?page={page}&n={per_page}" } }, ctx());
  strictEqual(step(url, "Page 16").tagName, "A");
  strictEqual(step(url, "Page 16").href, "https://x.test/i?page=16&n=20");
  strictEqual(step(url, "Previous page").href, "https://x.test/i?page=19&n=20");
  const e = render(fixture("pagination-end"), ctx({ tap: (t) => taps.push(t) }));
  step(e, "Page 17").onclick();
  step(e, "Previous page").onclick();
  deepStrictEqual(taps, [{ open: "#page-17" }, { open: "#page-19" }]);
});

const web = open({ width: 1440, height: 900 });

const mount = mounter(web);
const seen = () =>
  web.page.evaluate(() => ({
    slots: [...document.querySelectorAll(".pnn > li")].map((l) => l.textContent).join(" "),
    current: document.querySelector('[aria-current="page"]')?.textContent,
    of: document.querySelector(".pno").textContent,
    focus: document.activeElement?.getAttribute("aria-label") ?? null,
    fields: window.fields,
    sent: window.sent,
  }));

test("with a name a page writes the local state and moves the window in place, keeping focus on the control pressed", async () => {
  await mount(fixture("pagination-start"));
  await web.page.click('[aria-label="Page 4"]');
  let s = await seen();
  deepStrictEqual([s.slots, s.current, s.of, s.fields, s.sent], ["1 2 3 4 5 … 200", "4", "Page 4 of 200", [{ name: "page", value: 4 }], []]);
  await web.page.focus('[aria-label="Next page"]');
  await web.page.keyboard.press("Enter");
  s = await seen();
  deepStrictEqual([s.slots, s.current, s.focus], ["1 … 4 5 6 … 200", "5", "Next page"]);
  await mount({ type: "pagination", id: "n", page: 3, pages: 8, name: "page", sizes: [10, 20] });
  await web.page.selectOption(".pns select", "10");
  s = await seen();
  deepStrictEqual([s.current, s.fields], ["1", [{ name: "page", value: 1 }]]);
});

test("every control is at least 44 by 44 and the bar stays inside the width; a phone shows Page N of M in place of the numbers", async () => {
  for (const width of [1440, 390]) {
    await mount(fixture("pagination"), width);
    const r = await web.page.evaluate(() => ({
      small: [...document.querySelectorAll(".pnv :is(button, a, select)")].filter((x) => x.checkVisibility()).map((x) => x.getBoundingClientRect()).filter((b) => b.width < 44 || b.height < 44).length,
      wide: document.documentElement.scrollWidth,
      numbers: document.querySelector(".pnn").checkVisibility(),
      of: document.querySelector(".pno").checkVisibility(),
    }));
    deepStrictEqual(r, { small: 0, wide: width, numbers: width > 600, of: width < 600 });
  }
});
