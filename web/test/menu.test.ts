import { deepStrictEqual, notDeepStrictEqual, ok, strictEqual } from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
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

const steps = (script) => at(`../../fixtures/menu/${script}.steps.json`);
const shoot = (adapter, script, size = "390x844", path = steps(script)) => {
  const dir = join(out, `${adapter}-${script}-${size}`);
  const r = spawnSync(process.execPath, ["--no-warnings", at("../shot/cli.ts"), "--screen", at("../../fixtures/blocks/screen-menus.json"), "--script", path, "--adapter", adapter, "--size", size, "--out", dir], { encoding: "utf8" });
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
    const [b, m, w, hit] = await p.evaluate(() => [document.querySelector("[data-menu=Account]").getBoundingClientRect().toJSON(), document.querySelector(".tabh [role=menu]").getBoundingClientRect().toJSON(), innerWidth, parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--hit"))]);
    ok(m.top >= b.bottom && m.left >= 0 && m.right <= w && m.width >= 4 * hit, `${size}: menu ${JSON.stringify(m)} under button ${JSON.stringify(b)}`);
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
  deepStrictEqual(await p.evaluate(() => window.sent), [{ action: "install", values: {}, confirm: undefined, haptic: undefined }, { tap: { open: "/screens/settings" } }]);
  await p.close();
});

test("the static page's menu opens with no script, its entries posting their forms", async () => {
  const p = await page("390x844", false, read("../../fixtures/html/screen-menus.html"));
  deepStrictEqual(await header(p), ["Account", "New pack"]);
  strictEqual(await open(p), false);
  await p.click("[data-menu=Account]");
  strictEqual(await open(p), true);
  deepStrictEqual(await items(p), ENTRIES);
  deepStrictEqual(await p.$$eval(".tabh [role=menu] button[role=menuitem]", (xs) => xs.map((x) => [x.type, x.getAttribute("data-action"), document.getElementById(x.getAttribute("form"))?.querySelector("[name=_action]").value])), [["submit", "install", "install"], ["submit", "sign-out", "sign-out"]]);
  const posts = (sel) => p.$$eval(sel, (xs) => xs.map((x) => [x.textContent, ...["_block", "_action"].map((n) => document.getElementById(x.getAttribute("form"))?.querySelector(`[name=${n}]`).value)]));
  deepStrictEqual(await posts(".b-row__trail > button[type=submit], .b-row__trail [role=menuitem]"), [["Remove", "brakes", "drop"], ["Move up", "brakes", "up"], ["Move down", "brakes", "down"], ["Move up", "lights", "up"], ["Move down", "lights", "down"]]);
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

test("blocks-shot picks Install app from the Account menu and Move down from a row's in HTML and React, sending what pick.sent.json names first", () => {
  const want = JSON.parse(read("../../fixtures/menu/pick.sent.json")).slice(0, 2);
  for (const adapter of ["html", "react"]) {
    const { report } = shoot(adapter, "pick");
    deepStrictEqual(report.sent.map((s) => ({ screen: s.screen, ...(s.block ? { block: s.block } : {}), action: s.action })), want, adapter);
    ok(!report.dropped.some((d) => d.startsWith("tap menus")), `${adapter}: ${JSON.stringify(report.dropped)}`);
  }
});

test("a card's menu tap plays in HTML, while React's card menu tap, a chip's menu tap and a key step are still dropped until their slices play them", () => {
  const path = join(out, "keys.steps.json");
  writeFileSync(path, JSON.stringify(JSON.parse(readFileSync(steps("keys"), "utf8")).filter((s) => s.tap?.id !== "brakes")));
  for (const adapter of ["html", "react"]) {
    const { report } = shoot(adapter, "keys", "390x844", path);
    for (const d of ["tap say menu model", "key ArrowDown", "key Enter", "key s", "key Escape"]) ok(report.dropped.includes(d), `${adapter}: ${d} in ${JSON.stringify(report.dropped)}`);
    strictEqual(report.dropped.includes("tap pack menu menu"), adapter === "react", `${adapter}: ${JSON.stringify(report.dropped)}`);
    deepStrictEqual(report.sent, [], adapter);
  }
});

test("a row draws its button then its menu at its end, before a reorder handle; each sends on the row and never taps it", async () => {
  const p = await drawn("390x844");
  const rows = await p.$$eval(".b-list .b-row", (xs) => xs.map((x) => [x.dataset.id, x.tagName, Array.from(x.querySelector(".b-row__trail")?.children ?? []).map((c) => c.getAttribute("aria-label") ?? c.textContent)]));
  deepStrictEqual(rows, [
    ["brakes", "DIV", ["Remove", "More Brakes", "More Brakes"]],
    ["lights", "DIV", ["More Lights, reflectors and every lamp fitted to the trailer", "More Lights, reflectors and every lamp fitted to the trailer"]],
  ]);
  await p.click("[data-id=brakes] >> text=Remove");
  await p.click("[data-id=lights] [data-menu=menu]");
  strictEqual(await p.$eval("[data-id=lights] [role=menu]", (m) => m.matches(":popover-open")), true);
  strictEqual(await p.$eval("[data-id=brakes] [role=menu]", (m) => m.matches(":popover-open")), false);
  await p.click("[data-id=lights] [role=menuitem] >> text=Move up");
  deepStrictEqual(await p.evaluate(() => window.sent), [
    { action: "drop", block: "brakes", values: {}, confirm: { title: "Remove Brakes?", destructive: true }, haptic: undefined },
    { action: "up", block: "lights", values: {}, confirm: undefined, haptic: undefined },
  ]);
  await p.evaluate(async () => {
    const url = "/blocks.js";
    const B = await import(url);
    const ctx = { screen: "s", act: async () => true, tap: () => {}, open: new Set(), theme: B.plain, store: { get: () => null, put: () => {} } };
    const list = { type: "list", id: "l", reorder: { action: "order", name: "ids" }, rows: [{ type: "row", id: "a", title: "A", handle: true, button: { label: "Remove", action: "drop" } }] };
    document.body.replaceChildren(B.render(list, ctx));
  });
  deepStrictEqual(await p.$eval("[data-id=a]", (r) => Array.from(r.children).map((c) => c.className)), ["rm", "rb b-row__trail", "b-hd"]);
  await p.close();
});

test("blocks-shot taps a row's button in HTML and React and sends its action on the row", () => {
  const screen = join(out, "button.json");
  const steps = join(out, "button.steps.json");
  writeFileSync(screen, JSON.stringify({ type: "screen", id: "s", title: "S", blocks: [{ type: "list", id: "l", rows: [{ type: "row", id: "a", title: "A", button: { label: "Add", action: "add" } }] }] }));
  writeFileSync(steps, JSON.stringify([{ tap: { id: "a" } }]));
  for (const adapter of ["html", "react"]) {
    const dir = join(out, `${adapter}-button`);
    const r = spawnSync(process.execPath, ["--no-warnings", at("../shot/cli.ts"), "--screen", screen, "--script", steps, "--adapter", adapter, "--out", dir], { encoding: "utf8" });
    strictEqual(r.status, 0, r.stderr);
    const report = JSON.parse(readFileSync(join(dir, "report.json"), "utf8"));
    deepStrictEqual(report.sent.map((s) => [s.screen, s.block, s.action]), [["s", "a", "add"]], adapter);
  }
});
