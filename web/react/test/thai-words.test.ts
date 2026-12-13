import { deepStrictEqual, ok, strictEqual } from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { webkit } from "playwright";
import { reactJs } from "../../shot/shot.ts";
import { bundle } from "./pair.ts";

const html = bundle('export { render } from "./src/render/block.ts"; export { plain } from "./src/theme.ts";');
const css = readFileSync(new URL("../../dist/blocks.css", import.meta.url), "utf8");
const PHOTO = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='240'%3E%3Crect width='400' height='240' fill='%23ddd'/%3E%3C/svg%3E";

const SCREEN = {
  type: "screen",
  id: "th-screen",
  title: "หน้าจอทดสอบ",
  locale: { lang: "th" },
  blocks: [
    {
      type: "nav",
      id: "side",
      pinned: true,
      brand: { label: "ระบบงาน", href: "/" },
      groups: [
        {
          title: "เมนูหลัก",
          links: [
            { label: "ภาพรวม", href: "/overview", current: true },
            { label: "รายงาน", href: "/reports" },
          ],
        },
      ],
    },
    {
      type: "media",
      id: "photo",
      src: PHOTO,
      alt: "ภาพตัวอย่าง",
      width: 400,
      height: 240,
      tools: [{ kind: "pin", label: "จุด" }],
      draw: { action: "draw" },
      remove: { action: "remove" },
      marks: [
        { id: "m1", kind: "pin", at: [0.3, 0.4], text: "หนึ่ง", group: "กลุ่มแรก" },
        { id: "m2", kind: "pin", at: [0.6, 0.5], text: "สอง", group: "กลุ่มสอง" },
      ],
    },
    {
      type: "table",
      id: "items",
      title: "รายการตรวจ",
      columns: [
        { id: "name", label: "ชื่อ" },
        { id: "kind", label: "ประเภท", facet: true },
        { id: "qty", label: "จำนวน", kind: "number", total: "sum" },
      ],
      select: { actions: [{ action: "approve", label: "อนุมัติ" }] },
      export: ["csv", "xlsx"],
      rows: [
        { id: "r1", cells: { name: "เสาหนึ่ง", kind: "เหล็ก", qty: 10 } },
        { id: "r2", cells: { name: "เสาสอง", kind: "ปูน", qty: 20 } },
        { id: "r3", cells: { name: "เสาสาม", kind: "เหล็ก", qty: 30 } },
      ],
    },
  ],
};

let browser;
before(async () => (browser = await webkit.launch()));
after(() => browser.close());

async function open(r: "html" | "react", screen = SCREEN) {
  const p = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await p.clock.install();
  await p.setContent("<base href=https://x.test/><div id=root></div>");
  await p.addScriptTag({ content: r === "html" ? html : reactJs() });
  await p.addStyleTag({ content: css });
  await p.evaluate(
    ([r, s]) => {
      const root = document.getElementById("root");
      if (r === "react") window.R.boot(root, s, { sent: () => true, dropped: () => {} });
      else root.replaceChildren(window.H.render(s, { screen: s.id, act: async () => true, tap: () => {}, open: new Set(), theme: window.H.plain, store: { get: () => null, put: () => {} }, held: new Map() }));
    },
    [r, screen] as const,
  );
  await p.waitForSelector(".tbl");
  return p;
}

const englishInScreen = (p) =>
  p.evaluate(() => {
    const root = document.getElementById("root");
    const out: string[] = [];
    const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      const el = n.parentElement;
      if (!el || el.closest(".b-sr") || getComputedStyle(el).display === "none") continue;
      if (n.textContent) out.push(n.textContent);
    }
    for (const e of root.querySelectorAll("input[placeholder]")) out.push(e.getAttribute("placeholder") ?? "");
    for (const e of root.querySelectorAll("option")) out.push(e.textContent ?? "");
    return out.join("\n").match(/[A-Za-z]+/g) ?? [];
  });

for (const r of ["html", "react"] as const) {
  test(`${r}: lang th fixture draws Thai words for nav pin, media into/delete, and table bar with no English Blocks word`, async () => {
    const p = await open(r);
    deepStrictEqual(await englishInScreen(p), []);

    const pin = p.locator(".sdpin");
    strictEqual((await pin.innerText()).trim(), "เลิกปักหมุด");
    strictEqual(await pin.getAttribute("aria-label"), "เลิกปักหมุดแถบข้าง");
    await pin.click();
    strictEqual(await pin.getAttribute("aria-label"), "ปักหมุดแถบข้าง");
    await p.mouse.move(900, 300);
    await p.mouse.move(30, 300);
    await p.clock.runFor(200);
    strictEqual((await pin.innerText()).trim(), "ปักหมุด");
    await pin.click();

    strictEqual((await p.locator(".mkgp .m").innerText()).trim(), "ลงกลุ่ม");
    strictEqual(await p.locator(".mkgp select").getAttribute("aria-label"), "ลงกลุ่ม");
    strictEqual((await p.locator('[data-key="rm"]').innerText()).trim(), "ลบ");

    strictEqual((await p.locator(".tbh .tbn").innerText()).trim(), "3 แถว");
    strictEqual(await p.locator(".tbq").getAttribute("placeholder"), "กรอง");
    strictEqual(await p.locator(".tbs").getAttribute("aria-label"), "เรียง");
    deepStrictEqual(await p.$$eval(".tbs option", (os) => os.map((o) => o.textContent)), [
      "เรียง: ตามเดิม",
      "เรียง: ชื่อ ↑",
      "เรียง: ชื่อ ↓",
      "เรียง: ประเภท ↑",
      "เรียง: ประเภท ↓",
      "เรียง: จำนวน ↑",
      "เรียง: จำนวน ↓",
    ]);
    ok((await p.locator(".tbh").innerText()).includes("คอลัมน์"));
    ok((await p.locator(".tbh").innerText()).includes("ส่งออก"));
    strictEqual((await p.locator("tfoot th").innerText()).trim(), "รวม");

    await p.locator(".tbh button", { hasText: "คอลัมน์" }).click();
    await p.locator('.tbm input[type="checkbox"]').nth(1).uncheck();
    ok((await p.locator(".tbh").innerText()).includes("คอลัมน์ · ซ่อน 1"));
    deepStrictEqual(await englishInScreen(p), []);
    await p.locator(".tbh button", { hasText: "คอลัมน์" }).click();

    await p.locator(".tbq").fill("เสาหนึ่ง");
    strictEqual((await p.locator(".tbh .tbn").innerText()).trim(), "1 จาก 3 แถว");
    await p.locator(".tbq").fill("ไม่มีในตาราง");
    ok((await p.locator("tbody .empty").innerText()).includes("ไม่มีแถวที่ตรงกับ"));
    await p.locator("tbody .empty button", { hasText: "ล้าง" }).click();
    strictEqual((await p.locator(".tbh .tbn").innerText()).trim(), "3 แถว");

    await p.locator('tbody tr[data-id="r1"] .tbc input[type="checkbox"]').check();
    strictEqual((await p.locator(".tbh .tbt").innerText()).trim(), "เลือกแล้ว 1");
    await p.locator(".tbh button", { hasText: "ล้าง" }).click();
    strictEqual((await p.locator(".tbh .tbn").innerText()).trim(), "3 แถว");

    await p.close();

    const one = {
      ...SCREEN,
      blocks: [{ ...SCREEN.blocks[2], rows: [SCREEN.blocks[2].rows[0]] }],
    };
    const p1 = await open(r, one);
    strictEqual((await p1.locator(".tbh .tbn").innerText()).trim(), "1 แถว");
    deepStrictEqual(await englishInScreen(p1), []);
    await p1.close();
  });
}
