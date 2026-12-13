import { deepStrictEqual, ok, strictEqual } from "node:assert/strict";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { webkit } from "playwright";
import { defaultPair, rules as axes } from "../../src/gen/schemes.ts";
import { css as themeCss } from "../../src/theme.ts";
import { shot } from "../../shot/shot.ts";

const out = mkdtempSync(join(process.env.DROVER_SCRATCH_TARGET ?? tmpdir(), "modal-"));
const blocks = fileURLToPath(new URL("../../../fixtures/blocks/", import.meta.url));
const dist = (f: string) => readFileSync(fileURLToPath(new URL(`../../dist/${f}`, import.meta.url)), "utf8");

test("at 390 a sheet's and a modal's close button and drag handle are 44 px each way in every look", async () => {
  const looks = [["fit", ""], ...Object.entries(axes).flatMap(([axis, o]) => Object.entries(o).filter(([, css]) => css).map(([k, css]) => [`${axis}=${k}`, css]))];
  const footless = join(out, "footless.css");
  writeFileSync(footless, ".mdf{display:none}");
  const browser = await webkit.launch();
  try {
    for (const [name, css] of looks) {
      const look = join(out, `look-${name}.css`);
      writeFileSync(look, css);
      for (const k of ["sheet", "modal"]) {
        const screen = JSON.parse(readFileSync(join(blocks, `${k}.json`), "utf8"));
        const { seen } = await shot({ screen, browser, probes: true, css: [look, footless] });
        deepStrictEqual(seen.filter((s) => s.rule === "render/tap-target").map((s) => s.detail), [], `${k} in ${name}`);
      }
    }
  } finally {
    await browser.close();
  }
});

const BASE = "http://blocks.test/";
const PAGE =
  `<!doctype html><meta charset=utf-8><link rel=stylesheet href=blocks.css><style>${themeCss(defaultPair.light)}</style>` +
  `<body><div id=root></div><script type=module>import * as B from "./blocks.js"; window.B = B;</script>`;
const rows = (n: number) => Array.from({ length: n }, (_, i) => ({ type: "row", id: `r${i}`, title: `Row ${i}`, subtitle: `Details for item ${i}` }));

async function measureModal(browser: Awaited<ReturnType<typeof webkit.launch>>, viewport: { width: number; height: number }, modal: Record<string, unknown>, scroll = false) {
  const page = await browser.newPage({ viewport });
  try {
    await page.route("**/*", (r) => {
      const p = r.request().url().slice(BASE.length);
      if (p === "") return r.fulfill({ body: PAGE, contentType: "text/html" });
      if (p === "blocks.js" || p === "blocks.css") return r.fulfill({ body: dist(p), contentType: p.endsWith(".css") ? "text/css" : "text/javascript" });
      return r.fulfill({ status: 404 });
    });
    await page.goto(BASE);
    await page.waitForFunction(() => window.B);
    return await page.evaluate(({ modal, scroll }) => {
      const root = document.getElementById("root");
      const ctx = { screen: "m", act: async () => true, tap: () => {}, open: new Set(), theme: window.B.plain, store: { get: () => null, put: () => {} } };
      root.replaceChildren(window.B.render({ type: "screen", id: "m", blocks: [modal] }, ctx));
      return new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => {
        const d = document.querySelector("dialog.md");
        const b = d?.querySelector(".mdb");
        const f = d?.querySelector(".mdf");
        if (scroll && b) b.scrollTop = 180;
        const dr = d?.getBoundingClientRect();
        const fr = f?.getBoundingClientRect();
        done({
          cls: d?.className ?? "",
          basis: b ? getComputedStyle(b).flexBasis : "",
          bH: b?.clientHeight ?? 0,
          bScroll: b?.scrollHeight ?? 0,
          scrolled: b?.scrollTop ?? 0,
          dH: d?.clientHeight ?? 0,
          footGap: dr && fr ? Math.round(dr.bottom - fr.bottom) : null,
        });
      })));
    }, { modal, scroll });
  } finally {
    await page.close();
  }
}

test("in WebKit dialog.md .mdb keeps height > 40 across variants and scrolls cleanly when overflowing", async () => {
  const browser = await webkit.launch();
  try {
    const desk = { width: 1280, height: 800 };
    const phone = { width: 390, height: 844 };
    const shortDlg = await measureModal(browser, desk, { type: "modal", id: "s", title: "Short", ok: "Save", cancel: "Cancel", blocks: rows(2) });
    strictEqual(shortDlg.basis, "auto", `short dlg flexBasis: ${shortDlg.basis}`);
    ok(shortDlg.bH > 40, `short dlg .mdb clientHeight=${shortDlg.bH}`);

    const tallDlg = await measureModal(browser, desk, { type: "modal", id: "t", title: "Tall", ok: "Save", cancel: "Cancel", blocks: rows(40) }, true);
    ok(tallDlg.bH > 40, `tall dlg .mdb clientHeight=${tallDlg.bH}`);
    ok(tallDlg.bScroll > tallDlg.bH, `tall dlg overflows: scrollHeight=${tallDlg.bScroll} clientHeight=${tallDlg.bH}`);
    ok(tallDlg.scrolled > 0, `tall dlg scrolls: scrollTop=${tallDlg.scrolled}`);

    for (const [name, vp, spec, pinned, scrolls] of [
      ["side", desk, { type: "modal", id: "v1", title: "Side", variant: "side", ok: "Done", blocks: rows(2) }, true, false],
      ["fill", desk, { type: "modal", id: "v2", title: "Fill", variant: "full", ok: "Done", blocks: rows(2) }, true, false],
      ["tool", desk, { type: "modal", id: "v3", title: "Tool", variant: "tool", ok: "Done", blocks: rows(2) }, true, false],
      ["alert", desk, { type: "modal", id: "v4", title: "Alert", variant: "alert", message: "Are you sure you want to continue?", ok: "Yes", cancel: "No", blocks: [] }, false, false],
      ["sheet", phone, { type: "sheet", id: "v5", title: "Sheet", variant: "side", phone: "sheet", ok: "Done", blocks: rows(30) }, false, true],
    ] as const) {
      const m = await measureModal(browser, vp, spec, scrolls);
      strictEqual(m.basis, "auto", `${name} flexBasis=${m.basis}`);
      ok(m.bH > 40, `${name} .mdb clientHeight=${m.bH}`);
      if (pinned) ok(m.footGap !== null && m.footGap <= 2, `${name} footer pinned to bottom: gap=${m.footGap}`);
      if (scrolls) {
        ok(m.bScroll > m.bH, `sheet overflows: scrollHeight=${m.bScroll} clientHeight=${m.bH}`);
        ok(m.scrolled > 0, `sheet scrolls: scrollTop=${m.scrolled}`);
      }
    }
  } finally {
    await browser.close();
  }
});
