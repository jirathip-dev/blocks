import { ok, strictEqual } from "node:assert/strict";
import { test } from "node:test";
import { word } from "../../src/core/text.ts";
import { words } from "../../src/gen/words.ts";

const KEYS = [
  "pin",
  "unpin",
  "pinSide",
  "unpinSide",
  "into",
  "intoGroup",
  "delete",
  "columns",
  "colsHidden",
  "row1",
  "rowsN",
  "rowsOf",
  "sort",
  "sortLabel",
  "asSent",
  "sortSent",
  "sortBy",
  "selected",
  "clear",
  "export",
  "exportSel",
  "exportAll",
  "filter",
  "total",
] as const;

test("gen/words has Thai entries for nav pin, media into/delete, and table bar words", () => {
  for (const key of KEYS) {
    const pair = words[key];
    ok(pair, `missing word key: ${key}`);
    ok(pair[0].length > 0, `empty English word for ${key}`);
    ok(pair[1].length > 0, `empty Thai word for ${key}`);
    const stripped = pair[1].replace(/\{[a-z]+\}/g, "");
    strictEqual(/[A-Za-z]/.test(stripped), false, `Thai word for ${key} contains English: ${pair[1]}`);
  }
});

test("word formats placeholders in English and Thai", () => {
  strictEqual(word("en", "pin"), "pin");
  strictEqual(word("th", "pin"), "ปักหมุด");
  strictEqual(word("en", "unpin"), "unpin");
  strictEqual(word("th", "unpin"), "เลิกปักหมุด");
  strictEqual(word("en", "into"), "into");
  strictEqual(word("th", "into"), "ลงกลุ่ม");
  strictEqual(word("th", "delete"), "ลบ");
  strictEqual(word("en", "colsHidden", { n: 2 }), "columns · 2 hidden");
  strictEqual(word("th", "colsHidden", { n: 2 }), "คอลัมน์ · ซ่อน 2");
  strictEqual(word("en", "row1", { n: 1 }), "1 row");
  strictEqual(word("th", "row1", { n: 1 }), "1 แถว");
  strictEqual(word("en", "rowsN", { n: 5 }), "5 rows");
  strictEqual(word("th", "rowsN", { n: 5 }), "5 แถว");
  strictEqual(word("en", "rowsOf", { n: 2, m: 5 }), "2 of 5 rows");
  strictEqual(word("th", "rowsOf", { n: 2, m: 5 }), "2 จาก 5 แถว");
  strictEqual(word("en", "sortSent"), "sort: as sent");
  strictEqual(word("th", "sortSent"), "เรียง: ตามเดิม");
  strictEqual(word("en", "sortBy", { col: "ชื่อ", dir: "↑" }), "sort: ชื่อ ↑");
  strictEqual(word("th", "sortBy", { col: "ชื่อ", dir: "↑" }), "เรียง: ชื่อ ↑");
  strictEqual(word("en", "selected", { n: 3 }), "3 selected");
  strictEqual(word("th", "selected", { n: 3 }), "เลือกแล้ว 3");
  strictEqual(word("th", "clear"), "ล้าง");
  strictEqual(word("th", "export"), "ส่งออก");
});
