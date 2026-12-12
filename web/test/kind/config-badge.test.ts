import { deepStrictEqual, ok, strictEqual } from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { webkit } from "playwright";
import { reactJs } from "../../shot/shot.ts";

const read = (p) => readFileSync(fileURLToPath(new URL(p, import.meta.url)), "utf8");
const PLAN = JSON.parse(read("../../../fixtures/blocks/config-tomorrow-plan.json"));
const BASE = "http://blocks.test/";

let browser;
before(async () => (browser = await webkit.launch()));
after(() => browser.close());

async function open(size, how) {
  const [width, height] = size.split("x").map(Number);
  const p = await browser.newPage({ viewport: { width, height } });
  await p.route("**/*", (r) => {
    if (!r.request().url().startsWith(BASE)) return r.abort();
    const f = r.request().url().slice(BASE.length);
    if (f === "") return r.fulfill({ body: '<!doctype html><meta charset=utf-8><link rel=stylesheet href=/blocks.css><link rel=stylesheet href=/default.css><body><div id=root></div><script type=module>import * as B from "./blocks.js"; window.B = B;</script>', contentType: "text/html" });
    if (f === "default.css") return r.fulfill({ body: read("../../../fixtures/css/default.css"), contentType: "text/css" });
    if (f === "react.js") return r.fulfill({ body: reactJs(), contentType: "text/javascript" });
    if (f === "blocks.js" || f === "blocks.css") return r.fulfill({ body: read(`../../dist/${f}`), contentType: f.endsWith(".css") ? "text/css" : "text/javascript" });
    return r.fulfill({ status: 404 });
  });
  await p.goto(BASE);
  await p.waitForFunction(() => Boolean(window.B));
  await p.evaluate(() => (window.sent = []));
  if (how === "html")
    await p.evaluate((b) => {
      const ctx = { screen: "s", act: async (a) => (window.sent.push(a), true), tap: () => {}, open: new Set(), theme: window.B.plain, store: { get: () => null, put: () => {} } };
      document.getElementById("root").append(window.B.render(b, ctx));
    }, PLAN);
  else {
    await p.addScriptTag({ url: "/react.js" });
    await p.evaluate((b) => window.R.boot(document.getElementById("root"), b, { sent: (a) => (window.sent.push(a), true), dropped: () => {} }), PLAN);
    await p.waitForSelector(".b-field__badge");
  }
  return p;
}

test("a config toggle's toned badge sits beside its label above its doc line and toggling still sends its value in HTML and React at 390 and 1440", async () => {
  for (const how of ["html", "react"])
    for (const size of ["390x844", "1440x900"]) {
      const at = `${how} ${size}`;
      const p = await open(size, how);
      const rows = await p.$$eval(".cfg .fd", (all) =>
        all.map((e) => {
          const fk = e.querySelector(".fk").getBoundingClientRect();
          const badge = e.querySelector(".b-field__badge");
          const br = badge.getBoundingClientRect();
          const fn = e.querySelector(".fn").getBoundingClientRect();
          return {
            label: e.querySelector(".fk").textContent,
            badge: badge.textContent,
            beside: br.left >= fk.right - 1 && Math.abs(br.top - fk.top) < fk.height,
            docBelow: fn.top >= fk.bottom - 1 && fn.top >= br.bottom - 1,
            color: getComputedStyle(badge).color,
          };
        }),
      );
      deepStrictEqual(
        rows.map((r) => [r.label, r.badge, r.beside, r.docBelow]),
        [
          ["Pour slab B", "×2 days late", true, true],
          ["Inspect rebar", "✓Tomorrow", true, true],
          ["Form north curb", "In 2 days", true, true],
        ],
        at,
      );
      strictEqual(new Set(rows.map((r) => r.color)).size, 3, `${at}: ${rows.map((r) => r.color).join(", ")}`);
      await p.click("text=Form north curb");
      await p.waitForFunction(() => window.sent.length === 1);
      const got = await p.evaluate(() => window.sent[0]);
      ok(got.action === "toggle-plan" && got.values.curb === true, `${at}: ${JSON.stringify(got)}`);
      await p.close();
    }
});

test("HTML and React render identical field-badge markup for config-plan and a popover-badged field", async () => {
  const cases = [
    PLAN,
    {
      type: "config",
      id: "pop",
      action: "save",
      fields: [{ type: "toggle", as: "check", name: "docs", label: "Check docs", badge: { text: "Docs 1/2", tone: "info", popover: { title: "Docs", items: [{ text: "Quote", tone: "ok" }] } } }],
    },
  ];
  const sig = async (how, b) => {
    const p = await open("390x844", how);
    if (b !== PLAN) {
      await p.evaluate(([how, b]) => {
        const root = document.getElementById("root");
        root.replaceChildren();
        if (how === "html") {
          root.append(window.B.render(b, { screen: "s", act: async () => true, tap: () => {}, open: new Set(), theme: window.B.plain, store: { get: () => null, put: () => {} } }));
        } else {
          window.R.boot(root, b, { sent: () => true, dropped: () => {} });
        }
      }, [how, b]);
      await p.waitForSelector(".b-field__badge");
    }
    const out = await p.evaluate(() => {
      const kept = (n) => n === "role" || n.startsWith("data-") || n.startsWith("aria-");
      const seen = (e) => [e.tagName, [...e.classList].sort().join(" "), e.getAttributeNames().filter(kept).sort().map((n) => `${n}=${e.getAttribute(n)}`), [...e.childNodes].filter((t) => t.nodeType === 3).map((t) => t.textContent).join("")];
      const root = document.querySelector("#root [data-block]");
      return [root, ...root.querySelectorAll("*")].map(seen);
    });
    await p.close();
    return out;
  };
  for (const b of cases) deepStrictEqual(await sig("react", b), await sig("html", b), b.id);
});
