import { deepStrictEqual, strictEqual } from "node:assert/strict";
import { test } from "node:test";
import { fixture, mounter, open } from "./webkit.ts";

const web = open({ width: 1440, height: 900 });

const mount = mounter(web);
const shown = () =>
  web.page.evaluate(() => {
    const bar = [...document.querySelectorAll(".crl, .crp")].find((x) => x.checkVisibility());
    const said = (x) => (x.matches("details") ? `…${x.querySelector("summary").getAttribute("aria-label")}` : (x.getAttribute("aria-label") ?? x.textContent));
    return {
      bar: bar.className,
      items: bar.matches(".crl") ? [...bar.children].map((li) => said(li.firstElementChild)) : [...bar.children].map(said),
      current: [...bar.querySelectorAll("[aria-current]")].map((x) => [x.getAttribute("aria-current"), x.textContent]),
      wide: document.documentElement.scrollWidth,
    };
  });
const menu = () =>
  web.page.evaluate(() => {
    const d = [...document.querySelectorAll(".crm")].find((x) => x.checkVisibility());
    const s = d.querySelector("summary");
    return { open: d.open, expanded: s.getAttribute("aria-expanded"), popup: s.getAttribute("aria-haspopup"), items: [...d.querySelectorAll('[role="menuitem"]')].filter((x) => x.checkVisibility()).map((x) => x.textContent), focus: document.activeElement === s };
  });

test("a short trail draws every level, the last the current page; a deep one folds its middle into a … menu of the levels left out", async () => {
  await mount(fixture("nav-trail"));
  deepStrictEqual(await shown(), { bar: "crl", items: ["Workspace", "Blocks", "CI & Gates"], current: [["page", "CI & Gates"]], wide: 1440 });
  await mount(fixture("nav-path"));
  deepStrictEqual(await shown(), { bar: "crl", items: ["Workspace", "…3 more levels", "src", "steps.rs"], current: [["page", "steps.rs"]], wide: 1440 });
  const b = fixture("nav-path");
  await mount({ ...b, max_visible: 2 });
  deepStrictEqual((await shown()).items, ["Workspace", "…4 more levels", "steps.rs"]);
  await mount({ ...b, max_visible: 6 });
  deepStrictEqual((await shown()).items, ["Workspace", "Blocks", "crates", "blocks", "src", "steps.rs"]);
});

test("the … menu opens on a click, Escape shuts it and puts focus back on …, a click outside shuts it, and a level in it taps", async () => {
  await mount(fixture("nav-path"));
  deepStrictEqual(await menu(), { open: false, expanded: "false", popup: "menu", items: [], focus: false });
  await web.page.click(".crl summary");
  deepStrictEqual(await menu(), { open: true, expanded: "true", popup: "menu", items: ["Blocks", "crates", "blocks"], focus: true });
  await web.page.keyboard.press("ArrowDown");
  strictEqual(await web.page.evaluate(() => document.activeElement.textContent), "Blocks");
  await web.page.keyboard.press("ArrowUp");
  strictEqual(await web.page.evaluate(() => document.activeElement.textContent), "blocks");
  await web.page.keyboard.press("Escape");
  deepStrictEqual(await menu(), { open: false, expanded: "false", popup: "menu", items: [], focus: true });
  await web.page.click(".crl summary");
  await web.page.mouse.click(1000, 600);
  deepStrictEqual((await menu()).open, false);
  await web.page.click(".crl summary");
  await web.page.click('.crl [role="menuitem"] >> text=crates');
  deepStrictEqual([(await menu()).open, await web.page.evaluate(() => window.taps)], [false, [{ open: "#crates" }]]);
});

test("a phone draws one row: Back to the parent, a … menu of every ancestor and the current page, inside the width", async () => {
  await mount(fixture("nav-path"), 390);
  deepStrictEqual(await shown(), { bar: "crp", items: ["Back to src", "…5 more levels", "steps.rs"], current: [["page", "steps.rs"]], wide: 390 });
  const small = await web.page.$$eval(".crp :is(a, button, summary)", (x) => x.map((e) => e.getBoundingClientRect()).filter((r) => r.width < 44 || r.height < 44).length);
  strictEqual(small, 0);
  await web.page.click(".crx");
  deepStrictEqual(await web.page.evaluate(() => window.taps), [{ open: "#src" }]);
  await mount({ type: "nav", variant: "trail", label: "Trail", groups: [], id: "one", items: [{ label: "Home" }] }, 390);
  deepStrictEqual(await shown(), { bar: "crp", items: ["Home"], current: [["page", "Home"]], wide: 390 });
});
