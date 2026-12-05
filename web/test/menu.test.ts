import { deepStrictEqual, notDeepStrictEqual, ok, strictEqual } from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { webkit } from "playwright";

const at = (p) => fileURLToPath(new URL(p, import.meta.url));
const read = (p) => readFileSync(at(p), "utf8");
const out = mkdtempSync(join(process.env.DROVER_SCRATCH_TARGET ?? tmpdir(), "menu-"));
const SIZES = ["390x844", "1440x900"];
const ENTRIES = ["Settings", "Install app", "Sign out"];

const shoot = (adapter, script, size = "390x844") => {
  const dir = join(out, `${adapter}-${script}-${size}`);
  const r = spawnSync(process.execPath, ["--no-warnings", at("../shot/cli.ts"), "--screen", at("../../fixtures/blocks/screen-menus.json"), "--script", at(`../../fixtures/menu/${script}.steps.json`), "--adapter", adapter, "--size", size, "--out", dir], { encoding: "utf8" });
  strictEqual(r.status, 0, r.stderr);
  return { dir, report: JSON.parse(readFileSync(join(dir, "report.json"), "utf8")) };
};

let browser;
before(async () => (browser = await webkit.launch()));
after(() => browser.close());

const BASE = "http://blocks.test/";

async function page(size, js = true, body = "") {
  const [width, height] = size.split("x").map(Number);
  const p = await browser.newPage({ viewport: { width, height }, javaScriptEnabled: js });
  await p.route("**/*", (r) => {
    const f = r.request().url().slice(BASE.length);
    if (f === "") return r.fulfill({ body: `<!doctype html><link rel=stylesheet href=/blocks.css><body>${body}`, contentType: "text/html" });
    return r.fulfill({ body: read(`../dist/${f}`), contentType: f.endsWith(".css") ? "text/css" : "text/javascript" });
  });
  await p.goto(BASE);
  return p;
}

const drawn = async (size) => {
  const p = await page(size);
  await p.evaluate(async (b) => {
    const url = "/blocks.js";
    const B = await import(url);
    window.sent = [];
    const ctx = { screen: "menus", act: async (a) => (window.sent.push(a), true), tap: (t) => window.sent.push({ tap: t }), open: new Set(), theme: B.plain, store: { get: () => null, put: () => {} } };
    document.body.append(B.render(b, ctx));
  }, JSON.parse(read("../../fixtures/blocks/screen-menus.json")));
  return p;
};

const header = (p) => p.$$eval(".tabh > button, .tabh > a", (xs) => xs.map((x) => x.textContent));
const items = (p) => p.$$eval(".tabh [role=menu] [role=menuitem]", (xs) => xs.map((x) => x.textContent));
const open = (p) => p.$eval(".tabh [role=menu]", (m) => m.matches(":popover-open"));

test("a screen action's menu draws one header button whose open menu lists its entries, below it on the screen, at 390 and 1440", async () => {
  for (const size of SIZES) {
    const p = await drawn(size);
    deepStrictEqual(await header(p), ["Account", "New pack"], size);
    deepStrictEqual(await items(p), ENTRIES, size);
    strictEqual(await open(p), false, size);
    await p.click("[data-menu=Account]");
    strictEqual(await open(p), true, size);
    strictEqual(await p.getAttribute("[data-menu=Account]", "aria-expanded"), "true", size);
    strictEqual(await p.evaluate(() => document.activeElement.textContent), "Settings", size);
    const [b, m, w] = await p.evaluate(() => [document.querySelector("[data-menu=Account]").getBoundingClientRect().toJSON(), document.querySelector(".tabh [role=menu]").getBoundingClientRect().toJSON(), innerWidth]);
    ok(m.top >= b.bottom && m.left >= 0 && m.right <= w && m.width >= 176, `${size}: menu ${JSON.stringify(m)} under button ${JSON.stringify(b)}`);
    ok(await p.isVisible("text=Sign out"), size);
    await p.keyboard.press("Escape");
    strictEqual(await open(p), false, size);
    strictEqual(await p.getAttribute("[data-menu=Account]", "aria-expanded"), "false", size);
    await p.close();
  }
});

test("each entry sends its own action or tap, and the menu is closed before it runs", async () => {
  const p = await drawn("390x844");
  await p.click("[data-menu=Account]");
  await p.keyboard.press("ArrowDown");
  strictEqual(await p.evaluate(() => document.activeElement.textContent), "Install app");
  await p.keyboard.press("Enter");
  strictEqual(await open(p), false);
  strictEqual(await p.evaluate(() => document.activeElement.dataset.menu), "Account");
  await p.click("[data-menu=Account]");
  await p.click("[role=menuitem] >> text=Settings");
  deepStrictEqual(await p.evaluate(() => window.sent), [{ action: "install", values: undefined, confirm: undefined }, { tap: { open: "/screens/settings" } }]);
  await p.close();
});

test("the static page's menu opens with no script, its entries posting their forms", async () => {
  const p = await page("390x844", false, read("../../fixtures/html/screen-menus.html"));
  deepStrictEqual(await header(p), ["Account", "New pack"]);
  strictEqual(await open(p), false);
  await p.click("[data-menu=Account]");
  strictEqual(await open(p), true);
  deepStrictEqual(await items(p), ENTRIES);
  deepStrictEqual(await p.$$eval("[role=menu] button[role=menuitem]", (xs) => xs.map((x) => [x.type, x.getAttribute("data-action"), document.getElementById(x.getAttribute("form"))?.querySelector("[name=_action]").value])), [["submit", "install", "install"], ["submit", "sign-out", "sign-out"]]);
  await p.close();
});

test("blocks-shot opens the Account menu and shoots it closed and open, at 390 and 1440, in HTML and React", () => {
  for (const adapter of ["html", "react"])
    for (const size of SIZES) {
      const { dir, report } = shoot(adapter, "open", size);
      ok(!report.dropped.some((d) => d.startsWith("tap menus")), `${adapter} ${size}: ${JSON.stringify(report.dropped)}`);
      ok(report.shots.includes("closed") && report.shots.includes("account"), `${adapter} ${size}: ${report.shots}`);
      notDeepStrictEqual(readFileSync(join(dir, "closed.png")), readFileSync(join(dir, "account.png")), `${adapter} ${size}`);
    }
});

test("blocks-shot picks Install app from the Account menu in HTML and React and sends what pick.sent.json names first", () => {
  const want = JSON.parse(read("../../fixtures/menu/pick.sent.json"))[0];
  for (const adapter of ["html", "react"]) {
    const { report } = shoot(adapter, "pick");
    deepStrictEqual(report.sent.map((s) => ({ screen: s.screen, action: s.action, ...(s.block ? { block: s.block } : {}) })), [want], adapter);
    ok(!report.dropped.some((d) => d.startsWith("tap menus")), `${adapter}: ${JSON.stringify(report.dropped)}`);
  }
});

test("a row's, a card's and a chip's menu tap and a key step are still dropped in HTML and React until their slices play them", () => {
  for (const adapter of ["html", "react"]) {
    const { report } = shoot(adapter, "keys");
    for (const d of ["tap brakes menu menu", "tap pack menu menu", "key ArrowDown", "key Enter", "key s", "key Escape"]) ok(report.dropped.includes(d), `${adapter}: ${d} in ${JSON.stringify(report.dropped)}`);
    deepStrictEqual(report.sent, [], adapter);
  }
});
